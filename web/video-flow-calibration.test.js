import test from 'node:test';
import assert from 'node:assert/strict';
import {growthTrace,captureMilestones,fitRecordedGrowth,dropGrowthDuration} from './video-flow-calibration.js';
import {PHYSICS_PRESETS,filmTraits} from './film-flow.js';
test('contact timeline is the gameplay duration and not frame rate dependent',()=>{
 const d=dropGrowthDuration(.65,1,PHYSICS_PRESETS.traditional);
 assert.equal(d,(300+.65*480)*filmTraits(PHYSICS_PRESETS.traditional).growthTime/1000);
 const r=growthTrace(d);assert.equal(r[0].radiusRatio,.18);assert.equal(r.at(-1).radiusRatio,1);assert(r.every((s,i)=>!i||s.radiusRatio>=r[i-1].radiusRatio));
 const m=captureMilestones(r);assert(m.t50>0&&m.t90>m.t50&&m.t90<d);
});
test('synthetic fixture validates fit mechanics only, never a real video result',()=>{
 const samples=growthTrace(.82,[0,.1,.2,.35,.5,.7,1,1.3]);
 const testFixture={kind:'video-measured',url:'https://example.invalid/synthetic-test-fixture',method:'test fixture, not actual footage',contactSeconds:3,samples};
 const r=fitRecordedGrowth(testFixture,{baselineDuration:.4});
 assert(Math.abs(r.candidate.duration-.82)<.006);assert(r.candidate.rmse<r.baseline.rmse);assert(r.pass);
});
test('reject unmeasured references, poor chronological data and clips without an endpoint',()=>{
 assert.throws(()=>fitRecordedGrowth({kind:'video-inspiration',samples:growthTrace(1)},{baselineDuration:1}),/evidence/);
 const stub={kind:'video-measured',url:'https://example.invalid',method:'test',contactSeconds:1,samples:growthTrace(5)};
 assert.throws(()=>fitRecordedGrowth(stub,{baselineDuration:1}),/endpoint/);
 assert.throws(()=>captureMilestones([{t:1,radiusRatio:.2},{t:0,radiusRatio:.4}]),/samples/);
});
import {sprayGrowthDuration} from './video-flow-calibration.js';
import {ImpactTimeline} from './impact-timeline.js';
test('spray no longer jumps to final size at impact; overlapping flight and growth remain deterministic',()=>{
 const d=sprayGrowthDuration(.65,1,PHYSICS_PRESETS.traditional);
 assert.equal(d,.58);
 assert(sprayGrowthDuration(.8,1,PHYSICS_PRESETS.traditional)>d);
 const q=new ImpactTimeline(),make=(x,flight)=>({x,y:30,radius:8,color:'#af326e',flight,duration:d,profile:{density:1},motion:null});
 q.enqueue([make(10,.1),make(28,.18)]); let lastById={},landCount=0;
 for(let i=0;i<60;i++){for(const e of q.advance(1/60)){if(e.kind==='land'){landCount++;assert(e.radius<e.finalRadius*.3);}assert((lastById[e.id]??0)<e.radius);lastById[e.id]=e.radius;}}
 assert.equal(landCount,2);assert.equal(q.size,0);assert.deepEqual(Object.values(lastById),[8,8]);
});
import {normalDropGrowthDuration,NORMAL_DROP_GROWTH} from './video-flow-calibration.js';
test('single drop and brush spray timings are separate, with gradual single-drop growth through two seconds',()=>{
 const d=normalDropGrowthDuration(.65,1,PHYSICS_PRESETS.traditional);
 assert(d>2.1&&d<2.25);assert(sprayGrowthDuration(.65,1,PHYSICS_PRESETS.traditional)<.7);
 const q=new ImpactTimeline();q.enqueue([{x:50,y:50,radius:40,color:'#c43d35',flight:0,duration:d,growth:NORMAL_DROP_GROWTH,profile:{density:1},motion:null}]);
 assert.equal(q.advance(0)[0].kind,'land');
 for(let i=0;i<120;i++)q.advance(1/60);
 assert.equal(q.size,1);assert(q.snapshot().records[0].grown<40);
 for(let i=0;i<30;i++)q.advance(1/60);assert.equal(q.size,0);
});