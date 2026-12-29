// Local, bounded artwork persistence. No network, no image upload, no credentials.
import {THEME_KEYS} from './themes.js';
const MODES=['career','lesson','free'],THEMES=THEME_KEYS;
const VALID_KEYS=new Set(MODES.flatMap(m=>THEMES.map(t=>m+':'+t)));
const bounded=(n,min,max,def)=>Number.isFinite(n)?Math.min(max,Math.max(min,n)):def;
export function validDraftKey(key){return VALID_KEYS.has(key);}
export function cleanDraft(key,data){
 if(!validDraftKey(key)||!data||!Number.isInteger(data.width)||!Number.isInteger(data.height)||data.width<1||data.height<1||data.width>2880||data.height>1920)return null;
 const pixels=data.pixels instanceof Uint8ClampedArray?data.pixels:data.pixels instanceof ArrayBuffer?new Uint8ClampedArray(data.pixels):null;
 if(!pixels||pixels.length!==data.width*data.height*4)return null;
 return {key,width:data.width,height:data.height,pixels,color:/^#[0-9a-f]{6}$/i.test(data.color)?data.color:'#174f71',kitre:bounded(data.kitre,0,1,.65),od:bounded(data.od,0,1,.5),filmConsumed:data.filmConsumed===true,operationCount:Math.floor(bounded(data.operationCount,0,1e8,0)),origin:['manual','example','imported','legacy'].includes(data.origin)?data.origin:'legacy',technique:data.technique&&typeof data.technique==='object'?data.technique:null,load:data.load&&typeof data.load==='object'?data.load:null,updated:Number.isFinite(data.updated)?data.updated:Date.now()};
}
export function resizeDraftPixels(src,sw,sh,dw,dh){
 if(sw===dw&&sh===dh)return new Uint8ClampedArray(src);const out=new Uint8ClampedArray(dw*dh*4);
 for(let y=0;y<dh;y++){const sy=Math.max(0,Math.min(sh-1,(y+.5)*sh/dh-.5)),y0=Math.floor(sy),y1=Math.min(sh-1,y0+1),fy=sy-y0;for(let x=0;x<dw;x++){const sx=Math.max(0,Math.min(sw-1,(x+.5)*sw/dw-.5)),x0=Math.floor(sx),x1=Math.min(sw-1,x0+1),fx=sx-x0,i=(y*dw+x)*4;for(let c=0;c<3;c++){const a=src[(y0*sw+x0)*4+c]*(1-fx)+src[(y0*sw+x1)*4+c]*fx,b=src[(y1*sw+x0)*4+c]*(1-fx)+src[(y1*sw+x1)*4+c]*fx;out[i+c]=a*(1-fy)+b*fy;}out[i+3]=255;}}
 return out;
}
export function trimUndoBudget(active,states,maxBytes=192*1024*1024){
 const histories=[...new Set([...states.values()].map(s=>s.history).filter(h=>h&&h!==active)),active].filter(Boolean);
 const bytes=()=>histories.reduce((sum,h)=>sum+[...h.past,...h.future].reduce((n,p)=>n+(p.byteLength||0),0),0);
 let total=bytes();for(const h of histories){while(total>maxBytes&&h.past.length>0&&(h!==active||h.past.length>1)){total-=h.past.shift().byteLength;}while(total>maxBytes&&h.future.length>0){total-=h.future.shift().byteLength;}}return total;
}
const requestResult=req=>new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Draft storage request failed'));});
const complete=tx=>new Promise((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error||Error('Draft storage failed'));tx.onabort=()=>reject(tx.error||Error('Draft storage aborted'));});
export class DraftVault{
 constructor({dbName='ebru-atlas-artwork-v1',indexedDB=globalThis.indexedDB}={}){this.dbName=dbName;this.idb=indexedDB;this.db=null;this.opening=null;}
 async open(){if(this.db)return this.db;if(this.opening)return this.opening;if(!this.idb)throw Error('Yerel çizim deposu kullanılamıyor');this.opening=new Promise((resolve,reject)=>{const req=this.idb.open(this.dbName,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('drafts'))req.result.createObjectStore('drafts',{keyPath:'key'});};req.onsuccess=()=>{this.db=req.result;resolve(this.db);};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Çizim deposu başka pencerede açık'));});try{return await this.opening;}finally{this.opening=null;}}
 async load(){const db=await this.open(),tx=db.transaction('drafts','readonly'),done=complete(tx),records=await requestResult(tx.objectStore('drafts').getAll());await done;let active=null;const drafts=[];for(const r of records){if(r.key==='__active__'){if(validDraftKey(r.active))active=r;continue;}const d=cleanDraft(r.key,r);if(d)drafts.push(d);}return {drafts,active};}
 async save(key,data,activeMeta=null){const d=cleanDraft(key,data);if(!d)throw Error('Geçersiz çizim kaydı');const db=await this.open(),tx=db.transaction('drafts','readwrite'),done=complete(tx),store=tx.objectStore('drafts');store.put(d);if(activeMeta&&validDraftKey(activeMeta.active))store.put({key:'__active__',active:activeMeta.active,tool:activeMeta.tool,view:activeMeta.view,updated:Date.now()});await done;return d.updated;}
 close(){this.db?.close();this.db=null;}
}
