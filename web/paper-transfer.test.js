import test from 'node:test';
import assert from 'node:assert/strict';
import {PaperTransferSession,simulatePaperTransfer,DRY_COUNT} from './paper-transfer.js';
import {MARKET,printPixels} from './shop.js';
const width=144,height=96;
const pixels=Uint8ClampedArray.from({length:width*height*4},(_,i)=>i%4===3?255:i%4===0?68:i%4===1?99:141);
const paper=MARKET.find(p=>p.id==='paper-basic'),premium=MARKET.find(p=>p.id==='paper-washi');
test('paper transfer controlled accessible stages produce the ideal print',()=>{
 const s=new PaperTransferSession();for(let i=0;i<10;i++)s.advanceSlowly();assert.equal(s.phase,'lift');for(let i=0;i<10;i++)s.advanceSlowly();assert.equal(s.phase,'dry');for(let i=0;i<DRY_COUNT;i++)s.advanceSlowly();assert(s.canFinish);assert(s.finish());assert.equal(s.phase,'complete');
 const r=simulatePaperTransfer({pixels,width,height,paper,stats:s.stats});assert.equal(r.quality,100);assert.deepEqual(r.defects,[]);assert.deepEqual(r.pixels,printPixels(pixels,paper,width));
});
test('rushing and tilted paper movement plus incomplete drying causes real, deterministic print defects',()=>{
 const s=new PaperTransferSession();s.sample(1,35,.8);s.sample(1,35,-.7);assert.equal(s.phase,'dry');
 for(let i=0;i<5;i++)s.advanceSlowly();assert(s.finish());const opts={pixels,width,height,paper,stats:s.stats,seed:42},r=simulatePaperTransfer(opts);assert(r.quality<65);assert.equal(r.defects.length,3);assert.notDeepEqual(r.pixels,printPixels(pixels,paper,width));assert.deepEqual(r.pixels,simulatePaperTransfer(opts).pixels);assert(r.pixels.every((v,i)=>i%4!==3||v===255));
 const sourceDiff=Array.from(r.pixels).filter((v,i)=>v!==pixels[i]).length;assert(sourceDiff>0);
});
test('drying gesture covers cells and respects required minimum coverage',()=>{
 const s=new PaperTransferSession();s.sample(1,220,0);s.sample(1,220,0);assert(!s.finish());s.dryAt(0,0,120);s.dryAt(.99,.99,250);assert(s.coverage>=4/DRY_COUNT);assert(s.finish());assert(s.stats.dryQuality<1);
});
test('purchased paper profiles remain materially visible and invalid sizes fail',()=>{
 const base=simulatePaperTransfer({pixels,width,height,paper,stats:{placementQuality:1,liftQuality:1,dryQuality:1}});
 const pro=simulatePaperTransfer({pixels,width,height,paper:premium,stats:{placementQuality:1,liftQuality:1,dryQuality:1}});assert.notDeepEqual(base.pixels,pro.pixels);
 assert.throws(()=>simulatePaperTransfer({pixels,width:42,height,paper}),/Geçersiz/);
});

import {paperSurfacePoint,paperTexture,paperFeedback} from './paper-visuals.js';
import {openPaperTransfer} from './paper-transfer-ui.js';
test('drying outside the paper never increases coverage and resets the interpolation trail',()=>{
 const s=new PaperTransferSession();s.sample(1,220,0);s.sample(1,220,0);
 assert.equal(s.dryAt(-.1,.3),false);assert.equal(s.dryAt(.4,1.1),false);assert.equal(s.coverage,0);
 s.dryAt(.05,.05,120);assert.equal(s.dryCovered.size,1);s.dryAt(1.05,.3,120);s.dryAt(.99,.99,120);assert.equal(s.dryCovered.size,2);
});
test('defect heatmap measures actual damage to ideal printed pixels, not material tint',()=>{
 const perfect=simulatePaperTransfer({pixels,width,height,paper:premium});assert.equal(perfect.proof.affectedPixels,0);assert.equal(perfect.proof.heat.some(Boolean),false);
 const flawed=simulatePaperTransfer({pixels,width,height,paper:premium,stats:{placementQuality:.1,liftQuality:.2,dryQuality:.3}});let n=0,peak=0,total=0;
 for(let i=0;i<pixels.length;i+=4){const d=Math.max(...[0,1,2].map(c=>Math.abs(perfect.pixels[i+c]-flawed.pixels[i+c])));if(d>=4)n++;peak=Math.max(peak,d);total+=d;}
 assert.equal(flawed.proof.affectedPixels,n);assert.equal(flawed.proof.peakDelta,peak);assert(Math.abs(flawed.proof.meanDelta-total/(width*height))<1e-9);assert(flawed.proof.heat.some(Boolean));assert.equal(paperFeedback(flawed.stats,flawed.defects).length,3);
});
test('wet material texture and grip curl show paper profile-dependent deformation',()=>{
 const flat=paperSurfacePoint(0,1,{lift:0}),curled=paperSurfacePoint(0,1,{lift:1,tilt:.4,wet:1});assert(curled.height>flat.height);assert.notEqual(curled.y,flat.y);
 const dry=paperTexture(pixels,width,height,paper),wet=paperTexture(pixels,width,height,paper,{wet:1});assert.notDeepEqual(wet,dry);assert.notDeepEqual(paperTexture(pixels,width,height,premium,{wet:1}),wet);
});
function mockDOM(){
 class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.listeners={};this.open=false;this.disabled=false;this.hidden=false;this.value='';this.className='';this.capture=null;}
  append(...els){for(const e of els){this.children.push(e);if(typeof e==='object')e.parentNode=this;}}
  appendChild(e){this.append(e);return e;}setAttribute(){}focus(){}
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
  fire(type,e={}){for(const fn of this.listeners[type]??[])fn({preventDefault(){},...e});}
  click(){if(!this.disabled)this.fire('click');}
  get lastElementChild(){return this.children.at(-1);}
  getBoundingClientRect(){return {left:0,top:0,width:780,height:392};}
  setPointerCapture(id){this.capture=id;}hasPointerCapture(id){return this.capture===id;}releasePointerCapture(id){if(this.capture===id){this.capture=null;this.fire('lostpointercapture',{pointerId:id});}}
  showModal(){this.open=true;}close(){this.open=false;this.fire('close');}remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(x=>x!==this);}
  querySelector(selector){return this.find(selector);}
  find(selector){if(selector.startsWith('.')&&this.className.split(' ').includes(selector.slice(1))||selector===this.tagName)return this;for(const c of this.children){const hit=c.find?.(selector);if(hit)return hit;}return null;}
  getContext(){const ctx={createImageData:(w,h)=>new globalThis.ImageData(new Uint8ClampedArray(w*h*4),w,h),getImageData:(x,y,w,h)=>new globalThis.ImageData(new Uint8ClampedArray(w*h*4),w,h),createLinearGradient:()=>({addColorStop(){}})};return new Proxy(ctx,{get:(t,k)=>k in t?t[k]:(()=>{})});}
 }
 const body=new Element('body');const original={document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame,ImageData:globalThis.ImageData};
 globalThis.document={createElement:t=>new Element(t),createTextNode:text=>({textContent:text}),body};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.ImageData=class{constructor(data,width,height){this.data=data;this.width=width;this.height=height;}};
 return {body,restore:()=>{for(const [k,v] of Object.entries(original)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}};
}
test('real paper modal handlers ignore unrelated pointer release, exclude out-of-paper drying and require proof acceptance',()=>{
 const env=mockDOM();try{
  let committed=0,cancelled=0;const s=openPaperTransfer({pixels,width,height,paper,autoAccept:false,onComplete:r=>{committed++;assert(r.proof);},onCancel:()=>cancelled++});const c=s.dialog.querySelector('canvas');
  c.fire('pointerdown',{button:0,pointerType:'mouse',pointerId:1,clientX:390,clientY:80});c.fire('pointerup',{pointerId:2});c.fire('pointermove',{pointerId:1,clientX:390,clientY:130});assert(s.session.progress>0);c.fire('pointerup',{pointerId:1});
  while(s.session.phase!=='dry')s.session.advanceSlowly();
  c.fire('pointerdown',{button:0,pointerType:'mouse',pointerId:3,clientX:10,clientY:10});assert.equal(s.session.coverage,0);c.fire('pointerup',{pointerId:3});
  c.fire('pointerdown',{button:0,pointerType:'mouse',pointerId:4,clientX:82,clientY:65});assert.equal(s.session.dryCovered.size,1);c.fire('pointermove',{pointerId:4,clientX:770,clientY:380});c.fire('pointermove',{pointerId:4,clientX:690,clientY:330});assert.equal(s.session.dryCovered.size,2);c.fire('pointerup',{pointerId:4});
  for(let i=0;i<15;i++)s.session.advanceSlowly(); // UI finish eligibility refreshed by handler
  c.fire('keydown',{key:'Enter'});const actions=s.dialog.querySelector('.paper-transfer-actions');const finish=actions.children.at(-1);finish.click();assert.equal(committed,0);assert.equal(s.session.phase,'dry');const accept=s.dialog.querySelector('.paper-proof-accept');assert(accept);accept.click();accept.click();s.cancel();assert.equal(committed,1);assert.equal(cancelled,0);assert.equal(env.body.children.length,0);
 }finally{env.restore();}
});
test('proof cancellation consumes no sheet and only calls cancel once',()=>{
 const env=mockDOM();try{let committed=0,cancelled=0;const s=openPaperTransfer({pixels,width,height,paper,autoAccept:false,onComplete:()=>committed++,onCancel:()=>cancelled++});while(s.session.phase!=='dry')s.session.advanceSlowly();for(let i=0;i<DRY_COUNT;i++)s.session.advanceSlowly();s.dialog.querySelector('canvas').fire('keydown',{key:'Enter'});s.dialog.querySelector('.paper-transfer-actions').children.at(-1).click();assert(s.dialog.querySelector('.paper-proof-accept'));s.cancel();s.cancel();assert.equal(committed,0);assert.equal(cancelled,1);}finally{env.restore();}
});

test('invalid paper initialization reports error and releases pending transfer exactly once',()=>{let cancelled=0,errors=0;assert.throws(()=>openPaperTransfer({pixels,width:2,height,paper,onCancel:()=>cancelled++,onError:()=>errors++}));assert.equal(cancelled,1);assert.equal(errors,1);});

import {frontContact,edgeMotion} from './paper-contact.js';
import {consumePaperFilm} from './paper-transfer.js';
test('selected edge drives gradual actual contact; lifting from a different edge records new release front',()=>{
 const s=new PaperTransferSession();assert(s.setEdge('left'));s.sample(.25,600,0);assert(s.contact.coverage>.15&&s.contact.coverage<.35);assert(!s.setEdge('right'));
 const partial=s.stats.contactProfile;assert(partial.coverage[0]>.9);assert(partial.coverage[partial.cols-1]<.01);
 while(s.phase==='place')s.advanceSlowly();assert.equal(s.contact.coverage,1);assert(s.setEdge('bottom'));s.sample(.25,600,0);
 assert(s.contact.releasedFraction>.15&&s.contact.releasedFraction<.35);const release=s.stats.contactProfile;assert(release.release.at(-1)>.9);assert(release.release[0]<.01);
 while(s.phase==='lift')s.advanceSlowly();assert.equal(s.contact.releasedFraction,1);assert(s.stats.contactProfile.dwellMs.some(ms=>ms>1000));assert(s.stats.contactProfile.dwellMs.every(ms=>ms>=0));
 assert(frontContact(.1,.5,.25,0,'left')>frontContact(.9,.5,.25,0,'left'));assert(edgeMotion(25,0,'left','place',100,100).delta>0);assert(edgeMotion(-25,0,'left','lift',100,100).delta>0);
});
test('successful paper pickup depletes actual artwork only once, preserves source and reserve pixels',()=>{
 const s=new PaperTransferSession();while(s.phase!=='dry')s.advanceSlowly();
 const actual=pixels.slice(),prepared=actual.slice();for(let y=0;y<height;y++)for(let x=0;x<width/4;x++){const i=(y*width+x)*4;prepared.fill(255,i,i+4);}
 const result=consumePaperFilm({pixels:actual,preparedPixels:prepared,width,height,paper,stats:s.stats});
 assert.equal(result.coveredPercent,75);assert(result.removedPercent>65&&result.removedPercent<75);assert.deepEqual(result.pixels.slice(0,4),actual.slice(0,4));assert.notDeepEqual(result.pixels.slice(width*4-4,width*4),actual.slice(width*4-4,width*4));assert.deepEqual(actual,pixels);
 const next=consumePaperFilm({pixels:result.pixels,width,height,paper,stats:s.stats});assert(next.removedPercent>90);const i=(width-1)*4;assert(next.pixels[i]>=result.pixels[i]);assert(next.pixels[i]>230);
});
test('fast placement leaves more pigment than controlled transfer and an existing background stays unchanged',()=>{
 const slow=new PaperTransferSession();while(slow.phase!=='dry')slow.advanceSlowly();
 const quick=new PaperTransferSession();quick.sample(1,20,.8);quick.sample(1,20,.8);
 const a=consumePaperFilm({pixels,width,height,paper,stats:slow.stats}),b=consumePaperFilm({pixels,width,height,paper,stats:quick.stats});assert(a.removedPercent>b.removedPercent);assert(a.removedPercent>90);
 const blank=new Uint8ClampedArray(width*height*4);for(let i=0;i<blank.length;i+=4){blank[i]=236;blank[i+1]=229;blank[i+2]=211;blank[i+3]=255;}
 const empty=consumePaperFilm({pixels:blank,width,height,paper,stats:slow.stats});assert.equal(empty.removedPercent,0);assert.deepEqual(empty.pixels,blank);
});
