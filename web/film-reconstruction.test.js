import test from 'node:test';
import assert from 'node:assert/strict';
import {limitedCubicRGB} from './film-reconstruction.js';
const field=fn=>Array.from({length:16},(_,i)=>fn(i%4,Math.floor(i/4)));
test('flat film and exact texel center are preserved',()=>{
 const flat=field(()=>[.2,.4,.6]);assert.deepEqual(limitedCubicRGB(flat,.37,.86),flat[0]);
 const grid=field((x,y)=>[x/3,y/3,(x+y)/6]);assert.deepEqual(limitedCubicRGB(grid,0,0),grid[5]);
});
test('all channels stay within local bounds across contrasting pigment fronts',()=>{
 const grid=field((x,y)=>x===0||x===3?[1,0,1]:y%2?[0,1,0]:[.2,.3,.4]);
 const core=[grid[5],grid[6],grid[9],grid[10]];
 for(let y=0;y<=20;y++)for(let x=0;x<=20;x++){
  const v=limitedCubicRGB(grid,x/20,y/20);
  for(let c=0;c<3;c++)assert.ok(v[c]>=Math.min(...core.map(q=>q[c]))-1e-12&&v[c]<=Math.max(...core.map(q=>q[c]))+1e-12);
 }
});
test('horizontal front receives sharper reconstruction without overshoot',()=>{
 const grid=field(x=>x<2?[1,0,0]:[0,0,1]);
 const linear=limitedCubicRGB(grid,.2,.5,0),sharp=limitedCubicRGB(grid,.2,.5,1);
 assert.ok(sharp[0]>linear[0]&&sharp[2]<linear[2]);assert.ok(Math.abs(sharp[0]+sharp[2]-1)<1e-12);
});
test('zero strength is the exact reference bilinear reconstruction',()=>{
 const grid=field((x,y)=>[x/3,y/3,(x+y)/6]);const v=limitedCubicRGB(grid,.25,.75,0);
 assert.ok(Math.abs(v[0]-1.25/3)<1e-12&&Math.abs(v[1]-1.75/3)<1e-12);
});
test('malformed samples and sharpness are rejected',()=>{
 assert.throws(()=>limitedCubicRGB([],0,0));assert.throws(()=>limitedCubicRGB(field(()=>[.1,.2,.3]),0,0,2));
});