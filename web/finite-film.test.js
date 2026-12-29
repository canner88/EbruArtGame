import test from 'node:test';
import assert from 'node:assert/strict';
import {boundedRadialInverse,trayRayBoundary} from './finite-film.js';
const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,a+' != '+b);
test('finite ray map keeps tray edge fixed and source inside at near wall',()=>{
 for(const edge of [3,20,100,500]){
  const r=Math.min(40,.98*edge),start=boundedRadialInverse(r,40,0,edge),last=boundedRadialInverse(edge,40,0,edge);
  assert.equal(start.source,0);near(last.source,edge);
  let previous=0;for(let i=1;i<=1000;i++){const p=boundedRadialInverse(r+(edge-r)*i/1000,40,0,edge);assert.ok(p.source>=previous&&p.source<=edge&&p.jacobian>=1);previous=p.source;}
 }
});
test('old area is conserved along each finite ray, independent of clipping',()=>{
 for(const edge of [5,20,100,300]){
  const r=Math.min(40,.98*edge),old=Math.min(10,.98*edge),n=20000;
  // Midpoint integration of J*d dr; the original annulus is old -> edge.
  const area=(edge*edge-old*old)/2;let sum=0;
  for(let i=0;i<n;i++){const d=r+(edge-r)*(i+.5)/n;sum+=boundedRadialInverse(d,40,10,edge).jacobian*d*(edge-r)/n}
  near(sum,area,Math.max(.00001,area*.0002));
 }
});
test('tray physical ray distance honors aspect, opposite wall and zero boundary',()=>{
 near(trayRayBoundary(.5,.5,1,0,1.5),.75);
 near(trayRayBoundary(.95,.5,1,0,1.5),.075);
 near(trayRayBoundary(.95,.5,-1,0,1.5),1.425);
 near(trayRayBoundary(.5,1,0,1,1.5),0);
});

import {finiteDiskArea} from './finite-film.js';
test('fresh footprint is smaller near a wall and preserves area dimensions',()=>{
 const center=finiteDiskArea(.12,.5,.5,1.5,3),near=finiteDiskArea(.12,.02,.5,1.5,3);
 assert.ok(Math.abs(center/(Math.PI*.12**2)-1)<.005);assert.ok(near<center&&near>center*.5);
});

test('old pigment retains area inside the displacement front until wall compression',()=>{
 for(const d of [20,45,100,135]){
  const p=boundedRadialInverse(d,19,9.5,240);
  near(p.source**2,d*d-19**2+9.5**2);
  near(p.jacobian,1);
 }
 near(boundedRadialInverse(250,19,9.5,400).source,250);
});
