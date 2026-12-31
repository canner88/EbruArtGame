import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {openCore,STRIDE} from './engine.mjs';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
const oldPath=process.env.EBRU_R2_WASM;const old=oldPath?await openCore(readFileSync(oldPath)):null,fresh=await openCore(readFileSync('ebru-core.wasm'));
const output=process.argv[2]||'r3evidence/patterns';mkdirSync(output,{recursive:true});
const width=480,height=320,globalPalette=new Set([0x153f50,0x2b8884,0xb94738,0xcda05a,0x46644b,0xf2e3bf,0xeee4cc]),result=[];
function metrics(pixels){
 const bins=new Map();let unexpectedColors=0,opaque=0,edges=0,edgeSamples=0,primaryAreas=[];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,c=(pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2];bins.set(c,(bins.get(c)||0)+1);
  if(!globalPalette.has(c))unexpectedColors++;if(pixels[i+3]===255)opaque++;
  if(x+1<width){edgeSamples++;if(pixels[i]!==pixels[i+4]||pixels[i+1]!==pixels[i+5]||pixels[i+2]!==pixels[i+6])edges++;}
  if(y+1<height){edgeSamples++;const j=i+width*4;if(pixels[i]!==pixels[j]||pixels[i+1]!==pixels[j+1]||pixels[i+2]!==pixels[j+2])edges++;}
 }
 return {opaque,unexpectedColors,pigmentCoverage:1-(bins.get(0xeee4cc)||0)/(width*height),paletteColors:bins.size,edgeDensity:edges/Math.max(1,edgeSamples),
 colorShares:Object.fromEntries([...bins].map(([c,n])=>[c.toString(16).padStart(6,'0'),n/(width*height)]))};
}
function image(file,pixels){const rgb=Buffer.alloc(width*height*3);for(let i=0,j=0;i<pixels.length;i+=4,j+=3){rgb[j]=pixels[i];rgb[j+1]=pixels[i+1];rgb[j+2]=pixels[i+2];}writeFileSync(file,Buffer.concat([Buffer.from('P6\n'+width+' '+height+'\n255\n'),rgb]));}
for(const seed of [1428,8031])for(const [version,core,max] of (old?[['R2',old,5],['R3',fresh,8]]:[['R3',fresh,8]])){
 for(let style=0;style<max;style++){
  const a=core.plan(style,0,seed,1.5);assert.deepEqual(a,core.plan(style,0,seed,1.5));assert.notDeepEqual(a,core.plan(style,0,seed+1,1.5));
  const start=performance.now(),raw=core.render(a,width,height),ms=Math.round(performance.now()-start),m=metrics(raw);
  assert.equal(m.opaque,width*height);assert.equal(m.unexpectedColors,0);assert(m.pigmentCoverage>=.82,[version,seed,style,m.pigmentCoverage]);
  if(version==='R3')assert(a.length/STRIDE<320);
  const aa=core.render(a,width,height,0xeee4cc,true);
  let changed=0,nonedge=0;
  const equal=(p,q)=>raw[p]===raw[q]&&raw[p+1]===raw[q+1]&&raw[p+2]===raw[q+2];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=(y*width+x)*4,diff=aa[i]!==raw[i]||aa[i+1]!==raw[i+1]||aa[i+2]!==raw[i+2];if(!diff)continue;changed++;
   if(!((x>0&&!equal(i,i-4))||(x+1<width&&!equal(i,i+4))||(y>0&&!equal(i,i-width*4))||(y+1<height&&!equal(i,i+width*4))))nonedge++;
  }
  assert(nonedge===0);assert(changed>50);
  image(output+'/'+version+'-'+seed+'-style-'+style+'.ppm',aa);
  const row={version,seed,style,ops:a.length/STRIDE,rawRenderMs:ms,...m,antialiasChanged:changed,antialiasInteriorChanged:nonedge};
  result.push(row);console.log(version,seed,style,'ops',row.ops,'coverage',row.pigmentCoverage.toFixed(4),'edge',row.edgeDensity.toFixed(4),'ms',ms);
 }
}
writeFileSync(output+'/qa-pattern-r3.json',JSON.stringify({scope:'Actual Blood WASM renders (palette exact raw; edge-only display antialias). No 3D optics or artist approval.',width,height,result},null,2));
