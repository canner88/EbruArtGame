import test from 'node:test';
import assert from 'node:assert/strict';
import {ImpactTimeline} from './impact-timeline.js';
const drop=(x=20,flight=.2,radius=50)=>({x,y:30,radius,color:'#b7463d',flight,duration:.6,profile:{density:1},motion:{px:x,py:30,dx:0,dy:0,radius:30,radial:4,swirl:0}});
test('no pigment is emitted in flight; land and growth have separate ordered events',()=>{
 const q=new ImpactTimeline();const [d]=q.enqueue([drop()]);
 for(let i=0;i<11;i++)assert.deepEqual(q.advance(1/60),[]);
 const land=q.advance(1/60);assert.equal(land.length,1);assert.equal(land[0].id,d.id);assert.equal(land[0].kind,'land');assert.ok(land[0].radius<50);
 let last=land[0].radius;for(let i=0;i<38;i++)for(const e of q.advance(1/60)){assert.equal(e.previousRadius,last);assert.ok(e.radius>=last);last=e.radius}
 assert.equal(last,50);assert.equal(q.size,0);
});
test('two separate impacts coexist rather than force the first fully grown',()=>{
 const q=new ImpactTimeline();q.enqueue([drop()]);for(let i=0;i<6;i++)q.advance(1/60);q.enqueue([drop(40,.1)]);
 const emitted=[];for(let i=0;i<7;i++)emitted.push(...q.advance(1/60));
 assert.equal(q.size,2);const lands=emitted.filter(e=>e.kind==='land');assert.equal(lands.length,2);assert.ok(lands.every(e=>e.radius<50));
 assert.ok(lands[0].id<lands[1].id);
});
test('brush drops deposit at contact with no premature pigment and one stamp motion',()=>{
 const q=new ImpactTimeline();q.enqueue([{...drop(1,.1),duration:0},{...drop(2,.15),duration:0,motion:null}]);
 for(let i=0;i<5;i++)assert.deepEqual(q.advance(1/60),[]);
 const events=q.advance(1/60);assert.equal(events[0].kind,'land');assert.equal(events[0].radius,50);assert.ok(events[0].motion);
 for(let i=0;i<3;i++){const next=q.advance(1/60);if(next.length){assert.equal(next[0].motion,null);assert.equal(next[0].radius,50)}}
 assert.equal(q.size,0);
});
test('undo checkpoint retains pending older drop with its relative time and growth, not newer one',()=>{
 const q=new ImpactTimeline();q.enqueue([drop()]);for(let i=0;i<15;i++)q.advance(1/60);const snapshot=q.snapshot();q.enqueue([drop(80)]);q.flush();q.restore(snapshot);
 assert.equal(q.size,1);const output=q.flush();assert.equal(output[0].x,20);assert.ok(output[0].previousRadius>0);assert.equal(output[0].radius,50);
});
test('explicit print/save barrier flushes once, ordered by impact; invalid or overflow group is atomic',()=>{
 const q=new ImpactTimeline({maxPending:2});q.enqueue([drop(2,.2)]);
 assert.throws(()=>q.enqueue([drop(3),drop(4)]));assert.equal(q.size,1);
 assert.throws(()=>q.enqueue([{...drop(1),radius:NaN}]));assert.equal(q.size,1);
 q.enqueue([drop(1,.1)]);assert.deepEqual(q.flush().map(e=>e.x),[1,2]);assert.deepEqual(q.flush(),[]);
});
import * as THREE from 'three';
import {createPaintParticles} from './brush-motion.js';
test('visible particle flight uses the exact same simulation timestamp as the GPU intent',()=>{
 const q=new ImpactTimeline(),visual=createPaintParticles(new THREE.Scene()),[timing]=q.enqueue([drop(20,.2)]);
 visual.spawn({source:new THREE.Vector3(0,1,0),targets:[{x:1,z:1,surfaceY:0,...timing}],dropCount:1,tool:'drop'});
 for(let i=0;i<11;i++){assert.equal(q.advance(1/60).length,0);visual.tick(.08,q.time);assert.equal(visual.body.count,1);assert.equal(visual.hit.count,0)}
 const [land]=q.advance(1/60);visual.tick(.001,q.time);assert.equal(land.kind,'land');assert.equal(visual.body.count,0);assert.equal(visual.hit.count,1);
});
