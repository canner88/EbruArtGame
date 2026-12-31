import fs from 'node:fs';
import assert from 'node:assert/strict';
import {openCore} from './engine.mjs';
const bytes=fs.readFileSync(process.argv[2]||'ebru-core.wasm');
const {instance:{exports:e}}=await WebAssembly.instantiate(bytes,{});e.__wasm_call_ctors?.();
const core=await openCore(bytes);
const MX=97,MY=49,N=MX*MY*2;
function grid(event,aspect=1.5,dir=0,nonlinear=1){
  const p=e.blood_alloc(32,16),q=e.blood_alloc(N*4,16);
  try{
    new Float32Array(e.memory.buffer,p,8).set(event);
    new Float32Array(e.memory.buffer,q,N).fill(123);
    const start=performance.now();
    const ok=e.ebru_r5_grid(p,8,q,N,aspect,dir,nonlinear);
    const ms=performance.now()-start, data=new Float32Array(e.memory.buffer,q,N).slice();
    if(ok!==1)assert.ok(data.every(x=>x===123),'invalid export modified caller buffer');
    return {ok,ms,data};
  }finally{e.blood_free(p,32);e.blood_free(q,N*4)}
}
function sample(g,x,y,a){
  const fx=Math.max(0,Math.min(1,x/a))*(MX-1),fy=Math.max(0,Math.min(1,y))*(MY-1),ix=Math.min(MX-2,Math.floor(fx)),iy=Math.min(MY-2,Math.floor(fy));
  const tx=fx-ix,ty=fy-iy,i=2*(iy*MX+ix),d=2*MX;
  return [x+(g[i]*(1-tx)+g[i+2]*tx)*(1-ty)+(g[i+d]*(1-tx)+g[i+d+2]*tx)*ty,y+(g[i+1]*(1-tx)+g[i+3]*tx)*(1-ty)+(g[i+d+1]*(1-tx)+g[i+d+3]*tx)*ty];
}
const event=[13,.75,.5,.28,.5,.45,.1,.25];
const inv=grid(event),fwd=grid(event,1.5,1),lin=grid(event,1.5,0,0),low=grid([...event.slice(0,4),0,...event.slice(5)]),high=grid([...event.slice(0,4),1,...event.slice(5)]);
for(const v of [inv,fwd,lin,low,high])assert.equal(v.ok,1);
const stats={};
function sumsq(g){return g.reduce((sum,x)=>sum+x*x,0)}
stats.msSingle=inv.ms;stats.nonlinearVsLinearRelative=Math.sqrt(sumsq(inv.data.map((x,i)=>x-lin.data[i]))/sumsq(lin.data));
stats.lowKitreDisplacementRMS=Math.sqrt(sumsq(low.data)/(N/2));stats.highKitreDisplacementRMS=Math.sqrt(sumsq(high.data)/(N/2));assert.ok(stats.lowKitreDisplacementRMS>stats.highKitreDisplacementRMS*1.09);
let max=0,wall=0;const dets=[],rt=[];
for(let y=0;y<MY;y++)for(let x=0;x<MX;x++){
  const p=[x*1.5/(MX-1),y/(MY-1)],q=sample(fwd.data,...p,1.5),b=sample(inv.data,...q,1.5);
  assert.ok(q[0]>=-1e-6&&q[0]<=1.500001&&q[1]>=-1e-6&&q[1]<=1.000001);
  rt.push(Math.hypot(b[0]-p[0],b[1]-p[1]));
  if(x===0||x===MX-1)wall=Math.max(wall,Math.abs(q[0]-p[0]));
  if(y===0||y===MY-1)wall=Math.max(wall,Math.abs(q[1]-p[1]));
  if(x>0&&x<MX-1&&y>0&&y<MY-1){
    const eps=.0001,xp=sample(fwd.data,p[0]+eps,p[1],1.5),xm=sample(fwd.data,p[0]-eps,p[1],1.5),yp=sample(fwd.data,p[0],p[1]+eps,1.5),ym=sample(fwd.data,p[0],p[1]-eps,1.5);
    const det=((xp[0]-xm[0])*(yp[1]-ym[1])-(xp[1]-xm[1])*(yp[0]-ym[0]))/(4*eps*eps);
    assert.ok(det>0);dets.push(Math.abs(det-1));
  }
}
const pct=(a,p)=>a.sort((x,y)=>x-y)[Math.floor((a.length-1)*p)];
stats.wallNormalMax=wall;stats.roundtripP95=pct(rt,.95);stats.roundtripMax=pct(rt,1);stats.detErrorP95=pct(dets,.95);stats.detErrorMax=pct(dets,1);
assert.ok(stats.wallNormalMax<1e-6);assert.ok(stats.roundtripMax<.006);assert.ok(stats.detErrorP95<.04);assert.ok(stats.nonlinearVsLinearRelative>.01);
const zero=grid([...event.slice(0,-1),0]);assert.equal(zero.ok,1);assert.ok(zero.data.every(x=>x===0));
const invalids=[[0,12],[1,-.01],[2,1.01],[3,.1],[4,1.01],[5,.551],[7,.251],[7,NaN]];
for(const [i,v] of invalids){const bad=[...event];bad[i]=v;assert.equal(grid(bad).ok,0);}
const matrix=[];
for(const a of [.5,1,1.5,2])for(const x of [.01,a*.5,a-.01])for(const kitre of [0,1]){
  const ev=[13,x,x===a*.5?.5:.025,.12,kitre,.55,-.55,.25],g=grid(ev,a);
  matrix.push({aspect:a,x,kitre,ok:g.ok,ms:g.ms});
  assert.equal(g.ok,1,'legal corner extreme failed '+JSON.stringify(ev));
  assert.ok(g.data.every(Number.isFinite));
}
stats.extremeMatrix=matrix;
// Each bilinear cell determinant is affine in local x/y: test all 4 corners.
let stressAccepted=0,stressRejected=0,stressMin=1,stressMax=1;
for(const a of [.5,1.5,2])for(const r of [.12,.28,.5])for(const x of [.01,a*.5])for(const kitre of [0,1])for(const dir of [0,1]){
 const ev=[13,x,.5,r,kitre,.55,.55,.25],g=grid(ev,a,dir);
 if(g.ok===2){stressRejected++;continue}
 assert.equal(g.ok,1);stressAccepted++;
 const dx=a/(MX-1),dy=1/(MY-1),m=g.data;
 for(let y=0;y<MY-1;y++)for(let x=0;x<MX-1;x++)for(let yy=0;yy<2;yy++)for(let xx=0;xx<2;xx++){
   const i=(y*MX+x)*2,h=i+yy*2*MX,v=i+xx*2;
   const ux=1+(m[h+2]-m[h])/dx,uy=(m[v+2*MX]-m[v])/dy,vx=(m[h+3]-m[h+1])/dx,vy=1+(m[v+1+2*MX]-m[v+1])/dy;
   const det=ux*vy-vx*uy;assert.ok(det>=.54999&&det<=1.45001);
   stressMin=Math.min(stressMin,det);stressMax=Math.max(stressMax,det);
 }
}
stats.stress={accepted:stressAccepted,rejected:stressRejected,detMin:stressMin,detMax:stressMax};
assert.ok(stressAccepted>=70);
const actions=new Float32Array([0,.45,.5,.18,0x123456,0,0,0,0,.76,.52,.13,0xabc123,0,0,0,0,.9,.8,.15,0xeee4cc,0,0,0]);
const withFlow=new Float32Array([...actions,...event]),two=new Float32Array([...withFlow,...[13,.84,.6,.23,.25,-.2,.36,.2]]);
const width=300,height=200,ground=0xeee4cc;
const priorEligible=new Set([0x123456,0xabc123,0xeee4cc]);
const before=core.render(actions,width,height,ground),after=core.render(withFlow,width,height,ground),withTwo=core.render(two,width,height,ground);
const covPre=core.coverageRows(actions,width,height,0,height),covPost=core.coverageRows(withFlow,width,height,0,height);
let changed=0;
const counts=(rgb,mask)=>{const m={};for(let j=0;j<rgb.length;j+=4){const c=rgb[j]*65536+rgb[j+1]*256+rgb[j+2];assert.ok(priorEligible.has(c));assert.equal(rgb[j+3],255);if(mask[j/4])m[c]=(m[c]||0)+1;}return m};
for(let i=0;i<before.length;i+=4)if(before[i]!==after[i]||before[i+1]!==after[i+1]||before[i+2]!==after[i+2])changed++;
stats.changedPixels=changed;assert.ok(changed>100);
stats.countsBefore=counts(before,covPre);stats.countsAfter=counts(after,covPost);
for(const k in stats.countsBefore)assert.ok(Math.abs(stats.countsBefore[k]-stats.countsAfter[k])/stats.countsBefore[k]<.025, 'pigment area drift >2.5%');
assert.notDeepEqual(after,withTwo);
assert.deepEqual(core.render(new Float32Array([...actions,...[...event.slice(0,-1),0]]),width,height,ground),before);
for(const mode of ['raw','AA','print','coverage']){
  let fn=(start,rows)=>mode==='print'?core.printRows(two,width,height,start,rows):mode==='coverage'?core.coverageRows(two,width,height,start,rows):core.renderRows(two,width,height,start,rows,ground,mode==='AA');
  const whole=fn(0,height),parts=[fn(0,37),fn(37,72),fn(109,91)];
  const merged=Buffer.concat(parts.map(p=>Buffer.from(p)));
  assert.deepEqual(Buffer.from(whole),merged,mode+' full vs tiles');
}
const cap=new Float32Array([...actions,...Array.from({length:13},()=>event).flat()]);
assert.throws(()=>core.render(cap,30,20));
const maxErr=new Float32Array([...actions,...[13,.75,.5,.07,.5,.45,.1,.25]]);
assert.throws(()=>core.render(maxErr,30,20));
stats.capAndInvalidReject=true;stats.partitions=['raw','AA','print','coverage'];
console.log(JSON.stringify(stats,null,2));
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(stats,null,2)+'\n');
