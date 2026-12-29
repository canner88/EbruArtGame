import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {sampleBroadBrush,broadHalfWidth,BROAD_MAX_DABS} from './broad-brush.js';
import {createHeldTool} from './held-tool.js';
const near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,`${a} != ${b}`);
const sample=(x,y,previous=null,more={})=>sampleBroadBrush({point:{x,y},previous,radius:30,pressure:.6,angle:0,color:'#a52639',...more});
test('flat contact produces connected transverse pigment disks, actual pressure scales width, angle rotates edge',()=>{
 const a=sample(100,120),b=sample(100,120,null,{angle:Math.PI/2}),light=sample(100,120,null,{pressure:.1});
 assert.equal(a.deposits.length,5);assert.equal(b.deposits.length,5);near(a.bandWidth,60);assert(light.bandWidth<a.bandWidth);
 near(a.deposits[0].px-a.deposits[0].r,70);near(a.deposits.at(-1).px+a.deposits.at(-1).r,130);
 for(let i=1;i<a.deposits.length;i++)assert(a.deposits[i].px-a.deposits[i-1].px<2*a.deposits[i].r);
 for(const d of b.deposits)near(d.px,100);
 near(b.deposits[0].py,99.3);
});
test('spacing carry makes normal strokes deterministic regardless of pointer segments',()=>{
 const start={x:100,y:100},end={x:100,y:135},mid={x:100,y:119};
 const whole=sample(end.x,end.y,start),first=sample(mid.x,mid.y,start),last=sample(end.x,end.y,mid,{carry:first.carry});
 assert(!whole.truncated&&!first.truncated&&!last.truncated);
 assert.equal(whole.deposits.length,first.deposits.length+last.deposits.length);
 whole.deposits.forEach((d,i)=>{const e=[...first.deposits,...last.deposits][i];near(d.px,e.px);near(d.py,e.py);near(d.r,e.r);});
 near(whole.carry,last.carry);
 assert.equal(sample(100,100,start).deposits.length,0);
});
test('extreme pointer events are bounded and flagged, invalid data and tray edges safe',()=>{
 const fast=sample(100,10000,{x:100,y:100});
 assert(fast.truncated);assert(fast.deposits.length<=BROAD_MAX_DABS);near(fast.deposits.at(-1).py,10000);
 const edge=sample(1,1,null,{width:100,height:100});assert(edge.deposits.length>0);assert(edge.deposits.every(d=>d.px>=0&&d.py>=0&&d.px<=100&&d.py<=100));
 assert.equal(sampleBroadBrush({point:{x:NaN,y:0},radius:30}).deposits.length,0);
 assert.equal(sampleBroadBrush({point:{x:0,y:0},radius:-10}).deposits.length,0);
});
test('distinct broad held brush matches wet band width, bows under pressure, keeps contact centre and does not spray',()=>{
 const scene=new THREE.Scene(),held=createHeldTool(scene),radius=.37,pressure=.85,tipY=.258;
 held.update({tool:'broad',color:'#a52639',x:1,z:-.5,tipY,contact:true,angle:1.2,tilt:25,radius,pressure,speed:.7});
 const group=held.root.getObjectByName('broad'),hair=group.getObjectByName('broad-brush-hair'),bar=group.getObjectByName('broad-brush-ferrule');
 assert(group.visible&&!held.root.getObjectByName('spray').visible);near(hair.scale.x,broadHalfWidth(radius,pressure));assert(bar.isMesh);
 const before=Array.from(hair.geometry.attributes.position.array);
 for(let i=0;i<24;i++)held.tick(1/60);
 const after=hair.geometry.attributes.position.array,center=hair.localToWorld(new THREE.Vector3(0,-.18,0));
 near(center.x,1);near(center.y,tipY);near(center.z,-.5);
 assert(after.some((v,i)=>Math.abs(v-before[i])>.01));
 assert.equal(held.flick(1),0);assert.equal(held.particles.count,0);
 assert(held.root.getObjectByName('broad-brush-handle'));
 held.update({tool:'needle',color:'#a52639',x:1,z:0});assert(!group.visible);
});
