import test from 'node:test';
import assert from 'node:assert/strict';
import {applyRegionalPrint,createRegionalPrintState,normalizePrintShape,normalizeRegionalPrint,regionalPrintInfo,maskIntervals} from './regional-print.js';
import {mountRegionalPrint} from './regional-print-ui.js';
const w=180,h=120;
const pixels=Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?255:i%4===0?71:i%4===1?125:160);
const at=(p,x,y)=>Array.from(p.subarray((y*w+x)*4,(y*w+x)*4+4));
const orig=at(pixels,0,0),white=[255,255,255,255];
test('inactive and other cultures keep the unmodified pigment array and no regional finishing',()=>{
 for(const theme of ['osmanli','japon','cin','arabic']){const s={...createRegionalPrintState(theme),enabled:true,shapes:[{kind:'rect',x0:0,y0:0,x1:1,y1:1}]};assert.equal(applyRegionalPrint(pixels,w,h,s),pixels);assert.equal(regionalPrintInfo(s),null);}
 assert.equal(applyRegionalPrint(pixels,w,h,createRegionalPrintState('iran')),pixels);assert.equal(applyRegionalPrint(pixels,w,h,{theme:'hint',enabled:true,shapes:[]}),pixels);
});
test('Deccan user-drawn rectangle, ellipse and concave polygon protect only selected real pigment pixels',()=>{
 const state={theme:'hint',enabled:true,shapes:[{kind:'rect',x0:.1,y0:.1,x1:.25,y1:.25},{kind:'ellipse',x0:.42,y0:.1,x1:.62,y1:.35},{kind:'polygon',points:[{x:.65,y:.55},{x:.94,y:.55},{x:.94,y:.85},{x:.80,y:.71},{x:.66,y:.85}]}]};
 const out=applyRegionalPrint(pixels,w,h,state);
 assert.deepEqual(at(out,30,20),white);assert.deepEqual(at(out,93,27),white);assert.deepEqual(at(out,140,70),white);assert.deepEqual(at(out,145,98),orig);assert.deepEqual(at(out,2,3),orig);assert.deepEqual(at(out,75,13),orig);
 assert.deepEqual(at(pixels,30,20),orig);assert.notEqual(out,pixels);assert.equal(regionalPrintInfo(state).detail,'3 kullanıcı tanımlı koruma bölgesi');
});
test('overlapping mask regions are a union, subpixel edges are bounded, invalid and excessive shapes are rejected',()=>{
 const shapes=[{kind:'rect',x0:.101,y0:.11,x1:.4,y1:.44},{kind:'rect',x0:.2,y0:.22,x1:.65,y1:.5}];const out=applyRegionalPrint(pixels,w,h,{theme:'hint',enabled:true,shapes});assert.deepEqual(at(out,42,30),white);assert.deepEqual(at(out,90,40),white);const edge=at(out,18,20);assert(edge[0]>orig[0]&&edge[0]<=255);
 assert.equal(normalizePrintShape({kind:'polygon',points:[{x:.1,y:.1},{x:.2,y:.2},{x:.3,y:.3}]}),null);
 assert.equal(normalizeRegionalPrint({theme:'hint',shapes:Array.from({length:40},()=>shapes[0])}).shapes.length,24);
 assert.deepEqual(maskIntervals({kind:'polygon',points:[{x:.1,y:.1},{x:.8,y:.1},{x:.8,y:.8},{x:.5,y:.3},{x:.1,y:.8}]},.5).length,2);
});
test('Iran album mode preserves source pattern in centre; border mode preserves it on the frame and leaves writing area blank',()=>{
 const common={theme:'iran',enabled:true,margin:.16,gap:.04,frame:'none'};
 const center=applyRegionalPrint(pixels,w,h,{...common,layout:'center'}),border=applyRegionalPrint(pixels,w,h,{...common,layout:'border'});
 assert.deepEqual(at(center,90,60),orig);assert.deepEqual(at(center,8,8),white);assert.deepEqual(at(border,90,60),white);assert.deepEqual(at(border,13,60),orig);assert.deepEqual(at(border,0,0),white);assert.notDeepEqual(center,border);
});
test('Iran line choices and free margins change export while preserving the original album image',()=>{
 const common={theme:'iran',enabled:true,layout:'center',margin:.16,gap:.06};
 const a=applyRegionalPrint(pixels,w,h,{...common,frame:'none'}),b=applyRegionalPrint(pixels,w,h,{...common,frame:'double',frameColor:'red'}),c=applyRegionalPrint(pixels,w,h,{...common,margin:.25,frame:'none'});
 assert.notDeepEqual(a,b);assert.notDeepEqual(a,c);assert.deepEqual(at(b,90,60),orig);assert.deepEqual(at(c,90,60),orig);assert.equal(regionalPrintInfo(common).technique,'Albüm çerçevesi');
});
test('mount state is isolated by culture and mode, restore works without UI, and source inputs are never altered',()=>{
 const stash=new Map(),storage={getItem:k=>stash.get(k),setItem:(k,v)=>stash.set(k,v)};let theme='hint',mode='lesson',changed=0;
 const ui=mountRegionalPrint({getTheme:()=>theme,getMode:()=>mode,getCanvas:()=>({pixels,width:w,height:h}),storage,onChange:()=>changed++});
 ui.setState({enabled:true,shapes:[{kind:'rect',x0:.2,y0:.2,x1:.4,y1:.4}]});assert.equal(ui.getState().shapes.length,1);
 mode='career';assert.equal(ui.getState().enabled,false);theme='iran';ui.setState({enabled:true,layout:'border'});assert.equal(ui.getState().layout,'border');theme='hint';assert.equal(ui.getState().enabled,false);mode='lesson';assert(ui.getState().enabled);assert.equal(changed,2);
 const other=mountRegionalPrint({getTheme:()=>theme,getMode:()=>mode,getCanvas:()=>({pixels,width:w,height:h}),storage});assert.deepEqual(other.getState(),ui.getState());assert.deepEqual(at(pixels,40,30),orig);
});

function mockDOM(){
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.listeners={};this.className='';this.classList={toggle(){}};this.open=false;this.hidden=false;this.value='';this.capture=null;}
  append(...els){for(const e of els){this.children.push(e);if(e&&typeof e==='object')e.parent=this;}}
  setAttribute(k,v){this.attrs[k]=v;}focus(){}addEventListener(t,f){(this.listeners[t]??=[]).push(f);}
  fire(t,e={}){for(const fn of this.listeners[t]??[])fn({preventDefault(){},...e});}
  click(){this.fire('click');}getBoundingClientRect(){return {left:0,top:0,width:this.width??180,height:this.height??120};}
  getContext(){return {putImageData(){}};}setPointerCapture(id){this.capture=id;}hasPointerCapture(id){return this.capture===id;}releasePointerCapture(id){if(this.capture===id){this.capture=null;this.fire('lostpointercapture',{pointerId:id});}}
  showModal(){this.open=true;}close(){this.open=false;this.fire('close');}remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}
  find(f){if(f(this))return this;for(const c of this.children){const n=c.find?.(f);if(n)return n;}return null;}
 }
 const original={document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};const body=new Node('body');globalThis.document={createElement:t=>new Node(t),createTextNode:text=>({textContent:text}),body};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
 return {body,restore:()=>{for(const [k,v] of Object.entries(original)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}};
}
test('regional print modal handlers apply mouse rectangle and polygon selections and never commit cancellation',()=>{
 const dom=mockDOM();try{
  let theme='hint',changes=0;const ui=mountRegionalPrint({getTheme:()=>theme,getMode:()=> 'free',getCanvas:()=>({pixels,width:w,height:h}),storage:null,onChange:()=>changes++});const dialog=ui.open(),canvas=dialog.find(n=>n.tag==='canvas');
  canvas.fire('pointerdown',{pointerId:1,pointerType:'mouse',button:0,clientX:20,clientY:10});canvas.fire('pointerup',{pointerId:2,clientX:60,clientY:50});canvas.fire('pointermove',{pointerId:1,clientX:50,clientY:38});canvas.fire('pointerup',{pointerId:1,clientX:60,clientY:45});
  dialog.find(n=>n.textContent==='Serbest çokgen').click();for(const [x,y] of [[110,40],[155,45],[132,88]])canvas.fire('pointerdown',{pointerId:1,pointerType:'mouse',button:0,clientX:x,clientY:y});
  dialog.find(n=>n.textContent==='Çokgeni kapat').click();dialog.find(n=>n.className==='regional-print-apply').click();
  assert.equal(changes,1);assert.equal(ui.getState().shapes.length,2);assert.deepEqual(at(applyRegionalPrint(pixels,w,h,ui.getState()),40,20),white);
  const reopened=ui.open();reopened.find(n=>n.textContent==='Maske alanlarını temizle').click();reopened.find(n=>n.className==='regional-print-close').click();
  assert.equal(changes,1);assert.equal(ui.getState().shapes.length,2);assert.equal(dom.body.children.length,0);
 }finally{dom.restore();}
});
test('regional print modal Iran controls actually select border layout and adjustable margin; snapshot can clear it',()=>{
 const dom=mockDOM();try{
  const ui=mountRegionalPrint({getTheme:()=> 'iran',getMode:()=> 'career',getCanvas:()=>({pixels,width:w,height:h}),storage:null});
  const previous=ui.snapshot(),dialog=ui.open(),layout=dialog.find(n=>n.tag==='select');layout.value='border';layout.fire('change');const margin=dialog.find(n=>n.tag==='input'&&n.type==='range'&&String(n.min)==='5');margin.value=22;margin.fire('input');dialog.find(n=>n.className==='regional-print-apply').click();assert.equal(ui.getState().layout,'border');assert.equal(ui.getState().margin,.22);assert(ui.getState().enabled);assert.deepEqual(at(applyRegionalPrint(pixels,w,h,ui.getState()),90,60),white);ui.restore(previous,{persist:false});assert(!ui.getState().enabled);
 }finally{dom.restore();}
});
