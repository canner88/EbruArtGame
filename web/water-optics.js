import * as THREE from 'three';
// Dynamic geometric relief + per-pixel normal, independent of pigment framebuffer.
// Inspired by Three.js GPU water example; original tray-specific shader implementation.
export function attachWaterOptics(material,fluid,getScale,onUniforms){
 material.color.set('#f7f7f7');material.roughness=.24;material.metalness=0;material.ior=1.333;material.clearcoat=.33;material.clearcoatRoughness=.18;material.envMapIntensity=.46;material.specularIntensity=.46;material.normalScale.set(.025,.025);material.clearcoatNormalScale.set(.025,.025);material.emissiveMap=null;material.emissiveIntensity=.022;
 material.onBeforeCompile=shader=>{
  const wave={waveHeight:{value:fluid.waveTexture},waveCell:{value:fluid.cell},trayWorldScale:{value:getScale()},waterOpticsBlend:{value:material.userData.waterTop?.15:.27},waterBase:{value:new THREE.Color(material.userData.waterBase??'#ece5d3')}};
  onUniforms(wave);Object.assign(shader.uniforms,wave);
  const vary=`varying vec2 vWaveUV; varying vec3 vWaveX; varying vec3 vWaveY; varying vec3 vWaveN;`;
  const common=`uniform sampler2D waveHeight;uniform vec2 waveCell;uniform float trayWorldScale;uniform float waterOpticsBlend;uniform vec3 waterBase; ${vary}`;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+common)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    float wl=texture2D(waveHeight,uv-vec2(waveCell.x,0.)).r;
    float wr=texture2D(waveHeight,uv+vec2(waveCell.x,0.)).r;
    float wb=texture2D(waveHeight,uv-vec2(0.,waveCell.y)).r;
    float wt=texture2D(waveHeight,uv+vec2(0.,waveCell.y)).r;
    objectNormal=normalize(vec3(-(wr-wl)/(2.*waveCell.x*9.03*trayWorldScale),-(wt-wb)/(2.*waveCell.y*6.06*trayWorldScale),1.));`)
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
    vec2 slope=vec2((wr-wl)/(2.*waveCell.x*9.03*trayWorldScale),(wt-wb)/(2.*waveCell.y*6.06*trayWorldScale));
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
    float bare=1.-smoothstep(.035,.17,length(film-waterBase));
    float edge=min(min(vWaveUV.x,1.-vWaveUV.x),min(vWaveUV.y,1.-vWaveUV.y));
    float meniscus=exp(-edge*200.);float rimGlint=exp(-pow((edge-.007)*300.,2.));
    // The unpainted bath has visibly greater reflection than opaque floating pigment.
    outgoingLight=mix(film,outgoingLight,min(.62,waterOpticsBlend+bare*.30))+vec3(ripple*(.18+.40*dot(film,vec3(.2126,.7152,.0722))));
    outgoingLight=outgoingLight*(1.-meniscus*.18)+vec3(rimGlint*(.036+.032*bare));
    outgoingLight=max(outgoingLight,vec3(0.));
    #include <opaque_fragment>
   `);
 };
 material.customProgramCacheKey=()=> 'atlas-water-dynamic-fragment-v5';material.needsUpdate=true;
}
