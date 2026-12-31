import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {openCore,STRIDE,LIMIT} from '../../engine.mjs';

const oldFile=process.env.EBRU_R4_WASM||'r4-core.wasm';
const newFile=process.env.EBRU_R5_WASM||'ebru-core.wasm';
const old=await openCore(readFileSync(oldFile));
const bytes=readFileSync(newFile);
const fresh=await openCore(bytes);
const {instance}=await WebAssembly.instantiate(bytes,{});
const e=instance.exports;e.__wasm_call_ctors?.();
assert.equal(typeof e.ebru_plan_smart,'function');
assert.equal(typeof e.ebru_composition_score,'function');
const invalidPtr=e.blood_alloc(LIMIT*STRIDE*4,16)>>>0;
assert(invalidPtr);
try{
 for(const aspect of [0.49,2.01,NaN,Infinity,-Infinity]){
  assert.equal(e.ebru_plan_smart(invalidPtr,LIMIT*STRIDE,0,0,1428,aspect),0);
  assert.equal(e.ebru_composition_score(invalidPtr,8,0,aspect),-1);
 }
 assert.equal(e.ebru_plan_smart(invalidPtr,LIMIT*STRIDE,11,0,1428,1.5),0);
 assert.equal(e.ebru_plan_smart(invalidPtr,LIMIT*STRIDE,0,3,1428,1.5),0);
 assert.equal(e.ebru_plan_smart(invalidPtr,0,0,0,1428,1.5),0);
}finally{e.blood_free(invalidPtr,LIMIT*STRIDE*4)}

function planSmart(style,theme,seed,aspect){
 const size=LIMIT*STRIDE*4,p=e.blood_alloc(size,16)>>>0;
 assert(p);
 try{const n=e.ebru_plan_smart(p,LIMIT*STRIDE,style,theme,seed>>>0,aspect);assert(n>0&&n<LIMIT);return new Float32Array(e.memory.buffer,p,n*STRIDE).slice()}
 finally{e.blood_free(p,size)}
}
function score(ops,style,aspect){
 const size=ops.byteLength,p=e.blood_alloc(size,16)>>>0;
 assert(p);
 try{new Float32Array(e.memory.buffer,p,ops.length).set(ops);return e.ebru_composition_score(p,ops.length,style,aspect)}
 finally{e.blood_free(p,size)}
}
const output=process.argv[2]||'evidence';
mkdirSync(output,{recursive:true});
const comparisons=[],legacy=[],matrix=[];
const seeds=[1428,8031],ground=0xeee4cc,styles=['Battal','Gelgit','Tarakli','Hatip','Sal','Kabuk','Buket','KusKanadi','Lale','Karanfil','Sumbul'];
const rgb=(p,i)=>(p[i]<<16)|(p[i+1]<<8)|p[i+2];
function ppm(file,p,w,h){const pixels=Buffer.alloc(w*h*3);for(let i=0,j=0;i<p.length;i+=4,j+=3){pixels[j]=p[i];pixels[j+1]=p[i+1];pixels[j+2]=p[i+2]}writeFileSync(file,Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),pixels]))}
function validRecipe(a,aspect){
 assert(a.length/STRIDE<LIMIT);assert.equal(a.length%STRIDE,0);assert(a.every(Number.isFinite));
 const pal=new Set([ground]),kinds={};
 for(let i=0;i<a.length;i+=STRIDE){const k=a[i];assert(Number.isInteger(k)&&k>=0&&k<=12);kinds[k]=(kinds[k]||0)+1;if([0,3,4,5,6,11,12].includes(k))assert(a[i+1]>=0&&a[i+1]<=aspect+1e-6&&a[i+2]>=0&&a[i+2]<=1);if(k===0){assert(Number.isInteger(a[i+4])&&a[i+4]>=0&&a[i+4]<=0xffffff);pal.add(a[i+4]);assert(a[i+3]>0)}}
 return {pal,kinds}
}
for(const seed of seeds)for(let theme=0;theme<3;theme++)for(let style=0;style<11;style++){
 const original=old.plan(style,theme,seed,1.5),actual=fresh.plan(style,theme,seed,1.5);
 assert.deepEqual(actual,original);
 assert.deepEqual(old.render(original,120,80),fresh.render(actual,120,80));
 legacy.push({style,theme,seed,byteExact:true,ops:original.length/8});
}
for(const seed of seeds)for(let theme=0;theme<3;theme++)for(let style=0;style<11;style++){
 for(const [w,h] of [[80,160],[90,160],[144,96],[160,90],[160,80]]){
  const aspect=w/h;
  const start=performance.now();const plan=planSmart(style,theme,seed,aspect),planningMs=performance.now()-start;
  if(aspect===1.5){assert.deepEqual(plan,planSmart(style,theme,seed,aspect));assert.notDeepEqual(plan,planSmart(style,theme,seed+1,aspect));}
  const {pal,kinds}=validRecipe(plan,aspect);
  const actual=fresh.render(plan,w,h);
  let offPalette=0,bare=0,opaque=0;
  for(let i=0;i<actual.length;i+=4){if(!pal.has(rgb(actual,i)))offPalette++; if(actual[i+3]===255)opaque++;}
  assert.equal(offPalette,0);assert.equal(opaque,w*h);
  const mask=fresh.coverageRows(plan,w,h,0,h);for(const m of mask){assert(m===0||m===255);if(m===0)bare++}
  assert(bare/(w*h)<0.25);
  const ranking=score(plan,style,aspect);
  assert(Number.isFinite(ranking)&&ranking>0&&ranking<=100.0001);
  matrix.push({seed,theme,style,aspect,ops:plan.length/8,planningMs,ranking,kinds,offPalette,coverage:1-bare/(w*h)});
 }
 console.log('checked',seed,theme,style);
}
for(const seed of seeds)for(const style of [3,4,8,9,10]){
 const w=480,h=320,aspect=w/h;
 const base=old.plan(style,0,seed,aspect),improved=planSmart(style,0,seed,aspect);
 let scoreOld=score(base,style,aspect),scoreNew=score(improved,style,aspect);
 const before=old.render(base,w,h,ground,true),after=fresh.render(improved,w,h,ground,true);
 assert.notDeepEqual(before,after);
 ppm(output+'/r4-'+styles[style]+'-'+seed+'.ppm',before,w,h);
 ppm(output+'/r5-'+styles[style]+'-'+seed+'.ppm',after,w,h);
 comparisons.push({style,name:styles[style],seed,scoreOld,scoreNew,delta:scoreNew-scoreOld,baseOps:base.length/8,smartOps:improved.length/8});
 console.log(comparisons.at(-1));
}
const sorted=matrix.map(x=>x.planningMs).sort((a,b)=>a-b);
const summary={scope:'Actual Blood WASM; composition rank is an explicit low-res heuristic, not an artistic quality score. R4 legacy plan and raw output remain unchanged. New Smart candidate selection uses three actual recipe previews.',legacyExact:legacy.length,smartMatrixCount:matrix.length,planningMedianMs:sorted[Math.floor(sorted.length/2)],planningP95Ms:sorted[Math.floor(sorted.length*0.95)],maxOps:Math.max(...matrix.map(x=>x.ops)),minCoverage:Math.min(...matrix.map(x=>x.coverage)),offPalette:matrix.reduce((a,b)=>a+b.offPalette,0),comparisons,matrix};
writeFileSync(output+'/qa-composition.json',JSON.stringify(summary,null,2));
console.log(JSON.stringify({...summary,matrix:undefined}));
