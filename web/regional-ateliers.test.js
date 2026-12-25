import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRegionalAteliers,REGIONAL_KEYS} from './regional-ateliers.js';
test('ten original distinct regional architectures, one batched room and no workbench collisions',()=>{
 const scene=new THREE.Scene(),a=createRegionalAteliers(scene),signatures=new Set();
 for(const key of REGIONAL_KEYS){const group=a.setTheme({},key),stats=a.getStats();console.log(key,JSON.stringify(stats));assert.equal(stats.key,key);assert.equal(a.group.children.length,1);assert(stats.pieces>55);assert(stats.triangles<50000);assert(stats.drawCalls<=5);assert.equal(stats.violations,0,key+' central footprint violation');assert(group.children.every(o=>o.isMesh&&!o.castShadow&&!o.receiveShadow));signatures.add(stats.signature);}
 assert.equal(signatures.size,10);a.dispose();assert.equal(scene.children.length,0);
});
test('low detail hides ornament batches without rebuilding, and visibility/disposal works',()=>{
 const scene=new THREE.Scene(),a=createRegionalAteliers(scene);
 const first=a.setTheme({},'osmanli'),stats=a.getStats();assert.equal(first,a.setTheme({},'osmanli'));
 a.setQuality('low');assert.equal(a.getStats().quality,'low');assert(a.getStats().activeTriangles<stats.activeTriangles);assert.equal(first,a.setTheme({},'osmanli'));
 a.setVisible(false);assert.equal(a.getStats().activeDrawCalls,0);a.setVisible(true);assert(a.getStats().activeDrawCalls>0);
 const meshes=first.children.slice(),disposed=[];for(const mesh of meshes)mesh.geometry.addEventListener('dispose',()=>disposed.push(mesh.uuid));a.setTheme({},'japon');assert.equal(disposed.length,meshes.length);assert.equal(a.group.children.length,1);a.dispose();
});

test('four new originals use actual finite depth, vertex material variation, distinct props and fixed workbench clearance',()=>{
 const scene=new THREE.Scene(),a=createRegionalAteliers(scene);
 assert.deepEqual(REGIONAL_KEYS.slice(6),['italya','meksika','afrika','amerika']);
 for(const key of REGIONAL_KEYS.slice(6)){
  const group=a.setTheme({},key),stats=a.getStats(),colors=new Set(),materials=new Set();
  let sideObjects=0,backDepth=0,minY=Infinity,maxY=-Infinity;
  for(const mesh of group.children){
   const p=mesh.geometry.attributes.position,c=mesh.geometry.attributes.color;
   materials.add(mesh.name);assert.equal(p.count,c.count,key);
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=c.getX(i),g=c.getY(i),b=c.getZ(i);
    assert([x,y,z,r,g,b].every(Number.isFinite),key+' finite geometry');
    assert(Math.abs(x)>=9.79999||Math.abs(z)>=6.19999,key+' central vertex');
    minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    if(Math.abs(x)>10.05&&y>-1.85&&z>-5.8)sideObjects++;
    if(Math.abs(x)<9&&z> -6.62&&z< -6.23)backDepth++;
    if(i%7===0)colors.add([r,g,b].map(v=>Math.round(v*255)).join(','));
   }
  }
  assert(sideObjects>300,key+' genuinely volumetric side craft props');
  assert(backDepth>900,key+' layered rear room geometry');
  assert(colors.size>25,key+' nonuniform vertex colors');
  assert(maxY-minY>6.5,key+' architectural scale');
  assert(stats.drawCalls<=5&&stats.triangles<30000&&stats.pieces>220);
  if(key==='italya'){const glass=group.children.find(o=>o.name==='glass merged');assert(glass?.material.transparent&&glass.material.opacity<1&&glass.geometry.attributes.position.count>1000);}
  if(key==='meksika')assert(materials.has('glaze merged')&&materials.has('decor merged'));
  if(key==='afrika')assert(materials.has('matte merged')&&colors.size>80);
  if(key==='amerika')assert(materials.has('glow merged')&&materials.has('metal merged'));
  a.setQuality('low');assert(a.getStats().activeDrawCalls<stats.activeDrawCalls);a.setQuality('high');
  a.setVisible(false);assert(a.getStats().activeDrawCalls===0);a.setVisible(true);
 }
 a.dispose();assert.equal(scene.children.length,0);
});
