import assert from 'node:assert/strict';
import {CAREER_R7_ORDERS,careerR7Initial,careerR7Evaluate,careerR7Award,careerR7Purchase,createCareerR8Store} from './career-r7.mjs';

const KEY='EbruAtlas.Blood.R7.career.v1';
function fixture(initial=null){
 let raw=initial,failGet=false,failSet=false,failAfterSet=false,writes=0;
 return {
  storage:()=>({getItem(k){assert.equal(k,KEY);if(failGet)throw Error('read blocked');return raw},setItem(k,v){assert.equal(k,KEY);writes++;if(failSet)throw Error('write blocked');raw=v;if(failAfterSet)throw Error('post-write error')}}),
  value:()=>raw,replace:v=>raw=v,readsBlocked:v=>failGet=v,writesBlocked:v=>failSet=v,afterWriteError:v=>failAfterSet=v,writes:()=>writes
 };
}
const order=CAREER_R7_ORDERS[0],events=[1,2,3].map(color=>({type:'pigment',color})),metrics={coverage:.6,colors:6};
function assessment(count){
 const recipe={aspect:1.5,actions:Array.from({length:count},(_,i)=>[0,.1+i*.03,.4,.09,0x123456+i,0,0,0]).flat()};
 return careerR7Evaluate(order,recipe,metrics,events);
}
const base=careerR7Award(careerR7Initial(),order,assessment(60));
const next=careerR7Award(base,order,assessment(70));
let checks=0;
const check=(name,fn)=>{fn();checks++;console.log('PASS',name)};
check('legacy valid record and key unchanged',()=>{
 const f=fixture(JSON.stringify(base)),store=createCareerR8Store(f.storage),s=store.read();assert.equal(s.stored,true);assert.deepEqual(s.state,base);assert.equal(f.writes(),0);
});
check('failed second award preserves XP, coins, dedup and dirty state across modal remount',()=>{
 const f=fixture(JSON.stringify(base)),store=createCareerR8Store(f.storage);store.read();f.writesBlocked(true);
 let s=store.save(next);assert.deepEqual(s.state,next);assert.equal(s.stored,false);assert.equal(s.dirty,true);
 assert.equal(f.value(),JSON.stringify(base));s=store.read();assert.deepEqual(s.state,next);assert.equal(s.reason,'unavailable');
 assert.equal(careerR7Award(s.state,order,assessment(70)),null);
});
check('repeated blocked retry safe; restoration persists exact session once and reload retains it',()=>{
 const f=fixture(JSON.stringify(base)),store=createCareerR8Store(f.storage);store.read();f.writesBlocked(true);store.save(next);
 assert.deepEqual(store.retry().state,next);assert.equal(f.value(),JSON.stringify(base));
 f.writesBlocked(false);let s=store.retry();assert.equal(s.stored,true);assert.equal(s.dirty,false);assert.equal(f.value(),JSON.stringify(next));
 let n=f.writes();s=store.retry();assert.equal(f.writes(),n);assert.deepEqual(s.state,next);assert.deepEqual(createCareerR8Store(f.storage).read().state,next);
});
check('purchases remain in dirty session and do not duplicate',()=>{
 const f=fixture(JSON.stringify(base)),store=createCareerR8Store(f.storage);store.read();f.writesBlocked(true);store.save(next);const bought=careerR7Purchase(store.read().state,'fine');assert(bought);store.save(bought);assert.deepEqual(store.read().state,bought);assert.equal(careerR7Purchase(store.read().state,'fine'),null);
 f.writesBlocked(false);assert.equal(store.retry().stored,true);assert.deepEqual(JSON.parse(f.value()),bought);
});
check('external replacement cannot be silently overwritten',()=>{
 const f=fixture(JSON.stringify(base)),store=createCareerR8Store(f.storage);store.read();f.writesBlocked(true);store.save(next);f.writesBlocked(false);
 const external=JSON.stringify({...base,xp:500,coins:9});f.replace(external);let n=f.writes(),s=store.retry();assert.equal(s.reason,'conflict');assert.equal(s.dirty,true);assert.deepEqual(s.state,next);assert.equal(f.value(),external);assert.equal(f.writes(),n);
});
check('blocked initial read and nonempty recovered record preserves both',()=>{
 const f=fixture(JSON.stringify(base)),store=createCareerR8Store(f.storage);f.readsBlocked(true);assert.equal(store.read().stored,false);store.save(next);f.readsBlocked(false);
 const s=store.retry();assert.equal(s.reason,'conflict');assert.deepEqual(s.state,next);assert.equal(f.value(),JSON.stringify(base));assert.equal(f.writes(),0);
});
check('no existing record and initial read blocked can be retried safely',()=>{
 const f=fixture(),store=createCareerR8Store(f.storage);f.readsBlocked(true);store.read();store.save(base);f.readsBlocked(false);const s=store.retry();
 assert.equal(s.stored,true);assert.equal(f.value(),JSON.stringify(base));
});
check('malformed existing record is preserved, not overwritten',()=>{
 const f=fixture('{oops'),store=createCareerR8Store(f.storage);assert.equal(store.read().stored,false);const n=store.save(base);assert.equal(n.reason,'conflict');assert.equal(f.value(),'{oops');assert.equal(f.writes(),0);
});
check('write succeeds then throws: retry detects exact persisted session, no duplicate write',()=>{
 const f=fixture(JSON.stringify(base)),store=createCareerR8Store(f.storage);store.read();f.afterWriteError(true);assert.equal(store.save(next).stored,false);
 assert.equal(f.value(),JSON.stringify(next));const n=f.writes();assert.equal(store.retry().stored,true);assert.equal(f.writes(),n);
});
check('temporary read outage preserves last known state even without dirty progress',()=>{
 const f=fixture(JSON.stringify(base)),store=createCareerR8Store(f.storage);store.read();f.readsBlocked(true);assert.deepEqual(store.read().state,base);assert.equal(store.read().stored,false);f.readsBlocked(false);assert.equal(store.retry().stored,true);
});
console.log(JSON.stringify({careerR8Storage:checks,passed:checks}));
