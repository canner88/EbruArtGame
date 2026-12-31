import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {openCore} from './engine.mjs';
if(!isMainThread){
 const core=await openCore(workerData.wasm);parentPort.postMessage({ready:true});
 parentPort.on('message',({a,w,h,start,rows,aa})=>{const pixels=core.renderRows(a,w,h,start,rows,0xeee4cc,aa);parentPort.postMessage({start,pixels},[pixels.buffer])});
}else{
 const wasm=readFileSync(new URL('ebru-core.wasm',import.meta.url)),core=await openCore(wasm),a=core.plan(2,0,1428,1.5);
 const w=720,h=480,report={};
 const workers=[0,1].map(()=>new Worker(new URL(import.meta.url),{workerData:{wasm}}));
 await Promise.all(workers.map(w=>new Promise(r=>w.once('message',r))));
 for(const aa of [false,true]){
  const start=performance.now(),full=core.render(a,w,h,0xeee4cc,aa),single=Math.round(performance.now()-start);
  const begin=performance.now(),chunks=await Promise.all(workers.map((worker,i)=>new Promise(resolve=>{worker.once('message',resolve);worker.postMessage({a,w,h,start:i*240,rows:240,aa})})));
  const tiled=new Uint8ClampedArray(w*h*4);for(const c of chunks)tiled.set(c.pixels,c.start*w*4);
  const parallel=Math.round(performance.now()-begin);assert.deepEqual(tiled,full);
  report[aa?'antialias':'raw']={singleMs:single,parallelMs:parallel,byteExact:true,speedRatio:single/parallel};
 }
 await Promise.all(workers.map(w=>w.terminate()));mkdirSync('r3evidence',{recursive:true});writeFileSync('r3evidence/tile-qa.json',JSON.stringify(report,null,2));console.log(report)
}
