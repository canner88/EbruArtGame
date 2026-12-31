import fs from 'node:fs';
fs.mkdirSync('r3evidence',{recursive:true});
import {performance} from 'node:perf_hooks';
import {openCore} from './engine.mjs';
const bytes=fs.readFileSync('ebru-core.wasm');
const {instance}=await WebAssembly.instantiate(bytes,{});
const e=instance.exports;e.__wasm_call_ctors?.();
const core=await openCore(bytes);
const a=1.5,W=144,H=96;
const ptr=e.blood_alloc(8,16)>>>0;
const pair=()=>Array.from(new Float32Array(e.memory.buffer,ptr,2));
function point(x,y,cx,cy,r,vx,vy,t,dir){
 if(e.ebru_flow_point(ptr,2,x,y,cx,cy,r,vx,vy,t,a,dir)!==1) throw Error('point reject');return pair();
}
const sources=new Float32Array([6,.65,.5,.30,1,.48,.09,1.5,6,.84,.52,.27,1,-.15,.45,1.5,6,.055,.09,.23,1,.62,-.53,1.5]);
const sp=e.blood_alloc(sources.byteLength,16)>>>0;new Float32Array(e.memory.buffer,sp,sources.length).set(sources);
function group(x,y,dir){
 if(e.ebru_flow_group_point(sp,sources.length,ptr,2,x,y,a,dir)!==1) throw Error('group reject');return pair();
}
function norm(x,y){return Math.hypot(x[0]-y[0],x[1]-y[1])}
const metrics={maxRoundtrip:0,maxWallDisplacement:0,maxDetError:0,minDet:Infinity,maxDet:-Infinity,maxDisplacement:0,outOfBounds:0,gridPoints:0,activePoints:0};
let t0=performance.now(),gw=81,gh=55,gsize=gw*gh*8,gp=e.blood_alloc(gsize,16)>>>0;
const grids=[];
for(const dir of [0,1]){
 if(e.ebru_flow_grid(sp,sources.length,gp,gsize/4,gw,gh,a,dir)!==1)throw Error('grid reject');
 grids.push(new Float32Array(e.memory.buffer,gp,gsize/4).slice());
}
let dets=[];
for(let j=0;j<gh;j++) for(let i=0;i<gw;i++){
 let x=i*a/(gw-1),y=j/(gh-1),idx=(j*gw+i)*2,q=Array.from(grids[1].subarray(idx,idx+2)),p=[x,y],disp=norm(q,p);
 metrics.gridPoints++;metrics.maxDisplacement=Math.max(metrics.maxDisplacement,disp);
 if(q[0]<0||q[0]>a||q[1]<0||q[1]>1)metrics.outOfBounds++;
 if(i===0||j===0||i===gw-1||j===gh-1)metrics.maxWallDisplacement=Math.max(metrics.maxWallDisplacement,disp);
 if(disp<0.00001)continue;
 metrics.activePoints++;
 metrics.maxRoundtrip=Math.max(metrics.maxRoundtrip,norm(group(...q,0),p));
 const d=.0008;
 let [l,r,b,t]=[group(x-d,y,1),group(x+d,y,1),group(x,y-d,1),group(x,y+d,1)];
 let det=((r[0]-l[0])*(t[1]-b[1])-(t[0]-b[0])*(r[1]-l[1]))/(4*d*d);
 dets.push(Math.abs(det-1));
 metrics.minDet=Math.min(metrics.minDet,det);metrics.maxDet=Math.max(metrics.maxDet,det);metrics.maxDetError=Math.max(metrics.maxDetError,Math.abs(det-1));
}
dets.sort((a,b)=>a-b);metrics.p95DetError=dets[Math.floor(.95*dets.length)];metrics.gridMs=performance.now()-t0;
const decays=[0,.05,.15,.3,.6,1,1.5].map(t=>({t,d:point(.75,.5,.75,.5,.28,.38,0,t,1)[0]-.75}));
const drop1=[0,.66,.50,.36,0x173c46,0,0,0],drop2=[0,.80,.48,.20,0xb94c3f,0,0,0],drop3=[0,.58,.62,.1,0x177c80,0,0,0];
const initial=new Float32Array([...drop1,...drop2,...drop3]);
const solo=[6,.70,.50,.35,0,.58,-.16,1.5];
let start=performance.now();
const base=core.render(initial,W,H);
const actual=core.render(new Float32Array([...initial,...solo]),W,H);
const concurrent=core.render(new Float32Array([...initial,...sources]),W,H);
const sequential=core.render(new Float32Array([...initial,...Array.from(sources,(x,i)=>i%8===4?0:x)]),W,H);
const exactMs=performance.now()-start;
let prev=Float32Array.from(base),next=new Float32Array(prev.length);
const phase=t=>t/(1+6*t),N=12;
const sample=(x,y,c)=>prev[(y*W+x)*4+c];
start=performance.now();
for(let k=1;k<=N;k++){
 const diff=phase(1.5*k/N)-phase(1.5*(k-1)/N),dt=diff/(1-6*diff);
 for(let j=0;j<H;j++) for(let i=0;i<W;i++){
  let q=point((i+.5)/H,(j+.5)/H,solo[1],solo[2],solo[3],solo[5],solo[6],dt,0);
  let x=Math.max(0,Math.min(W-1,q[0]*H-.5)),y=Math.max(0,Math.min(H-1,q[1]*H-.5));
  let ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,nx=Math.min(ix+1,W-1),ny=Math.min(iy+1,H-1);
  for(let c=0;c<3;c++)next[(j*W+i)*4+c]=(1-v)*((1-u)*sample(ix,iy,c)+u*sample(nx,iy,c))+v*((1-u)*sample(ix,ny,c)+u*sample(nx,ny,c));
  next[(j*W+i)*4+3]=255;
 }
 [prev,next]=[next,prev];
}
const iterativeMs=performance.now()-start;
const palette=new Set([0xeee4cc,0x173c46,0xb94c3f,0x177c80]);
function summarize(arr){
 let n=0,colors=new Set(),nonOpaque=0,edgeL1=0,sharpEdges=0;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let i=(y*W+x)*4,packed=(Math.round(arr[i])<<16)|(Math.round(arr[i+1])<<8)|Math.round(arr[i+2]);
  colors.add(packed);if(!palette.has(packed))n++;
  if(arr[i+3]!==255)nonOpaque++;
  if(x+1<W){
   let d=Math.abs(arr[i]-arr[i+4])+Math.abs(arr[i+1]-arr[i+5])+Math.abs(arr[i+2]-arr[i+6]);edgeL1+=d;if(d>=150)sharpEdges++;
  }
 }
 return {offPalette:n,unique:colors.size,nonOpaque,edgeL1,sharpEdges};
}
const countChanged=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;};
const out={W,H,N,metrics,decays,base:summarize(base),actual:summarize(actual),iterative:summarize(prev),concurrent:summarize(concurrent),changedSolo:countChanged(actual,base),changedConcurrent:countChanged(concurrent,base),changedConcurrentVsSequential:countChanged(concurrent,sequential),exactMs,iterativeMs,
   invalidRejected:e.ebru_flow_point(ptr,2,.7,.5,.75,.5,.1,.1,0,NaN,a,0)===0};
for(const [name,img] of [['base',base],['exact',actual],['iterative',prev],['concurrent',concurrent]]){
 const rgb=Buffer.alloc(W*H*3);for(let j=0;j<W*H;j++)for(let k=0;k<3;k++)rgb[j*3+k]=Math.round(img[j*4+k]);
 fs.writeFileSync('r3evidence/flow-'+name+'.ppm',Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),rgb]));
}
console.log(JSON.stringify(out,null,2));fs.writeFileSync('r3evidence/flow-qa.json',JSON.stringify(out,null,2));
if(metrics.maxRoundtrip>1e-4||metrics.outOfBounds||metrics.maxWallDisplacement>1e-6||metrics.p95DetError>.003||out.actual.offPalette||out.concurrent.offPalette||out.changedConcurrentVsSequential<10||out.iterative.offPalette<100||!out.invalidRejected)throw Error('flow acceptance failed');
