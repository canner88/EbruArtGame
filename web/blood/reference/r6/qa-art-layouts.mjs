import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {openCore,STRIDE,LIMIT} from '../../engine.mjs';
const oldFile=process.env.EBRU_R5_WASM||'r5-core.wasm';
const newFile=process.env.EBRU_R6_WASM||'ebru-core.wasm';
const old=await openCore(readFileSync(oldFile));
const bytes=readFileSync(newFile);
const fresh=await openCore(bytes);
const {instance}=await WebAssembly.instantiate(bytes,{});
const e=instance.exports;e.__wasm_call_ctors?.();
assert.equal(typeof e.ebru_plan_art,'function');
const invalid=e.blood_alloc(4*LIMIT*STRIDE,16)>>>0;assert(invalid);
try{
 for(const a of [0.49,2.01,NaN,Infinity,-Infinity])assert.equal(e.ebru_plan_art(invalid,4096,0,0,1432,a),0);
 assert.equal(e.ebru_plan_art(invalid,4096,11,0,1432,1.5),0);
 assert.equal(e.ebru_plan_art(invalid,4096,0,3,1432,1.5),0);
 assert.equal(e.ebru_plan_art(invalid,0,0,0,1432,1.5),0);
}finally{e.blood_free(invalid,4*LIMIT*STRIDE)}
function planArt(style,theme,seed,aspect){
 const bytes=LIMIT*STRIDE*4,p=e.blood_alloc(bytes,16)>>>0;assert(p);
 try{const n=e.ebru_plan_art(p,LIMIT*STRIDE,style,theme,seed>>>0,aspect);assert(n>0&&n<LIMIT);return new Float32Array(e.memory.buffer,p,n*STRIDE).slice()}
 finally{e.blood_free(p,bytes)}
}
function family(seed,s){return (seed+Math.floor(seed/3)+s)%3}
const output=process.argv[2]||'evidence/final';mkdirSync(output,{recursive:true});
const ground=0xeee4cc,styles=[3,4,8,9,10],names={3:'Hatip',4:'Sal',8:'Lale',9:'Karanfil',10:'Sumbul'};
function rgb(p,i){return (p[i]<<16)|(p[i+1]<<8)|p[i+2]}
function validRecipe(a,aspect){
 assert(a.length/STRIDE<LIMIT&&a.every(Number.isFinite));
 const pal=new Set([ground]),kinds={};
 for(let i=0;i<a.length;i+=STRIDE){const k=a[i];assert(Number.isInteger(k)&&k>=0&&k<=12);kinds[k]=(kinds[k]||0)+1;
 if([0,3,4,5,6,11,12].includes(k))assert(a[i+1]>=0&&a[i+1]<=aspect+1e-6&&a[i+2]>=0&&a[i+2]<=1);
 if(k===0){assert(Number.isInteger(a[i+4])&&a[i+4]>=0&&a[i+4]<=0xffffff);pal.add(a[i+4]);assert(a[i+3]>0)}}
 return {pal,kinds};
}
const legacy=[];
for(let style=0;style<11;style++)for(let theme=0;theme<3;theme++)for(const seed of [1428,8031]){
 const base=old.plan(style,theme,seed,1.5),current=fresh.plan(style,theme,seed,1.5);assert.deepEqual(current,base);
 assert.deepEqual(old.render(base,96,64),fresh.render(current,96,64));
 const smartBase=old.planSmart(style,theme,seed,1.5),smart=fresh.planSmart(style,theme,seed,1.5);
 assert.deepEqual(smart,smartBase);assert.deepEqual(old.render(smartBase,96,64),fresh.render(smart,96,64));
 if(!styles.includes(style)){const art=planArt(style,theme,seed,1.5);assert.deepEqual(art,smart);}
 legacy.push({style,theme,seed,classicExact:true,smartExact:true});
}
const matrix=[],pairs=[],seedsByFamily={};
const holdouts=Array.from({length:18},(_,i)=>1013+i);
for(const s of styles){
 const by=[[],[],[]];for(const seed of holdouts)by[family(seed,s)].push(seed);
 assert(by.every(x=>x.length===6));for(let seed=1013;seed<1030;seed++)assert.notEqual(family(seed,s),family(seed+1,s));
 seedsByFamily[s]=by;
}
for(const s of styles)for(let f=0;f<3;f++)for(let theme=0;theme<3;theme++){
 const seed=seedsByFamily[s][f][theme]; // holdout per family/palette, not examples chosen for appearance
 for(const [w,h] of [[80,160],[90,160],[144,96],[160,90],[160,80]]){
  const aspect=w/h,t=performance.now(),a=planArt(s,theme,seed,aspect),planMs=performance.now()-t;
  if(aspect===1.5)assert.deepEqual(a,planArt(s,theme,seed,aspect));
  const {pal,kinds}=validRecipe(a,aspect);
  const raw=fresh.render(a,w,h),coverage=fresh.coverageRows(a,w,h,0,h);
  let off=0,opaque=0,bare=0;
  for(let i=0;i<raw.length;i+=4){if(!pal.has(rgb(raw,i)))off++;if(raw[i+3]===255)opaque++;}
  for(const alpha of coverage){assert(alpha===0||alpha===255);if(!alpha)bare++}
  assert.equal(off,0);assert.equal(opaque,w*h);assert(bare/(w*h)<0.25);
  matrix.push({style:s,family:f,theme,seed,aspect,ops:a.length/8,planMs,kinds,coverage:1-bare/(w*h),offPalette:off});
 }
 console.log('matrix',s,f,theme,seed);
}
function ppm(file,p,w,h){const pix=Buffer.alloc(w*h*3);for(let i=0,j=0;i<p.length;i+=4,j+=3){pix[j]=p[i];pix[j+1]=p[i+1];pix[j+2]=p[i+2]}writeFileSync(file,Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),pix]))}
function edges(p,w,h){
 let diff=0,total=0,strong=0;
 function d(i,j){return Math.sqrt(((p[i*4]-p[j*4])**2+(p[i*4+1]-p[j*4+1])**2+(p[i*4+2]-p[j*4+2])**2)/3)/255}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;
  if(x+1<w){const v=d(i,i+1);diff+=v;total++;if(v>.15)strong++}
  if(y+1<h){const v=d(i,i+w);diff+=v;total++;if(v>.15)strong++}
 }
 return {meanColorEdge:diff/total,strongShare:strong/total};
}
function mask(p,s){
 return Array.from({length:p.length/4},(_,i)=>{
 const [r,g,b]=p.slice(i*4,i*4+3);
 if(s===10)return b>r*1.07&&b>g*1.04&&r<160;
 if(s===3)return r<90&&g<135&&b<160;
 if(s>=8)return r>g*1.24&&r>b*1.22&&g<180;
 return false;
 });
}
function xor(a,b){return a.reduce((n,v,i)=>n+(v!==b[i]?1:0),0)/a.length}
function components(m,w,h,s){
 // Dilate authentic pigment threshold by a tiny radius for contiguous
 // flower tiers, then count sizable foreground regions. A diagnostic,
 // not semantic object segmentation; inspect actual images as well.
 const r=s===10?2:1,arr=new Uint8Array(m.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(m[y*w+x])for(let yy=Math.max(0,y-r);yy<=Math.min(h-1,y+r);yy++)for(let xx=Math.max(0,x-r);xx<=Math.min(w-1,x+r);xx++)arr[yy*w+xx]=1;
 let groups=[];
 for(let i=0;i<arr.length;i++)if(arr[i]){
  let q=[i],count=0;arr[i]=0;
  while(q.length){const v=q.pop(),x=v%w,y=Math.floor(v/w);count++;
   for(const [xx,yy] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]])if(xx>=0&&xx<w&&yy>=0&&yy<h&&arr[yy*w+xx]){arr[yy*w+xx]=0;q.push(yy*w+xx)}
  }
  if(count>=m.length*0.004)groups.push(count);
 }
 return groups.sort((a,b)=>b-a);
}
const differences=[];
// Genuine matrix holdouts at family representative seeds, two ratios.
// Old examples 1428/8031 also compared across all five.
for(const s of styles)for(const [w,h] of [[360,240],[180,320]]){
 const aspect=w/h,masks=[];
 for(let f=0;f<3;f++){
  const seed=seedsByFamily[s][f][3],a=planArt(s,0,seed,aspect);
  const raw=fresh.render(a,w,h),aa=fresh.render(a,w,h,ground,true);
  ppm(output+'/'+names[s]+'-f'+f+'-'+w+'x'+h+'.ppm',aa,w,h);
  const m=mask(raw,s);masks.push(m);
  const comp=s===4?[]:components(m,w,h,s);
  differences.push({style:s,seed,family:f,aspect,componentAreas:comp,ops:a.length/8,edges:edges(raw,w,h)});
 }
 if(s!==4)for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)assert(xor(masks[a],masks[b])>0.012);
}
for(const s of styles)for(const seed of [1428,8031]){
 const w=360,h=240,aspect=w/h,a=old.planSmart(s,0,seed,aspect),b=planArt(s,0,seed,aspect);
 assert.notDeepEqual(a,b);
 const rawOld=old.render(a,w,h),rawNew=fresh.render(b,w,h);
 const before=old.render(a,w,h,ground,true),after=fresh.render(b,w,h,ground,true);
 ppm(output+'/r5-'+names[s]+'-'+seed+'.ppm',before,w,h);ppm(output+'/r6-'+names[s]+'-'+seed+'.ppm',after,w,h);
 const qa={style:s,seed,family:family(seed,s),oldEdges:edges(rawOld,w,h),newEdges:edges(rawNew,w,h)};
 if(s!==4){qa.oldComponentAreas=components(mask(rawOld,s),w,h,s);qa.newComponentAreas=components(mask(rawNew,s),w,h,s)}
 pairs.push(qa);
}
const timings=matrix.map(x=>x.planMs).sort((a,b)=>a-b);
const summary={source:'Actual Blood WASM, holdout seeds 1013–1030; new family fixed before scoring. Classic and R5 smart unchanged. Six other styles delegate exactly to R5 smart. Component threshold and edge statistics are diagnostics, not human aesthetic scores.',legacyClassicAndSmartPairs:legacy.length,smartArtDelegationExact:legacy.filter(x=>!styles.includes(x.style)).length,artMatrixCases:matrix.length,invalidCallsRejected:8,minCoverage:Math.min(...matrix.map(x=>x.coverage)),offPalette:matrix.reduce((a,x)=>a+x.offPalette,0),maxOps:Math.max(...matrix.map(x=>x.ops)),medianPlanMs:timings[Math.floor(timings.length/2)],p95PlanMs:timings[Math.floor(timings.length*0.95)],newWasmSha256:createHash('sha256').update(bytes).digest('hex'),oldWasmSha256:createHash('sha256').update(readFileSync(oldFile)).digest('hex'),seedsByFamily,differences,pairs,matrix};
writeFileSync(output+'/qa-art-layouts.json',JSON.stringify(summary,null,2));
console.log(JSON.stringify({...summary,matrix:undefined}));
