import fs from 'node:fs';
fs.mkdirSync('r3evidence',{recursive:true});
import {performance} from 'node:perf_hooks';
const {instance}=await WebAssembly.instantiate(fs.readFileSync('ebru-core-lab.wasm'),{});
const e=instance.exports;e.__wasm_call_ctors?.();
const a=1.5,w=49,h=33,dx=a/(w-1),dy=1/(h-1),n=w*h;
const op=new Float32Array([6,.65,.5,.30,1,.48,.09,1.5,6,.84,.52,.27,1,-.15,.45,1.5,6,.055,.09,.23,1,.62,-.53,1.5]);
const sp=e.blood_alloc(op.byteLength,16)>>>0;new Float32Array(e.memory.buffer,sp,op.length).set(op);
const size=n*6*4,p=e.blood_alloc(size,16)>>>0;
function snapshot(nu,steps,dt=.05){
 const t=performance.now();
 if(e.ebru_viscous_lab(sp,op.length,p,n*6,w,h,a,nu,dt,steps)!==1)throw Error('lab reject');
 const v=new Float32Array(e.memory.buffer,p,n*6).slice();
 let omega0=0,omega=0,res=0,energy=0,div=0,normal=0,max=0,diffErr=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let j=y*w+x,k=j*6;
  omega0+=v[k]**2;omega+=v[k+1]**2;res+=v[k+5]**2;energy+=v[k+3]**2+v[k+4]**2;max=Math.max(max,Math.hypot(v[k+3],v[k+4]));
  if(y===0||y===h-1)normal=Math.max(normal,Math.abs(v[k+4]));
  if(x===0||x===w-1)normal=Math.max(normal,Math.abs(v[k+3]));
  if(x>0&&x<w-1&&y>0&&y<h-1){
   const d=(v[k+6+3]-v[k-6+3])/(2*dx)+(v[k+w*6+4]-v[k-w*6+4])/(2*dy);
   div=Math.max(div,Math.abs(d));
   if(steps===1){
    const lap=(v[k+6+1]+v[k-6+1]-2*v[k+1])/(dx*dx)+(v[k+w*6+1]+v[k-w*6+1]-2*v[k+1])/(dy*dy);
    diffErr+=(v[k+1]-nu*dt*lap-v[k])**2;
   }
  }
 }
 return {nu,steps,dt,omegaL2Ratio:Math.sqrt(omega/omega0),velocityRms:Math.sqrt(energy/n),maxVelocity:max,poissonRelative:Math.sqrt(res/omega),diffusionRelative:steps===1?Math.sqrt(diffErr/omega0):null,maxDivergence:div,maxWallNormal:normal,ms:performance.now()-t,data:v};
}
const all=[snapshot(0,0),snapshot(.001,1),snapshot(.007,1),snapshot(.007,4),snapshot(.007,12),snapshot(.015,12)];
const result=all.map(({data,...q})=>q);
console.log(JSON.stringify(result,null,2));
fs.writeFileSync('r3evidence/flow-grid-lab-qa.json',JSON.stringify(result,null,2));
if(all.some(q=>q.poissonRelative>.001||q.maxWallNormal>1e-6||q.maxDivergence>1e-5||q.diffusionRelative>.001)||all[4].omegaL2Ratio>=all[3].omegaL2Ratio||all[5].omegaL2Ratio>=all[4].omegaL2Ratio)throw Error('lab metrics fail');
