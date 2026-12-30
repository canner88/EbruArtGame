import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {attachWaterOptics} from './water-optics.js';
import {resolveFilmMask} from './water-clarity.js';
import {transmittedPigment} from './lightbox.js';
test('R2 optical mask preserves white paint, legacy pigment, and the bare liner separately',()=>{
 const clear=resolveFilmMask(0,0),white=resolveFilmMask(0,1),old=resolveFilmMask(.8,0),thin=resolveFilmMask(.35,.4);
 assert.equal(clear.bare,1);assert.equal(white.bare,0);assert.equal(white.thinReveal,0);
 assert.equal(old.bare,0);assert.equal(old.thinReveal,0);
 assert.equal(thin.bare,0);assert.ok(thin.thinReveal>0&&thin.thinReveal<=.06);assert.equal(thin.opticalOpacity,.4);
 assert.ok(resolveFilmMask(.35,.15).thinReveal>resolveFilmMask(.35,.85).thinReveal);
});
test('R2 backlight is bounded, vivid and does not add white emission to dense ink',()=>{
 const colors=[[0,0,0],[.001,.001,.001],[.42,.055,.024],[.02,.13,.44],[.04,.36,.10],[.95,.8,.2],[1,1,1]];
 for(const c of colors){
  assert.deepEqual(transmittedPigment(c,0,.65,0,1),c);
  const output=transmittedPigment(c,1,.65,0,1);
  assert.ok(output.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 }
 assert.deepEqual(transmittedPigment(colors[0],1),colors[0]);
 assert.ok(Math.max(...transmittedPigment(colors[1],1))<.003);
 const r=transmittedPigment(colors[2],.85,.65),b=transmittedPigment(colors[3],.85,.65);
 assert.ok(r[0]-r[2]>colors[2][0]-colors[2][2]);assert.ok(b[2]-b[0]>colors[3][2]-colors[3][0]);
 assert.ok(b[2]>b[1]&&b[1]>b[0]);
});
test('R2 Three shader inserts exact pigment decode and optical-only sampling, tracks ping-pong texture',()=>{
 const material=new THREE.MeshPhysicalMaterial({map:new THREE.Texture(),normalMap:new THREE.Texture(),clearcoatNormalMap:new THREE.Texture()});
 const fluid={waveTexture:new THREE.Texture(),cell:new THREE.Vector2(1/80,1/60),materialFilm:{read:{texture:new THREE.Texture()}}};
 let uniforms;
 attachWaterOptics(material,fluid,()=>1.0,u=>uniforms=u);
 const shader={vertexShader:THREE.ShaderLib.physical.vertexShader,fragmentShader:THREE.ShaderLib.physical.fragmentShader,uniforms:{}};
 material.onBeforeCompile(shader);
 assert.ok(shader.fragmentShader.includes('sRGBTransferEOTF(max(sampledDiffuseColor,vec4(0.)))'));
 assert.ok(shader.fragmentShader.includes('vec3 transmittedFilm('));
 assert.ok(shader.fragmentShader.includes('surfaceReflection=clamp(totalSpecular'));
 assert.ok(shader.fragmentShader.includes('texture2D(filmField,vWaveUV).z'));
 assert.ok(shader.fragmentShader.includes('filmReveal'));
 assert.ok(shader.vertexShader.includes('transformed.z+=texture2D(waveHeight,uv).r'));
 assert.equal(uniforms.filmField.value,fluid.materialFilm.read.texture);
 const next=new THREE.Texture();fluid.materialFilm.read.texture=next;material.onBeforeRender();
 assert.equal(uniforms.filmField.value,next);assert.equal(shader.uniforms.filmField.value,next);
 assert.equal(material.customProgramCacheKey(),'atlas-water-clarity-v14');
});
test('R3 optical edge keeps dense pale paint while allowing weak near-bath material overlap to reveal water',()=>{
 const empty=resolveFilmMask(0,0),weak=resolveFilmMask(0,.1),dense=resolveFilmMask(0,.8),knownWhite=resolveFilmMask(0,1),legacy=resolveFilmMask(.4,0);
 assert.equal(empty.bare,1);
 assert.ok(weak.bare>.9);
 assert.equal(dense.bare,0);
 assert.equal(knownWhite.bare,0);assert.equal(knownWhite.thinReveal,0);
 assert.equal(legacy.bare,0);
});
test('R3 water ray uses an aspect-scaled finite bottom intersection and parallel overhead view',()=>{
 const material=new THREE.MeshPhysicalMaterial({map:new THREE.Texture(),normalMap:new THREE.Texture(),clearcoatNormalMap:new THREE.Texture()});
 attachWaterOptics(material,{waveTexture:new THREE.Texture(),cell:new THREE.Vector2(.01,.01),materialFilm:{read:{texture:new THREE.Texture()}}},()=>1,()=>{});
 const shader={vertexShader:THREE.ShaderLib.physical.vertexShader,fragmentShader:THREE.ShaderLib.physical.fragmentShader,uniforms:{}};
 material.onBeforeCompile(shader);
 assert.match(shader.fragmentShader,/refract\(-geometryViewDir,normal,1\.\/1\.333\)/);
 assert.match(shader.fragmentShader,/normalTravel=max\(\.48,-dot\(transmittedRay,vWaveN\)\)/);
 assert.match(shader.fragmentShader,/\(\.10\/\(max\(\.1,trayWorldScale\)\*normalTravel\)\)/);
 assert.match(shader.fragmentShader,/vec2\(1\.\/\d+\.\d+,1\.\/\d+\.\d+\)/);
 assert.match(shader.fragmentShader,/vec3 bathAbsorption=exp\(/);
});