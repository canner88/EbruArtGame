import assert from 'node:assert/strict';
import {printPaper,PAPER_TYPES} from './paper.mjs';
const colors=new Uint8ClampedArray([180,40,25,255,238,228,204,255,238,228,204,255,20,90,80,255]);
const clone=colors.slice(),mask=new Uint8Array([255,255,0,255]),maskCopy=mask.slice();
let results=[];
for(let i=0;i<PAPER_TYPES.length;i++){
 const a=printPaper(colors,mask,4,1,i,23),b=printPaper(colors,mask,4,1,i,23);
 assert.deepEqual(a,b);assert.deepEqual(colors,clone);assert.deepEqual(mask,maskCopy);
 assert.ok(a[3]===255&&a[7]===255&&a[11]===255&&a[15]===255);
 assert.notDeepEqual(a.slice(4,7),a.slice(8,11)); // same RGB, different actual film mask
 const mirrored=printPaper(colors,mask,4,1,i,23,true);
 assert.ok(mirrored[0]<100 && mirrored[12]>100);
 assert.throws(()=>printPaper(colors,mask,4,2,i));
 results.push(Buffer.from(a).toString('hex'));
}
assert.equal(new Set(results).size,5);
console.log('PASS: five distinct papers; deterministic; exact input preserved; same-color mask distinction; mirrored pigment; bounds.');
import fs from 'node:fs';
import {openCore} from './engine.mjs';
const core=await openCore(fs.readFileSync('ebru-core.wasm'));
const ops=new Float32Array([0,.75,.5,.27,1193046,0,0,0]),w=300,h=200;
const full=core.printRows(ops,w,h,0,h),tiles=new Uint8ClampedArray(full.length);tiles.set(core.printRows(ops,w,h,0,80));tiles.set(core.printRows(ops,w,h,80,120),w*80*4);
assert.deepEqual(full,tiles);
let edges=0;
for(let i=0;i<full.length;i+=4){if(full[i+3]!==0){assert.equal(full[i],18);assert.equal(full[i+1],52);assert.equal(full[i+2],86)}if(full[i+3]>0&&full[i+3]<255)edges++}
assert.ok(edges>100);assert.equal(full[3],0);assert.equal(full[(100*w+150)*4+3],255);
console.log('PASS actual WASM: '+edges+' subpixel material edges, no bath color, exact tiles.');
