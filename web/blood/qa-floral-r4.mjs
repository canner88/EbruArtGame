import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {openCore,STRIDE,LIMIT} from './engine.mjs';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
const old=await openCore(readFileSync(process.env.EBRU_R3_WASM||'../Ebru-Blood-R3/ebru-core.wasm'));
const fresh=await openCore(readFileSync('ebru-core.wasm'));
const output=process.argv[2]||'pattern-r4-evidence/final';
mkdirSync(output,{recursive:true});
const result=[],legacy=[];
const seeds=[1428,8031], names=['Lale','Karanfil','Sumbul'];
const ground=0xeee4cc;
const rgb=(p,i)=>(p[i]<<16)|(p[i+1]<<8)|p[i+2];
function metrics(actions,pixels,width,height){
 const colors=new Set([ground]),counts=new Map();
 for(let i=0;i<actions.length;i+=8)if(actions[i]===0)colors.add(actions[i+4]);
 let opaque=0,unexpected=0;
 for(let i=0;i<pixels.length;i+=4){const c=rgb(pixels,i);counts.set(c,(counts.get(c)||0)+1);if(pixels[i+3]===255)opaque++;if(!colors.has(c))unexpected++;}
 return {opaque,unexpected,pigmentCoverage:1-(counts.get(ground)||0)/(width*height),colors:counts.size,colorShares:Object.fromEntries([...counts].map(([c,n])=>[c.toString(16).padStart(6,'0'),n/(width*height)]))};
}
function ppm(file,pixels,w,h){const rgb=Buffer.alloc(w*h*3);for(let i=0,j=0;i<pixels.length;i+=4,j+=3){rgb[j]=pixels[i];rgb[j+1]=pixels[i+1];rgb[j+2]=pixels[i+2];}writeFileSync(file,Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),rgb]));}
for(const seed of seeds)for(let theme=0;theme<3;theme++)for(let style=0;style<8;style++){
 const a=old.plan(style,theme,seed,1.5),b=fresh.plan(style,theme,seed,1.5);
 assert.deepEqual(a,b);const aa=old.render(a,120,80),bb=fresh.render(b,120,80);assert.deepEqual(aa,bb);
 legacy.push({seed,theme,style,ops:a.length/8,byteEqual:true});
}
for(const seed of seeds)for(let theme=0;theme<3;theme++)for(let style=8;style<11;style++){
 for(const [width,height] of theme===0?[[480,320],[120,240],[240,120]]:[[240,160]]){
 const aspect=width/height,a=fresh.plan(style,theme,seed,aspect);
 assert.deepEqual(a,fresh.plan(style,theme,seed,aspect));assert.notDeepEqual(a,fresh.plan(style,theme,seed+1,aspect));assert(a.length/8<LIMIT);
 const kinds={},palette=new Set(); for(let i=0;i<a.length;i+=8){kinds[a[i]]=(kinds[a[i]]||0)+1;if(a[i]===0){palette.add(a[i+4]);assert(a[i+1]>0&&a[i+1]<aspect&&a[i+2]>0&&a[i+2]<1);}if(a[i]===4)assert(a[i+1]>0&&a[i+1]<aspect&&a[i+2]>0&&a[i+2]<1);}
 assert(kinds[4]>50 && kinds[0]>20 && kinds[7]===1 && kinds[8]===1);
 const start=performance.now(),raw=fresh.render(a,width,height),ms=Math.round(performance.now()-start),m=metrics(a,raw,width,height);
 assert.equal(m.opaque,width*height);assert.equal(m.unexpected,0);
 assert(m.pigmentCoverage>.65);assert(m.colors>=7);
 const mask=fresh.coverageRows(a,width,height,0,height);assert(mask.every(x=>x===0||x===255));assert(mask.some(x=>x===255));assert(mask.some(x=>x===0));
 let edgeChanged=0,interiorChanged=0;
 if(theme===0 && width===480){
   const aa=fresh.render(a,width,height,ground,true);
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4,c=rgb(raw,i);
    if(rgb(aa,i)===c)continue;edgeChanged++;
    if(!((x>0&&rgb(raw,i-4)!==c)||(x+1<width&&rgb(raw,i+4)!==c)||(y>0&&rgb(raw,i-width*4)!==c)||(y+1<height&&rgb(raw,i+width*4)!==c)))interiorChanged++;
   }
   assert.equal(interiorChanged,0);assert(edgeChanged>100);
   ppm(output+'/'+names[style-8]+'-'+seed+'.ppm',aa,width,height);
 }
 const row={seed,theme,style,name:names[style-8],width,height,ops:a.length/8,kinds,rawRenderMs:ms,...m,edgeChanged,interiorChanged};
 result.push(row);console.log(names[style-8],seed,theme,width,height,row.ops,m.pigmentCoverage.toFixed(3),ms);
 }
}
writeFileSync(output+'/qa-floral-r4.json',JSON.stringify({scope:'Real Blood WASM. Old recipes and raw pixels byte-equal. 3 new styles using actual drop and localized needle/rake operations; no sprites, no exact botanical/chemical claim.',legacy,result},null,2));
