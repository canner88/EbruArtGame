import assert from 'node:assert/strict';
import {PAPER_TRANSFER,paperTransferField,printTransferredPaper,printPaper} from './paper.mjs';
const w=1000,h=1000,n=w*h,raw=new Uint8ClampedArray(n*4),mask=new Uint8Array(n);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=i*4;raw[k]=x<500?210:20;raw[k+1]=40;raw[k+2]=100;raw[k+3]=255;if(x>=499&&x<=501&&y>=499&&y<=501)mask[i]=255;}
const oldRaw=raw.slice(),oldMask=mask.slice(),result=[];
for(let type=0;type<PAPER_TRANSFER.length;type++){
 const field=paperTransferField(raw,mask,w,h,type);
 let mass=0,red=0,outside=0,range=0;for(let i=0;i<n;i++){const m=field[i*4];assert.ok(m>=-1e-10&&m<=1+1e-6);mass+=m;red+=field[i*4+1];if(!mask[i])outside+=m;if(m>1e-6)range++}
 assert.ok(Math.abs(mass-9)<1e-5);assert.ok(Math.abs(red-750)<1e-3);assert.ok(outside>0&&outside<9);
 const print=printTransferredPaper(raw,mask,w,h,type,23),mirrored=printTransferredPaper(raw,mask,w,h,type,23,true);
 assert.notDeepEqual(print,printPaper(raw,mask,w,h,type,23));assert.notDeepEqual(print,mirrored);assert.equal(print[3],255);
 result.push({type,mass,red,outside,range,pixel:Array.from(print.slice((499*w+499)*4,(499*w+499)*4+4))});
}
assert.deepEqual(raw,oldRaw);assert.deepEqual(mask,oldMask);
assert.ok(result[2].outside>result[0].outside*3);assert.ok(new Set(result.map(x=>x.outside)).size===5);
const edgeRaw=new Uint8Array([255,20,2,255,9,9,9,255]),edgeMask=new Uint8Array([255,0]);
const edge=paperTransferField(edgeRaw,edgeMask,2,1,4);assert.ok(Math.abs(edge[0]+edge[4]-1)<1e-6);assert.ok(Math.abs(edge[1]+edge[5]-255)<1e-4);
assert.throws(()=>paperTransferField(raw,mask,4,4,0));
console.log(JSON.stringify({note:'Approximate conservative transport; relative illustrative parameters, not physical measurement',result},null,2));
