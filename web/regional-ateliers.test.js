import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRegionalAteliers,REGIONAL_KEYS} from './regional-ateliers.js';
test('six original distinct regional architectures, one batched room and no workbench collisions',()=>{
 const scene=new THREE.Scene(),a=createRegionalAteliers(scene),signatures=new Set();
 for(const key of REGIONAL_KEYS){const group=a.setTheme({},key),stats=a.getStats();console.log(key,JSON.stringify(stats));assert.equal(stats.key,key);assert.equal(a.group.children.length,1);assert(stats.pieces>55);assert(stats.triangles<50000);assert(stats.drawCalls<=5);assert.equal(stats.violations,0,key+' central footprint violation');assert(group.children.every(o=>o.isMesh&&!o.castShadow&&!o.receiveShadow));signatures.add(stats.signature);}
 assert.equal(signatures.size,6);a.dispose();assert.equal(scene.children.length,0);
});
test('low detail hides ornament batches without rebuilding, and visibility/disposal works',()=>{
 const scene=new THREE.Scene(),a=createRegionalAteliers(scene);
 const first=a.setTheme({},'osmanli'),stats=a.getStats();assert.equal(first,a.setTheme({},'osmanli'));
 a.setQuality('low');assert.equal(a.getStats().quality,'low');assert(a.getStats().activeTriangles<stats.activeTriangles);assert.equal(first,a.setTheme({},'osmanli'));
 a.setVisible(false);assert.equal(a.getStats().activeDrawCalls,0);a.setVisible(true);assert(a.getStats().activeDrawCalls>0);
 const meshes=first.children.slice(),disposed=[];for(const mesh of meshes)mesh.geometry.addEventListener('dispose',()=>disposed.push(mesh.uuid));a.setTheme({},'japon');assert.equal(disposed.length,meshes.length);assert.equal(a.group.children.length,1);a.dispose();
});
