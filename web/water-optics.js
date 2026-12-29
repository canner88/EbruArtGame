import {TRAY_WORLD} from './tray-formats.js';
import * as THREE from 'three';
import {CLEAR_WATER_GLSL} from './water-clarity.js';
// Dynamic geometric relief + per-pixel normal, independent of pigment framebuffer.
// Inspired by Three.js GPU water example; original tray-specific shader implementation.
export function attachWaterOptics(material,fluid,getScale,onUniforms){
 material.color.set('#f7f7f7');material.roughness=.205;material.metalness=0;material.ior=1.333;material.clearcoat=.40;material.clearcoatRoughness=.14;material.envMapIntensity=.57;material.specularIntensity=.54;material.normalScale.set(.025,.025);material.clearcoatNormalScale.set(.025,.025);material.emissiveMap=null;material.emissiveIntensity=.022;
 material.onBeforeCompile=shader=>{
  const wave={waveHeight:{value:fluid.waveTexture},waveCell:{value:fluid.cell},trayWorldScale:{value:getScale()},waterOpticsBlend:{value:material.userData.waterTop?.15:.27},waterBase:{value:new THREE.Color(material.userData.waterBase??'#ece5d3')},lightboxStrength:{value:material.userData.lightboxStrength??0},lightboxWarmth:{value:material.userData.lightboxWarmth??.65},waterClarity:{value:material.userData.waterClarity??.88},darkWater:{value:material.userData.darkWater??0},filmField:{value:fluid.materialFilm.read.texture},trayFloor:{value:material.userData.trayFloor},floorTint:{value:material.userData.floorTint??0},floorBlack:{value:material.userData.floorBlack??0}};
  material.userData.opticalUniforms=wave;onUniforms(wave);Object.assign(shader.uniforms,wave);
  const vary=`varying vec2 vWaveUV; varying vec3 vWaveX; varying vec3 vWaveY; varying vec3 vWaveN;`;
  const common=`uniform sampler2D waveHeight;uniform vec2 waveCell;uniform float trayWorldScale;uniform float waterOpticsBlend;uniform vec3 waterBase;uniform float lightboxStrength;uniform float lightboxWarmth;uniform float waterClarity;uniform float darkWater;uniform sampler2D filmField;uniform sampler2D trayFloor;uniform float floorTint;uniform float floorBlack; ${vary}`;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+common)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    float wl=texture2D(waveHeight,uv-vec2(waveCell.x,0.)).r;
    float wr=texture2D(waveHeight,uv+vec2(waveCell.x,0.)).r;
    float wb=texture2D(waveHeight,uv-vec2(0.,waveCell.y)).r;
    float wt=texture2D(waveHeight,uv+vec2(0.,waveCell.y)).r;
    objectNormal=normalize(vec3(-(wr-wl)/(2.*waveCell.x*${TRAY_WORLD.width.toFixed(6)}*trayWorldScale),-(wt-wb)/(2.*waveCell.y*${TRAY_WORLD.depth.toFixed(6)}*trayWorldScale),1.));`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed.z+=texture2D(waveHeight,uv).r;
    vWaveUV=uv;vWaveX=normalize(normalMatrix*vec3(1.,0.,0.));vWaveY=normalize(normalMatrix*vec3(0.,1.,0.));vWaveN=normalize(normalMatrix*vec3(0.,0.,1.));`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+common)
   .replace('#include <map_fragment>',THREE.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;','diffuseColor *= vec4(pow(max(sampledDiffuseColor.rgb,vec3(0.0)),vec3(2.2)),sampledDiffuseColor.a);'))
   .replace('#include <normal_fragment_maps>',`
    float wl=texture2D(waveHeight,vWaveUV-vec2(waveCell.x,0.)).r;
    float wr=texture2D(waveHeight,vWaveUV+vec2(waveCell.x,0.)).r;
    float wb=texture2D(waveHeight,vWaveUV-vec2(0.,waveCell.y)).r;
    float wt=texture2D(waveHeight,vWaveUV+vec2(0.,waveCell.y)).r;
    vec2 slope=vec2((wr-wl)/(2.*waveCell.x*${TRAY_WORLD.width.toFixed(6)}*trayWorldScale),(wt-wb)/(2.*waveCell.y*${TRAY_WORLD.depth.toFixed(6)}*trayWorldScale));
    #ifdef USE_NORMALMAP
     vec3 micro=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;slope-=micro.xy*normalScale;
    #endif
    normal=normalize(vWaveN-vWaveX*slope.x-vWaveY*slope.y);
    `)
   .replace('#include <clearcoat_normal_fragment_maps>',`
    #ifdef USE_CLEARCOAT
      clearcoatNormal=normal;
    #endif
   `)
   .replace('#include <opaque_fragment>',`
    // The pigment film is opaque colour, not a mirror. Preserve its live advected colour;
    // only a bounded contribution from physical light and water slopes modulates it.
    vec3 film=diffuseColor.rgb*1.06;
    float ripple=clamp(dot(slope,normalize(vec2(.42,.91)))*1.3,-.10,.10);
    float bare=1.-smoothstep(.035,.14,length(pow(max(texture2D(map,vMapUv).rgb,vec3(0.)),vec3(2.2))-waterBase));
    bare*=1.-smoothstep(.20,.62,texture2D(filmField,vWaveUV).z);
    float edge=min(min(vWaveUV.x,1.-vWaveUV.x),min(vWaveUV.y,1.-vWaveUV.y));
    float meniscus=exp(-edge*200.);float rimGlint=exp(-pow((edge-.007)*300.,2.));
    // The unpainted bath has visibly greater reflection than opaque floating pigment.
    float rimShade=exp(-edge*39.0);float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.0);
    outgoingLight=mix(film,outgoingLight,min(.68,waterOpticsBlend+bare*.38))+vec3(ripple*(.24+.40*dot(film,vec3(.2126,.7152,.0722))));
    // Quiet water has a subtle cool depth gradient near the tray wall and a grazing reflection. Pigment remains readable.
    outgoingLight=mix(outgoingLight,outgoingLight*vec3(.89,.94,.97),bare*rimShade*.7)+vec3(.025,.038,.046)*bare*fresnel;
    outgoingLight=outgoingLight*(1.-meniscus*.21)+vec3(rimGlint*(.036+.05*bare));
    // Transmitted diffuse light from below: absorb dark pigment, illuminate clear bath,
    // and increase chroma modestly. No pigment data or printed colors are altered.
    float lamp=clamp(lightboxStrength,0.,1.);
    vec3 lampTint=mix(vec3(.94,1.,1.10),vec3(1.10,1.02,.86),lightboxWarmth);
    vec3 transmission=pow(max(film,vec3(.001)),vec3(.84))*lampTint*(1.15+.18*bare);
    float bright=dot(transmission,vec3(.2126,.7152,.0722));
    transmission=max(vec3(0.),vec3(bright)+(transmission-vec3(bright))*(1.+.26*lamp));
    float gradient=.96+.04*(1.-clamp(length((vWaveUV-.5)*1.4),0.,1.));
    transmission*=gradient;transmission*=1.-meniscus*.12;
    transmission+=vec3(rimGlint*.04+max(0.,ripple)*.055);
    outgoingLight=mix(outgoingLight,transmission,lamp*.88);
    ${CLEAR_WATER_GLSL}
    outgoingLight=max(outgoingLight,vec3(0.));
    #include <opaque_fragment>
   `);
 };
 material.onBeforeRender=()=>{if(material.userData.opticalUniforms)material.userData.opticalUniforms.filmField.value=fluid.materialFilm.read.texture;};
 material.customProgramCacheKey=()=> 'atlas-water-clarity-v10';material.needsUpdate=true;
}
