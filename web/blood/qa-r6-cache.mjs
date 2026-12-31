// Test actual R5 vs R6 WASM with exact categorical, AA, coverage and print outputs.
// Usage: node qa-r6-cache.mjs <R5.wasm> <R6.wasm> [output.json]
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {openCore} from './engine.mjs';
const oldBytes=fs.readFileSync(process.argv[2]),newBytes=fs.readFileSync(process.argv[3]||'ebru-core.wasm');
const old=await openCore(oldBytes),fresh=await openCore(newBytes),uncached=await openCore(newBytes,{cacheLimit:0});
const MAP_FLOATS=97*49*2;
let checkCount=0;
const equal=(a,b,label)=>{assert.deepEqual(a,b,label);checkCount++};
const timed=fn=>{const t=performance.now(),value=fn();return {ms:performance.now()-t,value}};
const median=xs=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const base=[0,.41,.5,.18,0x123456,0,0,0,0,.76,.52,.13,0xabc123,0,0,0,0,.9,.8,.15,0xeee4cc,0,0,0];
const events=Array.from({length:12},(_,i)=>[13,.36+(i%4)*.28,.24+Math.floor(i/4)*.26,.21+(i%3)*.04,.25+(i%4)*.16,(i%2?-.32:.37),.12+(i%3)*.06,.25]);
const recipe=new Float32Array([...base,...events.flat()]);
const w=300,h=200,g=0xeee4cc;
const modes={
 raw:c=>c.render(recipe,w,h,g),
 AA:c=>c.render(recipe,w,h,g,true),
 tile:c=>c.renderRows(recipe,w,h,37,91,g),
 tileAA:c=>c.renderRows(recipe,w,h,37,91,g,true),
 print:c=>c.printRows(recipe,w,h,0,h),
 coverage:c=>c.coverageRows(recipe,w,h,0,h),
};
const result={timing:{},legacyPlans:0};
// First call must solve all 12 distinct events; cold measured separately.
const oldFirst=timed(()=>modes.raw(old)),cold=timed(()=>modes.raw(fresh));
equal(oldFirst.value,cold.value,'cold raw');
assert.equal(fresh.flowCacheInfo().solvedMaps,12);
assert.equal(fresh.flowCacheInfo().entries,12);
result.cold={R5Ms:oldFirst.ms,R6Ms:cold.ms,entries:12};
for(const [name,fn] of Object.entries(modes)){
 const baseline=[],warm=[];
 for(let i=0;i<3;i++){
   const a=timed(()=>fn(old)),b=timed(()=>fn(fresh));equal(a.value,b.value,name+' exact '+i);
   baseline.push(a.ms);warm.push(b.ms);
 }
 const oldMs=median(baseline),warmMs=median(warm);
 result.timing[name]={oldMs,warmMs,improvementPercent:100*(1-warmMs/oldMs),oldSamples:baseline,warmSamples:warm};
 assert.ok(warmMs<oldMs*.5,name+' >=50% target missed');
}
const uncachedColdAA=timed(()=>modes.AA(uncached));equal(modes.AA(fresh),uncachedColdAA.value,'R6 without LRU AA');
result.uncachedColdAA=uncachedColdAA.ms;
assert.equal(uncached.flowCacheInfo().entries,0);
// Full/uneven partitions remain exact with cache, for RGBA and 1-byte coverage.
for(const [name,fn] of Object.entries({raw:(c,s,r)=>c.renderRows(recipe,w,h,s,r,g),aa:(c,s,r)=>c.renderRows(recipe,w,h,s,r,g,true),print:(c,s,r)=>c.printRows(recipe,w,h,s,r),coverage:(c,s,r)=>c.coverageRows(recipe,w,h,s,r)})){
 const full=fn(fresh,0,h),parts=[fn(fresh,0,37),fn(fresh,37,72),fn(fresh,109,91)];
 equal(Buffer.from(full),Buffer.concat(parts.map(x=>Buffer.from(x))),name+' uneven partition');
}
// Same exact aspect, different absolute resolution: reuse. Mutating an event
// invalidates precisely that entry, not the previous 11.
let info=fresh.flowCacheInfo();
fresh.renderRows(recipe,150,100,0,100,g);
assert.equal(fresh.flowCacheInfo().solvedMaps,info.solvedMaps);
const updated=recipe.slice();updated[updated.length-1]=.12;info=fresh.flowCacheInfo();
const ink=fresh.render(updated,w,h,g);
equal(ink,old.render(updated,w,h,g),'one elapsed update');
assert.equal(fresh.flowCacheInfo().solvedMaps-info.solvedMaps,1);
assert.equal(fresh.flowCacheInfo().cacheHits-info.cacheHits,11);
assert.notDeepEqual(ink,cold.value);
result.elapsedSingleMiss=true;
// Cache key includes aspect (but not absolute size).
info=fresh.flowCacheInfo();
const portrait=new Float32Array([0,.3,.5,.16,0xaacc32,0,0,0,13,.5,.5,.22,.5,.28,.08,.25]);
equal(fresh.render(portrait,180,240,g),old.render(portrait,180,240,g),'portrait aspect');
assert.equal(fresh.flowCacheInfo().solvedMaps-info.solvedMaps,1);
info=fresh.flowCacheInfo();fresh.render(portrait,90,120,g);assert.equal(fresh.flowCacheInfo().solvedMaps,info.solvedMaps);
equal(fresh.render(portrait,240,180,g),old.render(portrait,240,180,g),'new aspect');
assert.equal(fresh.flowCacheInfo().solvedMaps-info.solvedMaps,1);
// Undo after changing active recipe uses original exact key, no pixel cache.
equal(fresh.render(recipe,w,h,g),cold.value,'undo original');
const cacheFields=c=>{const {wasmBytes,...rest}=c.flowCacheInfo();return rest};
const beforeInvalid=cacheFields(fresh);
for(const invalid of [
 new Float32Array([...recipe,...events[0]]), // 13 events
 new Float32Array([...base,...[13,.71,.51,.22,.5,.37,.16,.1],...[13,.77,.52,.08,.5,.3,.1,.2]]), // miss then malformed later
 new Float32Array([...base,...[13,.7,.5,.23,.5,.3,.1,NaN]]),
]){
 assert.throws(()=>fresh.render(invalid,w,h,g));
 equal(cacheFields(fresh),beforeInvalid,'cache unchanged on rejected transaction');
}
assert.throws(()=>fresh.renderRows(recipe,w,h,180,21,g));
equal(cacheFields(fresh),beforeInvalid,'cache unchanged on invalid dimensions');
equal(fresh.render(recipe,w,h,g),cold.value,'successful after rejection');
// Actual ABI rejection before writing output: wrong key, stale aspect, malformed
// slots, NaN field, folded map, out-of-wall translation, insufficient size.
const {instance:{exports:e}}=await WebAssembly.instantiate(newBytes,{});e.__wasm_call_ctors?.();
const own=[],alloc=size=>{const p=e.blood_alloc(size,16);assert.ok(p);own.push([p,size]);return p};
try {
 const a0=new Float32Array([...base,...events[0]]),n=a0.length/8,slot=new Uint32Array(n);slot[n-1]=1;
 const key=new Float32Array([...events[0],1.5]),op=alloc(a0.byteLength),sp=alloc(slot.byteLength),kp=alloc(key.byteLength),mp=alloc(MAP_FLOATS*4),evp=alloc(32),out=alloc(30*20*4);
 new Float32Array(e.memory.buffer,op,a0.length).set(a0);new Uint32Array(e.memory.buffer,sp,slot.length).set(slot);new Float32Array(e.memory.buffer,kp,9).set(key);new Float32Array(e.memory.buffer,evp,8).set(events[0]);
 assert.equal(e.ebru_r5_grid(evp,8,mp,MAP_FLOATS,1.5,0,1),1);
 const good=new Float32Array(e.memory.buffer,mp,MAP_FLOATS).slice();
 const valid=(ops=a0.length,sl=slot.length,ks=9,ms=MAP_FLOATS,mode=0,width=30,height=20,rows=20)=>e.ebru_r6_render_prepared(op,ops,sp,sl,kp,ks,mp,ms,out,30*20*4,width,height,0,rows,g,mode);
 assert.equal(valid(),1);
 const expected=await fresh.render(a0,30,20,g);equal(new Uint8Array(e.memory.buffer,out,30*20*4).slice(),new Uint8Array(expected),'direct prepared output');
 const verifyBad=(change,restore,call=valid)=>{
   new Uint8Array(e.memory.buffer,out,30*20*4).fill(0x5a);change();
   assert.equal(call(),0);assert.ok(new Uint8Array(e.memory.buffer,out,30*20*4).every(x=>x===0x5a));checkCount++;restore();
 };
 const keyview=()=>new Float32Array(e.memory.buffer,kp,9),mapview=()=>new Float32Array(e.memory.buffer,mp,MAP_FLOATS),slotview=()=>new Uint32Array(e.memory.buffer,sp,slot.length);
 verifyBad(()=>keyview()[8]=1.4,()=>keyview().set(key));
 verifyBad(()=>keyview()[6]=-.12,()=>keyview().set(key));
 verifyBad(()=>slotview()[0]=1,()=>slotview().set(slot));
 verifyBad(()=>slotview()[n-1]=2,()=>slotview().set(slot));
 verifyBad(()=>mapview()[50]=NaN,()=>mapview().set(good));
 verifyBad(()=>mapview()[2]=-.1,()=>mapview().set(good));
 verifyBad(()=>mapview().fill(1),()=>mapview().set(good));
 verifyBad(()=>{},()=>{},()=>valid(a0.length,slot.length,9,MAP_FLOATS-1));
 verifyBad(()=>{},()=>{},()=>valid(a0.length,slot.length,9,MAP_FLOATS,4));
 verifyBad(()=>{},()=>{},()=>valid(a0.length,slot.length,9,MAP_FLOATS,1,30,20,19));
 result.directInvalidChecks=10;
}finally{for(let i=own.length-1;i>=0;i--)e.blood_free(...own[i])}
// 48 distinct recipe identities, each short event. Deterministic cache cap,
// no stale read when an evicted event is requested again; bounded WASM highwater.
const stress=await openCore(newBytes),beforeStress=stress.flowCacheInfo();
for(let i=0;i<48;i++){
 const a=new Float32Array([...base,...[13,.35+i*.01,.5,.2,.5,.22,.07,.035]]);
 stress.render(a,w,h,g);
 const s=stress.flowCacheInfo();assert.ok(s.entries<=24&&s.bytes<=24*(MAP_FLOATS+9)*4);
}
const afterStress=stress.flowCacheInfo();
assert.equal(afterStress.entries,24);assert.equal(afterStress.solvedMaps,48);
const evicted=new Float32Array([...base,...[13,.35,.5,.2,.5,.22,.07,.035]]);
equal(stress.render(evicted,w,h,g),old.render(evicted,w,h,g),'evicted recomputes exact');
assert.equal(stress.flowCacheInfo().solvedMaps,49);
assert.equal(stress.flowCacheInfo().entries,24);
result.cacheStress={distinctEvents:48,limit:24,before:beforeStress,after:stress.flowCacheInfo()};
assert.ok(afterStress.wasmBytes<8*1024*1024,'WASM memory growth exceeded stress budget');
// Keep R4/R5 kinds 0–12 unchanged by the optimization.
for(let style=0;style<11;style++){
 const a=old.plan(style,1,1428,1.5),b=fresh.plan(style,1,1428,1.5);equal(a,b,'legacy plan');
 equal(old.render(a,150,100,g),fresh.render(b,150,100,g),'legacy raw');
 equal(old.render(a,150,100,g,true),fresh.render(b,150,100,g,true),'legacy full-AA');result.legacyPlans++;
}
result.checkCount=checkCount;result.finalCache=fresh.flowCacheInfo();
console.log(JSON.stringify(result,null,2));if(process.argv[4])fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');
