import test from 'node:test';
import assert from 'node:assert/strict';
import {THEME_KEYS} from './themes.js';
import {encodeArtworkFile,decodeArtworkFile,artworkCRC32,artworkFileName,ARTWORK_MAX_BYTES,ARTWORK_MIME} from './artwork-file.js';
import {mountArtworkFile,downloadArtworkFile} from './artwork-file-ui.js';
const width=72,height=48;
const pixels=Uint8ClampedArray.from({length:width*height*4},(_,i)=>(i*113+Math.floor(i/9)*37)%256);
const project={width,height,pixels,theme:'afrika',mode:'free',tool:'needle',color:'#123abc',kitre:.28,od:.73};
test('portable .ebru losslessly roundtrips every RGBA byte and all ten themes without exporting extra metadata',()=>{
 for(const theme of THEME_KEYS){const source={...project,theme,mail:'secret@example.com',coins:1500,profile:{token:'abc'},technique:{},history:[1]};const bytes=encodeArtworkFile(source),decoded=decodeArtworkFile(bytes);assert.deepEqual(decoded,{...project,theme});assert.equal(new TextDecoder().decode(bytes.subarray(0,350)).includes('secret@example.com'),false);assert.notEqual(decoded.pixels,pixels);}
 assert.equal(THEME_KEYS.length,10);assert(THEME_KEYS.includes('afrika'));assert.equal(artworkFileName(project,new Date('2026-12-25T20:12:30Z')),'ebru-afrika-free-2026-12-25-20-12-30.ebru');
});
test('file rejects corrupted version, header, length, trailing bytes and CRC payload',()=>{
 const good=encodeArtworkFile(project);
 for(const index of [0,8,10,12,16,20,good.length-1]){const bad=good.slice();bad[index]^=1;assert.throws(()=>decodeArtworkFile(bad));}
 assert.throws(()=>decodeArtworkFile(good.subarray(0,good.length-1)));const trailing=new Uint8Array(good.length+1);trailing.set(good);assert.throws(()=>decodeArtworkFile(trailing));assert.throws(()=>decodeArtworkFile(new Uint8Array(ARTWORK_MAX_BYTES+1)),/büyük/);
});
test('malformed metadata rejected even when checksum is recomputed, oversize dimensions and invalid enums never restore',()=>{
 const packed=encodeArtworkFile(project);const tamper=changed=>{const meta=new TextEncoder().encode(JSON.stringify(changed)),v=new Uint8Array(24+meta.length+pixels.length),head=new DataView(v.buffer);v.set(packed.subarray(0,24));head.setUint32(12,meta.length,true);head.setUint32(16,pixels.length,true);v.set(meta,24);v.set(pixels,24+meta.length);head.setUint32(20,artworkCRC32(v.subarray(24)),true);return v;};
 const {pixels:ignored,...meta}=project;
 for(const altered of [{...meta,width:2881},{...meta,height:1921},{...meta,width:71},{...meta,theme:'africa'},{...meta,mode:'online'},{...meta,tool:'dispersant'},{...meta,color:'blue'},{...meta,kitre:-1},{...meta,od:1.1},{...meta,password:'x'},{...meta,theme:null}])assert.throws(()=>decodeArtworkFile(tamper(altered)));
 assert.throws(()=>encodeArtworkFile({...project,pixels:pixels.subarray(1)}));assert.throws(()=>encodeArtworkFile({...project,theme:'africa'}));assert.deepEqual(decodeArtworkFile(encodeArtworkFile({...project,theme:'japon',tool:'dispersant'})),{...project,theme:'japon',tool:'dispersant'});
});
test('offset views accepted, original source unchanged, maximum shipped dimensions preserved',()=>{
 const data=encodeArtworkFile(project),container=new Uint8Array(data.length+16);container.set(data,9);assert.deepEqual(decodeArtworkFile(container.subarray(9,9+data.length)),project);
 const p=new Uint8ClampedArray(2880*1920*4);p[0]=7;p[199]=133;p[p.length-1]=222;const d=decodeArtworkFile(encodeArtworkFile({...project,width:2880,height:1920,pixels:p}));assert.deepEqual(d.pixels,p);assert(d.pixels.length===22118400);
});
function mockDOM(){
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.style={};this.listeners={};this.className='';this.open=false;this.hidden=false;this.disabled=false;this.value='';}
  append(...els){for(const c of els){this.children.push(c);if(c&&typeof c==='object')c.parent=this;}}
  replaceChildren(...els){this.children=[];this.append(...els);}setAttribute(k,v){this.attrs[k]=v;}focus(){}
  addEventListener(t,f){(this.listeners[t]??=[]).push(f);}async fire(t,e={}){await Promise.all((this.listeners[t]??[]).map(fn=>fn({preventDefault(){},...e})));}
  click(){if(!this.disabled)return this.fire('click');}
  showModal(){this.open=true;}close(){this.open=false;this.fire('close');}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
  find(f){if(f(this))return this;for(const n of this.children){const a=n.find?.(f);if(a)return a;}return null;}
  getContext(){return {putImageData:im=>{this.image=im;}};}
 }
 const body=new Element('body'),original={document:globalThis.document,ImageData:globalThis.ImageData};globalThis.document={body,createElement:t=>new Element(t)};globalThis.ImageData=class{constructor(data,width,height){this.data=data;this.width=width;this.height=height;}};
 return {body,document:globalThis.document,restore:()=>{for(const [k,v] of Object.entries(original)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}};
}
const fileFor=(bytes,name='work.ebru')=>({name,size:bytes.byteLength,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)});
test('real modal import handlers validate preview first, reject broken files, and accept only explicit confirmation',async()=>{
 const dom=mockDOM();try{let imported=0,downloaded=0;
 const ui=mountArtworkFile({getDraft:()=>project,onImport:draft=>{imported++;assert.deepEqual(draft,project);},download:draft=>{downloaded++;assert.deepEqual(draft,project);return {name:'test.ebru'};}});
 const dialog=ui.open(),input=dialog.find(n=>n.className==='artwork-file-input'),confirm=dialog.find(n=>n.className==='artwork-file-confirm'),preview=dialog.find(n=>n.className==='artwork-file-preview'),thumb=dialog.find(n=>n.className==='artwork-file-thumbnail');
 assert(confirm.disabled&&preview.hidden);const broken=encodeArtworkFile(project);broken[broken.length-3]^=1;input.files=[fileFor(broken)];await input.fire('change');assert(confirm.disabled&&preview.hidden);assert.equal(imported,0);
 input.files=[fileFor(encodeArtworkFile(project))];await input.fire('change');assert(!confirm.disabled&&!preview.hidden);assert.equal(imported,0);assert.deepEqual(thumb.image.data,pixels);await dialog.find(n=>n.className==='artwork-file-export').click();assert.equal(downloaded,1);
 await confirm.click();await confirm.click();assert.equal(imported,1);assert.equal(dom.body.children.length,0);
 }finally{dom.restore();}
});
test('closing a pending read or choosing another file cannot auto-import a previously selected draft',async()=>{
 const dom=mockDOM();try{let imported=0,resolve;
 const ui=mountArtworkFile({getDraft:()=>project,onImport:()=>imported++}),dialog=ui.open(),input=dialog.find(n=>n.className==='artwork-file-input');
 const data=encodeArtworkFile(project);input.files=[{name:'slow.ebru',size:data.length,arrayBuffer:()=>new Promise(r=>resolve=r)}];const reading=input.fire('change');
 assert(ui.close());resolve(data.buffer);await reading;assert.equal(imported,0);
 const d=ui.open(),input2=d.find(n=>n.className==='artwork-file-input'),confirm=d.find(n=>n.className==='artwork-file-confirm');input2.files=[fileFor(data)];await input2.fire('change');assert(!confirm.disabled);ui.close();await confirm.click();assert.equal(imported,0);
 }finally{dom.restore();}
});
test('local download contains the same validated lossless payload in a named .ebru Blob',async()=>{
 const dom=mockDOM();let blob,revoked=false,link;
 try{const doc={body:dom.body,createElement:tag=>{link=dom.document.createElement(tag);return link;}},urlAPI={createObjectURL:b=>{blob=b;return 'blob:local-test';},revokeObjectURL:()=>{revoked=true;}};
 const result=downloadArtworkFile(project,{date:new Date('2026-12-25T20:12:30Z'),documentRef:doc,urlAPI});assert.equal(blob.type,ARTWORK_MIME);assert.equal(result.size,blob.size);assert.equal(link.download,result.name);assert.equal(dom.body.children.length,0);assert.deepEqual(decodeArtworkFile(await blob.arrayBuffer()),project);
 }finally{dom.restore();}
});
