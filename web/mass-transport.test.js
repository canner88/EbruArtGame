import test from 'node:test';import assert from 'node:assert/strict';import {massTransportSubsteps,conservativeMassStep} from './mass-transport.js';
test('conservative mass stays positive, moves and never crosses a closed wall',()=>{
 const w=9,h=6,p=new Float64Array(w*h),flow=new Float64Array(w*h*2);p[2*w+1]=3;p[2*w+2]=1;
 for(let i=0;i<w*h;i++){flow[2*i]=24;flow[2*i+1]=8;}
 let m=p;for(let i=0;i<12;i++)m=conservativeMassStep(m,flow,w,h,.025);
 assert(m.every(x=>x>=0));assert(Math.abs(m.reduce((a,b)=>a+b,0)-4)<1e-8);
 assert.notDeepEqual(m,p);const mean=(a)=>a.reduce((s,v,i)=>s+v*(i%w),0)/4;assert(mean(m)>mean(p));
});
test('donor limiter conserves at impossible/outward four-face flow and large dt',()=>{
 const w=5,h=5,p=new Float64Array(w*h),f=new Float64Array(w*h*2);p[12]=9;
 f[24]=-220;f[25]=-220;f[26]=220;f[35]=220;
 const m=conservativeMassStep(p,f,w,h,.2);assert(m.every(v=>v>=-1e-12));assert(Math.abs(m.reduce((a,b)=>a+b,0)-9)<1e-8);
 assert(m[12]>=.8);
});
test('substep count increases with speed and mobility',()=>{assert(massTransportSubsteps(1/30,2)>massTransportSubsteps(1/30,.5));assert.equal(massTransportSubsteps(0,1),1);});