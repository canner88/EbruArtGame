import test from 'node:test';
import assert from 'node:assert/strict';
import {edgeCoverage,CENTERED_EDGE_GLSL,uniformBathPixels} from './film-edge.js';
test('pixel coverage is centered on the interface and symmetric',()=>{
 assert.equal(edgeCoverage(10,10,1),.5);assert.equal(edgeCoverage(9,10,1),1);assert.equal(edgeCoverage(11,10,1),0);
 for(let i=0;i<=10;i++){const q=i/10;assert.ok(Math.abs(edgeCoverage(10-q,10,1)+edgeCoverage(10+q,10,1)-1)<1e-12)}
 assert.match(CENTERED_EDGE_GLSL,/smoothstep\(-h,h,radius-distance\)/);
});
test('geometric cutoff is not globally enlarged or colour-normalized',()=>{
 const r=70,h=.35,sum=(d)=>edgeCoverage(d,r,h);
 assert.equal(sum(r+h+.01),0);assert.equal(sum(r-h-.01),1);
 assert.throws(()=>edgeCoverage(-1,r,h));assert.throws(()=>edgeCoverage(r,r,0));
});
test('only actual uniform opaque pixels qualify as bare film',()=>{
 const uniform=new Uint8Array([12,20,33,255,12,20,33,255]);
 assert.equal(uniformBathPixels(uniform),true);
 uniform[6]=34;assert.equal(uniformBathPixels(uniform),false);
 assert.equal(uniformBathPixels(new Uint8Array([12,20,33,0])),false);
});