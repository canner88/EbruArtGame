import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHeldTool} from './held-tool.js';
import {createHandRig} from './hand-rig.js';
import {combOffsets} from './tool-control.js';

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

test('R3 comb has nineteen fine pins, the selected pins touch their exact simulated offsets and remain attached to rail',()=>{
 const scene=new THREE.Scene(),held=createHeldTool(scene),profile={teeth:11,spacing:.39,stagger:.45,curve:.2,wave:.15,tip:.14};
 held.configure({},profile);
 held.update({tool:'comb',color:'#123456',x:.25,z:-.4,angle:0,contact:true,radius:.37,pressure:.85});
 settle(held,24);held.root.updateMatrixWorld(true);
 const bar=held.root.getObjectByName('comb-beveled-rail'),grip=held.hand.getObjectByName('grip-pronation');
 assert(bar?.geometry?.type==='ExtrudeGeometry');near(grip.rotation.x,Math.atan2(.40,.67));
 const comb=held.root.getObjectByName('comb'),pins=comb.children.filter(o=>o.name.startsWith('comb-pin-')),offsets=combOffsets(profile,.37,0);
 assert.equal(pins.length,19);assert.equal(pins.filter(o=>o.visible).length,profile.teeth);
 for(let i=0;i<offsets.length;i++){
  const tip=pins[i].localToWorld(new THREE.Vector3(0,-.5,0)),base=pins[i].localToWorld(new THREE.Vector3(0,.5,0));
  near(tip.x,.25+offsets[i].x);near(tip.z,-.4+offsets[i].y);near(tip.y,.261);
  near(base.x,tip.x);near(base.y,.261+.46);near(base.z,-.4+.28);
 }
 held.setControlSettings({handedness:'left'});assert.equal(held.hand.scale.x,-1);
 near(held.root.position.y,.261);assert.equal(pins.filter(o=>o.visible).length,11);
});

test('R3 horsehair clusters have five separate fibers, shape changes keep roots inside bound handle',()=>{
 const scene=new THREE.Scene(),held=createHeldTool(scene);
 const brush=held.root.getObjectByName('spray'),strands=brush.children.filter(o=>o.name.startsWith('brush-bristle-'));
 assert.equal(strands.length,17);assert.equal(strands.reduce((n,m)=>n+m.userData.fiberCount,0),85);
 for(const shape of ['round','fan','point']){
  held.configure({shape,size:1.1},{teeth:7});
  held.update({tool:'spray',color:'#135246',x:0,z:0,angle:0,tilt:28,contact:true,radius:.3});
  for(const m of strands.filter(o=>o.visible)){
   const root=m.userData.rootPoint,actual=new THREE.Vector3(0,m.geometry.parameters.height*.5,0).applyQuaternion(m.quaternion).add(m.position);
   near(root.distanceTo(actual),0);assert(root.y>.33&&root.y<.36);assert(m.geometry.attributes.color);
  }
  assert.equal(strands.filter(o=>o.visible).length,shape==='point'?5:17);
 }
 held.flick(.8);settle(held,10);held.root.traverse(finiteGeometry);
});
test('R5 licensed continuous textured hand is visible and deforms on grip without primitive fingers',()=>{
 const scene=new THREE.Scene(),r=createHandRig(scene),mesh=r.root.getObjectByName('human-skin');
 assert(mesh.visible&&mesh.geometry.attributes.position.count===515);
 assert.equal(mesh.geometry.index.count/3,798);
 for(const name of ['palm','forearm','index','middle','ring','little','thumb','index-nail'])assert.equal(r.root.getObjectByName(name).visible,false);
 const before=Array.from(mesh.geometry.attributes.position.array);
 r.setTarget({tool:'drop',contact:true,pressure:.9});settle(r,24);
 assert(before.some((x,i)=>Math.abs(x-mesh.geometry.attributes.position.array[i])>.001));finiteGeometry(mesh);
});
