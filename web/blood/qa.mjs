import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';
import { openCore, STRIDE } from './engine.mjs';
const core=await openCore(readFileSync(new URL('ebru-core.wasm',import.meta.url)));
mkdirSync('evidence',{recursive:true});
const width=720,height=480;
const result=[];
for(let style=0;style<5;style++){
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
let maxCurveError=0;
for(let i=0;i<=100;i++){
 const t=i/100,z=(t-.8)/.2;
 const g=t<=.8?(Math.pow(t+.02,.75)-.05318295897)/.96177985006:(2*z**3-3*z*z+1)*.84065554665+(z**3-2*z*z+z)*.16389364795-2*z**3+3*z*z;
 const expected=.14+.86*Math.max(0,Math.min(1,g));
 maxCurveError=Math.max(maxCurveError,Math.abs(core.dropRadius(1,t)-expected));
}
assert.ok(maxCurveError<.00001);
const spray=core.spray(.01,.99,.08,0x123456,123,1.5);
assert.equal(spray.length,80);assert.deepEqual(spray,core.spray(.01,.99,.08,0x123456,123,1.5));
assert.ok(core.sprayRadius(.2,.25)>core.dropRadius(.2,.25));
assert.ok(core.materialRadius(.1,.8,.5,.5)<.1);
assert.ok(core.materialRadius(.1,.5,.8,.5)>.1);
// Supersampled display stays independent of palette-exact physics.
const a=core.plan(2,0,1428,1.5),aw=240,ah=160;
const raw=core.render(a,aw,ah),aa=core.render(a,aw,ah,0xeee4cc,true);
let changed=0,interiorChanged=0;
const equal=(p,q)=>raw[p]===raw[q]&&raw[p+1]===raw[q+1]&&raw[p+2]===raw[q+2];
for(let y=0;y<ah;y++)for(let x=0;x<aw;x++){
 const p=(y*aw+x)*4;
 const edge=(x>0&&!equal(p,p-4))||(x+1<aw&&!equal(p,p+4))||(y>0&&!equal(p,p-aw*4))||(y+1<ah&&!equal(p,p+aw*4));
 const diff=aa[p]!==raw[p]||aa[p+1]!==raw[p+1]||aa[p+2]!==raw[p+2];
 if(diff){changed++;if(!edge)interiorChanged++}
}
assert.ok(changed>50&&interiorChanged===0);
writeFileSync('evidence/qa.json' ,JSON.stringify({engine:'Blood 0.0.28 WASM',width,height,maxCurveError,antialias:{changed,interiorChanged},tests:'determinism, distinct seed, palette-only pixels, coverage, opacity, blank and manual droplet',result},null,2));
console.log(result);
