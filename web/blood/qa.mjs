import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';
import { openCore, STRIDE } from './engine.mjs';
const core=await openCore(readFileSync(new URL('ebru-core.wasm',import.meta.url)));
mkdirSync('evidence',{recursive:true});
const width=720,height=480;
const result=[];
for(let style=0;style<4;style++){
 const a=core.plan(style,0,1428,1.5), b=core.plan(style,0,1428,1.5);
 assert.deepEqual(a,b);
 assert.notDeepEqual(a,core.plan(style,0,1429,1.5));
 const start=performance.now(), pixels=core.render(a,width,height);
 const milliseconds=Math.round(performance.now()-start);
 const colors=new Map();let opaque=0,ground=0;
 const rgb=Buffer.alloc(width*height*3);
 for(let i=0,j=0;i<pixels.length;i+=4,j+=3){
   const color=(pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2];
   colors.set(color,(colors.get(color)||0)+1);
   if(pixels[i+3]===255)opaque++;
   if(color===0xeee4cc)ground++;
   rgb[j]=pixels[i];rgb[j+1]=pixels[i+1];rgb[j+2]=pixels[i+2];
 }
 assert.equal(opaque,width*height);
 assert.ok(colors.size>=5 && colors.size<=7,'no invented halo colors');
 assert.ok(ground/(width*height)<0.22,'tray coverage');
 writeFileSync('evidence/style-'+style+'.ppm',Buffer.concat([Buffer.from('P6\n'+width+' '+height+'\n255\n'),rgb]));
 result.push({style,actions:a.length/STRIDE,milliseconds,colors:colors.size,pigmentCoverage:1-ground/(width*height),opaque});
}
const blank=core.render(new Float32Array(0),16,16);assert.equal(blank[0],238);
const tiny=core.render(new Float32Array([0,.5,.5,.2,0x123456,0,0,0]),100,100);
assert.equal(tiny[(50*100+50)*4],0x12);
assert.equal(tiny[0],238);
writeFileSync('evidence/qa.json',JSON.stringify({engine:'Blood 0.0.28 WASM',width,height,tests:'determinism, distinct seed, palette-only pixels, coverage, opacity, blank and manual droplet',result},null,2));
console.log(result);
