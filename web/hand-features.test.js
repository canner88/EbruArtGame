import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {ToolControl,normalizeHandControls,DEFAULT_HAND_CONTROLS} from './tool-control.js';
import {loadHandControls,saveHandControls,HAND_CONTROL_KEY} from './hand-controls-ui.js';
import {fingerJointPose,createHandRig} from './hand-rig.js';
import {createBristleFlex,createPaintParticles,PARTICLE_LIMIT} from './brush-motion.js';
import {createHeldTool} from './held-tool.js';
const close=(a,b,e=1e-5)=>assert(Math.abs(a-b)<e,`${a} != ${b}`);

test('resolution-independent calibrated motion, adjustable pressure, rotation, tilt and real pen pressure',()=>{
 const a=new ToolControl({smoothing:0}),b=new ToolControl({smoothing:0});
 a.beginMotion({x:120,y:80},100,1);b.beginMotion({x:360,y:240},100,3);
 const v=a.sampleMotion({x:150,y:80},140,1),w=b.sampleMotion({x:450,y:240},140,3);
 close(v.speed,w.speed);assert(v.speed>0&&v.speed<1);close(v.pressure,w.pressure);
 a.configure({speedGain:2,pressureGain:.65,velocityPressure:.25,rotationGain:1.5,tiltGain:.5});
 a.beginMotion({x:120,y:80},200);const lo=a.sampleMotion({x:150,y:80},240,1,.2);
 assert(lo.speed>v.speed);assert(lo.pressure<v.pressure);
 const hi=a.sampleMotion({x:180,y:80},280,1,.9);assert(hi.pressure>lo.pressure);
 a.rotate(10);close(a.angle,15);a.incline(10);close(a.tilt,33);a.endMotion();assert.equal(a.speed,0);assert.equal(a.penPressure,null);
 const cfg=normalizeHandControls({handedness:'bad',speedGain:99,pressureGain:-20,smoothing:Infinity,reduceMotion:'yes'});
 assert.equal(cfg.handedness,'right');assert.equal(cfg.speedGain,2.2);assert.equal(cfg.pressureGain,.45);assert.equal(cfg.smoothing,DEFAULT_HAND_CONTROLS.smoothing);assert.equal(cfg.reduceMotion,false);
});

test('hand/control user preferences round-trip independently and corrupt values are safe',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const saved=saveHandControls({handedness:'left',speedGain:1.45,pressureGain:.7,reduceMotion:true},storage);
 assert(store.has(HAND_CONTROL_KEY));assert.deepEqual(loadHandControls(storage),saved);
 store.set(HAND_CONTROL_KEY,'broken');assert.deepEqual(loadHandControls(storage),normalizeHandControls());
 assert.deepEqual(loadHandControls({getItem(){throw Error('blocked');}}),normalizeHandControls());
});

test('articulated phalanges follow shaft clearance and distinct pinch/power grips',()=>{
 for(let i=0;i<4;i++){
  const a=fingerJointPose(i,{closure:.9,pinch:0,pressure:.85}),b=fingerJointPose(i,{closure:.6,pinch:1,pressure:.2});
  assert.equal(a.length,5);
  for(const p of a.slice(1))assert(Math.hypot(p.x,p.z)>=.12);
  assert(a.some((p,j)=>p.distanceTo(b[j])>.005));
 }
 const scene=new THREE.Scene(),h=createHandRig(scene);h.setTarget({tool:'spray',contact:true,pressure:.9,speed:1});for(let i=0;i<30;i++)h.tick(1/60);
 assert(h.pose.pressure>.85);assert(Number.isFinite(h.pose.pronation));
 h.setControls({handedness:'left',reduceMotion:true});h.flick(1);for(let i=0;i<15;i++)h.tick(1/60);
 assert.equal(h.root.scale.x,-1);assert.equal(h.pose.handedness,'left');assert.equal(h.pose.pulse,0);
});

test('each flexible bristle has its own elastic deflection and anchored ferrule ring',()=>{
 const a=new THREE.Mesh(new THREE.CylinderGeometry(.025,.012,.34,10,6)),b=new THREE.Mesh(new THREE.CylinderGeometry(.025,.012,.34,10,6));
 const af=createBristleFlex(a,0),bf=createBristleFlex(b,7),before=a.geometry.attributes.position.array.slice(),height=a.geometry.parameters.height;
 for(let i=0;i<12;i++){af.tick(1/60,{contact:true,pressure:.9,flick:.8,speed:.6});bf.tick(1/60,{contact:true,pressure:.9,flick:.8,speed:.6});}
 assert(!Object.is(af.deflection.z,bf.deflection.z));assert(Math.abs(af.deflection.z)>.01);
 let changed=0,rootCount=0;
 const arr=a.geometry.attributes.position.array;
 for(let i=0;i<arr.length;i+=3){if(Math.abs(before[i+1]-height*.5)<1e-5){rootCount++;close(arr[i],before[i]);close(arr[i+2],before[i+2]);}else if(Math.abs(arr[i+2]-before[i+2])>.005)changed++;}
 assert(rootCount>0&&changed>10);
 for(let i=0;i<60;i++)af.tick(1/60,{pressure:0});
 assert(Math.abs(af.deflection.z)<.001);af.reset();assert.deepEqual(a.geometry.attributes.position.array,before);
});

test('detached pigment particles hit exact world coordinate, cap pool, animate after held tool hides',()=>{
 const scene=new THREE.Scene(),fx=createPaintParticles(scene);
 const n=fx.spawn({source:new THREE.Vector3(0,.49,0),targets:[{x:.42,z:-.37,surfaceY:.258}],tool:'drop',color:'#dd4322',charge:1,dropCount:1});assert.equal(n,1);
 fx.tick(.05);assert.equal(fx.body.count,1);
 for(let i=0;i<3;i++)fx.tick(.055);
 assert.equal(fx.body.count,0);assert.equal(fx.hit.count,1);
 const m=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();fx.hit.getMatrixAt(0,m);m.decompose(p,q,s);
 close(p.x,.42);close(p.z,-.37);close(p.y,.263);
 fx.spawn({source:new THREE.Vector3(0,.52,0),tool:'spray',color:'#123456',charge:1,dropCount:999});assert(fx.count<=PARTICLE_LIMIT);
 fx.setReduced(true);assert.equal(fx.count,0);assert.equal(fx.spawn({source:new THREE.Vector3(0,.4,0),charge:1}),0);
 const held=createHeldTool(scene);held.update({tool:'spray',color:'#15a388',x:.2,z:.45,tilt:0,contact:true,charge:.9,pressure:.8});
 held.tick(1/60);assert(held.root.getObjectByName('wet-bristle-beads').count>0);
 const before=held.hand.getObjectByName('palm'),right=new THREE.Vector3(),left=new THREE.Vector3();
 before.getWorldPosition(right);held.setControlSettings({handedness:'left'});before.getWorldPosition(left);
 close(right.x+left.x,.4,.01);close(held.root.position.x,.2);close(held.root.position.z,.45);
 held.flick(.8,{charge:.8,dropCount:5,targets:[{x:.4,z:.7}],surfaceY:.258});assert(held.effectsActive);held.hide();held.tick(.05);assert(held.particles.body.count>0);
 for(let i=0;i<10;i++)held.tick(.06);assert(!held.effectsActive);
});
