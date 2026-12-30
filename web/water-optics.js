import {TRAY_WORLD} from './tray-formats.js';
import * as THREE from 'three';
import {CLEAR_WATER_GLSL} from './water-clarity.js';
import {PIGMENT_TRANSMISSION_GLSL} from './lightbox.js';
// Dynamic geometric relief + per-pixel normal, independent of pigment framebuffer.
// Inspired by Three.js GPU water example; original tray-specific shader implementation.
export function attachWaterOptics(material,fluid,getScale,onUniforms){
 material.color.set('#ffffff');material.roughness=.24;material.metalness=0;material.ior=1.333;material.clearcoat=.29;material.clearcoatRoughness=.20;material.envMapIntensity=.48;material.specularIntensity=.43;material.normalScale.set(.020,.020);material.clearcoatNormalScale.set(.020,.020);material.emissiveMap=null;material.emissiveIntensity=.012;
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
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+common+PIGMENT_TRANSMISSION_GLSL)
   .replace('#include <map_fragment>',THREE.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;','diffuseColor *= sRGBTransferEOTF(max(sampledDiffuseColor,vec4(0.)));'))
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
    // Keep RGB-only imported art and known pale/white deposits distinct from bare
    // bath. The material field is a coverage/opacity proxy, not physical thickness.
    vec3 film=diffuseColor.rgb;
    float colorPaint=smoothstep(.035,.14,length(sRGBTransferEOTF(max(texture2D(map,vMapUv),vec4(0.))).rgb-waterBase));
    float fieldCoverage=clamp(texture2D(filmField,vWaveUV).z,0.,1.);
    float fieldSupport=mix(smoothstep(.06,.55,fieldCoverage),smoothstep(.015,.15,fieldCoverage),colorPaint);
    float bare=(1.-colorPaint)*(1.-fieldSupport);
    float opticalOpacity=1.-fieldSupport*(1.-fieldCoverage);
    float ripple=clamp(dot(slope,normalize(vec2(.42,.91)))*1.3,-.10,.10);
    float edge=min(min(vWaveUV.x,1.-vWaveUV.x),min(vWaveUV.y,1.-vWaveUV.y));
    float meniscus=exp(-edge*200.);float rimGlint=exp(-pow((edge-.007)*300.,2.));
    float rimShade=exp(-edge*39.0);float fresnel=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),3.0);
    // A dense pigment is not a mirror. Reflection and wave relief are subordinate
    // to its original colour, especially with the lightbox on.
    float materialLight=min(.58,waterOpticsBlend*(.60+.26*(1.-opticalOpacity))+bare*.32);
    outgoingLight=mix(film,outgoingLight,materialLight);
    outgoingLight*=1.+ripple*(.30+.32*bare);
    outgoingLight=mix(outgoingLight,outgoingLight*vec3(.91,.96,.98),bare*rimShade*.65);
    outgoingLight+=vec3(.012,.019,.024)*bare*fresnel;
    outgoingLight=outgoingLight*(1.-meniscus*.17)+vec3(rimGlint*(.018+.036*bare));
    float lamp=clamp(lightboxStrength,0.,1.);
    vec3 lampTint=mix(vec3(.98,1.,1.04),vec3(1.08,1.02,.90),lightboxWarmth);
    vec3 transmission=transmittedFilm(film,lamp,lightboxWarmth,bare,opticalOpacity);
    float gradient=.96+.04*(1.-clamp(length((vWaveUV-.5)*1.4),0.,1.));
    transmission*=gradient*(1.-meniscus*.10)*(1.+max(0.,ripple)*.12);
    transmission+=vec3(rimGlint*.028*bare);
    outgoingLight=mix(outgoingLight,transmission,lamp*.88);
    ${CLEAR_WATER_GLSL}
    float pigmentWeight=clamp(1.-bare,0.,1.)*colorPaint;
    float luma=dot(outgoingLight,vec3(.2126,.7152,.0722));
    float low=min(min(outgoingLight.r,outgoingLight.g),outgoingLight.b);
    float high=max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
    float chromaGain=min(1.+.36*pigmentWeight* smoothstep(.025,.20,high-low),luma/max(luma-low,.0001));
    vec3 vivid=vec3(luma)+(outgoingLight-vec3(luma))*max(1.,chromaGain);
    outgoingLight=max(vivid,vec3(0.));
    #include <opaque_fragment>
   `);
 };
 material.onBeforeRender=()=>{if(material.userData.opticalUniforms)material.userData.opticalUniforms.filmField.value=fluid.materialFilm.read.texture;};
 material.customProgramCacheKey=()=> 'atlas-water-clarity-v14';material.needsUpdate=true;
}
