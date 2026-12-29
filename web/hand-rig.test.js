import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHeldTool} from './held-tool.js';
import {createHandRig} from './hand-rig.js';

const near=(a,b,e=1e-5)=>assert(Math.abs(a-b)<e,`expected ${a} near ${b}`);
const finiteGeometry=o=>{if(o.geometry?.attributes?.position){const a=o.geometry.attributes.position.array;for(let i=0;i<a.length;i++)assert(Number.isFinite(a[i]));}};
const settle=(obj,n=24)=>{for(let i=0;i<n;i++)obj.tick(1/60);};

test('five articulated fingers, nails and anatomical palm/wrist/forearm stay finite during different grips',()=>{
 const scene=new THREE.Scene(),r=createHandRig(scene);
 for(const tool of ['needle','drop','spray','comb','swirl']){
  r.setTarget({tool,contact:true,loading:tool==='spray',speed:.75,charge:.5});
  r.flick(.85);settle(r);r.root.traverse(finiteGeometry);
  assert.equal(r.pose.tool,tool);
  assert(r.pose.closure>.7);
 }
 for(const id of ['index','middle','ring','little','thumb','palm','wrist-joint','forearm','sleeve']){
  assert(r.root.getObjectByName(id),id);
 }
 let handsMeshes=0,triangles=0;
 r.root.traverse(o=>{if(o.isMesh){handsMeshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 console.log('Hand mesh budget',handsMeshes,triangles);
 assert(handsMeshes<=20);assert(triangles<9000);
});

test('brush power grip and needle pinch are distinct, thumb/finger surface deforms on contact',()=>{
 const scene=new THREE.Scene(),r=createHandRig(scene),index=r.root.getObjectByName('index');
 r.setTarget({tool:'needle',contact:false});settle(r);
 const before=Array.from(index.geometry.attributes.position.array);
 const init=r.pose.pinch;
 r.setTarget({tool:'spray',contact:true,loading:true});settle(r,48);
 assert(init>.9&&r.pose.pinch<.05);
 assert(before.some((v,i)=>Math.abs(v-index.geometry.attributes.position.array[i])>.001));
 assert(r.pose.loading>.95);
});

test('tool contact origin, hand grip anchor and true pot dip height stay bound to the painted tool',()=>{
 const scene=new THREE.Scene(),held=createHeldTool(scene);
 held.configure({shape:'fan',size:1.1},{teeth:11,spacing:.4});
 held.update({tool:'spray',color:'#223344',x:.7,z:-.25,angle:.5,tilt:35,loading:true,tipY:.067,loadColor:'#e25532',loadLevel:.7});
 near(held.root.position.y,.067);near(held.root.position.x,.7);near(held.root.position.z,-.25);
 assert.equal(held.root.visible,true);
 assert.equal(held.hand.parent.name,'');
 const p=new THREE.Vector3(),q=new THREE.Vector3();held.root.updateMatrixWorld(true);
 held.hand.getWorldPosition(p);held.hand.parent.localToWorld(q.fromArray([0,1.02,0]));near(p.distanceTo(q),0);
 held.flick(1);settle(held,8);held.root.traverse(finiteGeometry);
 near(held.root.position.y,.067);
 held.update({tool:'comb',color:'#123456',x:.15,z:.25,tilt:60,contact:true,radius:.4});
 near(held.root.position.y,.261);
 near(held.hand.position.z,.555);held.root.traverse(finiteGeometry);
 held.hide();assert(!held.root.visible);
});

test('bristles bend and wrist animation advances without losing root/tool position',()=>{
 const scene=new THREE.Scene(),held=createHeldTool(scene);
 held.update({tool:'spray',color:'#446688',x:1,z:2,tilt:28,contact:false,radius:.25});
 let spray=held.root.getObjectByName('spray'),bristle=spray.getObjectByName('brush-bristle-8');assert(bristle&&spray.children.filter(o=>o.name.startsWith('brush-bristle-')).length===17);
 const before=bristle.quaternion.clone();
 held.flick(1);settle(held,3);assert(before.angleTo(bristle.quaternion)>.02);
 settle(held,40);near(held.root.position.x,1);near(held.root.position.z,2);
 assert(before.angleTo(bristle.quaternion)<.02);
});

test('finger UVs and smaller anatomical grip remain textured; hand can hide without hiding held tool',()=>{const scene=new THREE.Scene(),held=createHeldTool(scene);held.update({tool:'needle',color:'#b7463d',x:0,z:0});const finger=held.hand.getObjectByName('index');assert.equal(finger.geometry.attributes.uv.count,finger.geometry.attributes.position.count);assert(held.hand.getObjectByName('grip-pronation').scale.x<1);held.setHandVisible(false);assert(!held.hand.visible&&held.root.visible);held.setHandVisible(true);assert(held.hand.visible);});
