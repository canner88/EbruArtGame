// Ebru R7 — opt-in private collection. No network, no mutation of host canvases.
const COLLECTION_R7_KEY='ebru.collection.r7.v1',COLLECTION_R7_PREF='ebru.collection.r7.optin';
const COLLECTION_R7_CAP=24,COLLECTION_R7_ALBUM_CAP=12,COLLECTION_R7_LIMIT=1500000;
const COLLECTION_R7_PAPERS=['Âherli kâğıt','Pamuklu sanat kâğıdı','El yapımı lifli kâğıt','İnce pirinç kâğıdı','Keten dokulu kâğıt'];
const COLLECTION_R7_FRAMES=Object.freeze({
 none:{label:'Çerçevesiz',outer:'#fff',mat:'#fff'},walnut:{label:'Ceviz ve keten',outer:'#38291e',mat:'#ded1b9'},
 brass:{label:'Eski pirinç',outer:'#927044',mat:'#eee3ce'},ivory:{label:'Âher kremi',outer:'#bdb29b',mat:'#f4eddc'},
 ink:{label:'Koyu mürekkep',outer:'#182b2d',mat:'#e4ddce'}
});
const collectionR7Text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const collectionR7Copy=v=>JSON.parse(JSON.stringify(v));
const collectionR7Frame=v=>Object.hasOwn(COLLECTION_R7_FRAMES,v)?v:'none';
const collectionR7Tags=v=>[...new Set((Array.isArray(v)?v:typeof v==='string'?v.split(','):[]).map(x=>collectionR7Text(x,24)).filter(Boolean))].slice(0,8);
function collectionR7Id(){const b=new Uint32Array(4);crypto.getRandomValues(b);return [...b].map(v=>v.toString(16).padStart(8,'0')).join('')}
const collectionR7SafeId=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
const collectionR7Thumb=v=>typeof v==='string'&&v.length<=90000&&/^data:image\/(?:jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(v);
const collectionR7Empty=()=>({version:1,albums:[],items:[]});
// R8: keep the original version-1 collection data shape and put consent in
// the same authoritative storage value. The legacy preference is read-only
// and is consulted only for records which have no localOptIn field.
// A single setItem atomically commits both data and the user's preference.
function collectionR8Read(host,readLegacyPreference=true){
 const raw=localStorage.getItem(COLLECTION_R7_KEY);
 if(raw&&raw.length>COLLECTION_R7_LIMIT+80)throw Error('Depolama sınırı');
 const data=raw===null?collectionR7Empty():JSON.parse(raw);
 const hasConsent=Object.hasOwn(data,'localOptIn');
 if(hasConsent&&typeof data.localOptIn!=='boolean')throw Error('Yerel kayıt tercihi geçersiz.');
 const state=collectionR7ValidateState(data,host);
 const optedIn=hasConsent?data.localOptIn:readLegacyPreference&&localStorage.getItem(COLLECTION_R7_PREF)==='1';
 return {state,optedIn,raw};
}
function collectionR8Write(state,optedIn){
 const data=JSON.stringify({...state,localOptIn:optedIn});
 if(data.length>COLLECTION_R7_LIMIT+80)throw Error('Depolama sınırı');
 localStorage.setItem(COLLECTION_R7_KEY,data);return data;
}
// A temporary/unsaved collection lasts across modal close/reopen during this page session.
let COLLECTION_R7_SESSION=null;
function collectionR7Canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function collectionR7CanvasCopy(src){
 if(!src||!Number.isInteger(src.width)||!Number.isInteger(src.height)||src.width<1||src.height<1||src.width>4096||src.height>4096)throw Error('Geçersiz eser görseli.');
 const c=collectionR7Canvas(src.width,src.height),g=c.getContext('2d');
 if(src.pixels&&(src.pixels instanceof Uint8Array||src.pixels instanceof Uint8ClampedArray)&&src.pixels.length===src.width*src.height*4)g.putImageData(new ImageData(new Uint8ClampedArray(src.pixels),src.width,src.height),0,0);
 else if(src instanceof HTMLCanvasElement||src instanceof HTMLImageElement||typeof OffscreenCanvas!=='undefined'&&src instanceof OffscreenCanvas)g.drawImage(src,0,0);
 else throw Error('Görsel üretimi tamamlanmadı.');
 return c;
}
function collectionR7Thumbnail(src){
 const f=Math.min(1,256/Math.max(src.width,src.height)),c=collectionR7Canvas(Math.max(1,Math.round(src.width*f)),Math.max(1,Math.round(src.height*f)));
 const g=c.getContext('2d');g.fillStyle='#eee4cc';g.fillRect(0,0,c.width,c.height);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height);
 const data=c.toDataURL('image/jpeg',.79);if(!collectionR7Thumb(data))throw Error('Eser küçük resmi sınırı aştı.');return data;
}
function collectionR7Image(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error('Küçük resim açılamadı.'));i.src=src})}
function collectionR7Png(c){return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('PNG oluşturulamadı.')),'image/png'))}
function collectionR7Slug(s){return (s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,55)||'ebru-eseri')}
function collectionR7Download(blob,name){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.appendChild(a);try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}}
function collectionR7DrawFrame(src,frame){
 frame=collectionR7Frame(frame);if(frame==='none')return collectionR7CanvasCopy(src);
 const m=COLLECTION_R7_FRAMES[frame],unit=Math.max(src.width,src.height),outer=Math.max(5,Math.round(unit*.044)),mat=Math.max(6,Math.round(unit*.065)),line=Math.max(1,Math.round(unit*.003));
 const off=outer+mat,w=src.width+2*off,h=src.height+2*off,c=collectionR7Canvas(w,h),g=c.getContext('2d');
 const gradient=g.createLinearGradient(0,0,w,h);gradient.addColorStop(0,m.outer);gradient.addColorStop(.43,m.outer);gradient.addColorStop(.68,frame==='brass'?'#c6a66a':frame==='walnut'?'#785137':m.outer);gradient.addColorStop(1,m.outer);g.fillStyle=gradient;g.fillRect(0,0,w,h);
 // Deterministic miter grain/metal highlights remain outside the paper/art.
 if(frame==='walnut'||frame==='brass'){const step=frame==='walnut'?3:2;g.lineWidth=1;for(let y=2;y<outer-1;y+=step){const a=.06+.035*Math.sin(y*2.31);g.strokeStyle=frame==='walnut'?'rgba(246,220,171,'+a+')':'rgba(250,232,177,'+a+')';g.beginPath();g.moveTo(y,y);g.lineTo(w-y,y);g.moveTo(y,h-y);g.lineTo(w-y,h-y);g.stroke();g.beginPath();g.moveTo(y,y);g.lineTo(y,h-y);g.moveTo(w-y,y);g.lineTo(w-y,h-y);g.stroke();}}
 g.lineWidth=line;g.strokeStyle='rgba(255,255,255,.30)';g.strokeRect(line*.5,line*.5,w-line,h-line);
 g.fillStyle='#554b38';g.fillRect(outer-line,outer-line,w-2*outer+2*line,h-2*outer+2*line);g.fillStyle=m.mat;g.fillRect(outer,outer,w-2*outer,h-2*outer);
 const matGradient=g.createLinearGradient(outer,outer,w-outer,h-outer);matGradient.addColorStop(0,'rgba(255,255,255,.07)');matGradient.addColorStop(1,'rgba(86,61,35,.065)');g.fillStyle=matGradient;g.fillRect(outer,outer,w-2*outer,h-2*outer);
 g.fillStyle='rgba(40,30,18,.42)';g.fillRect(off-line,off-line,src.width+2*line,src.height+2*line);g.drawImage(src,off,off);
 return c;
}
// Tiny deterministic store-only ZIP (UTF-8, CRC32, no dependencies).
function collectionR7Zip(entries){
 const enc=new TextEncoder(),parts=[],central=[];let offset=0,centralSize=0;
 const crc32=data=>{let c=0xffffffff;for(let i=0;i<data.length;i++){c^=data[i];for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0};
 const block=n=>{const b=new Uint8Array(n);return [b,new DataView(b.buffer)]};
 for(const {name,bytes} of entries){
  if(!/^[a-z0-9_.-]+$/i.test(name)||!(bytes instanceof Uint8Array)||bytes.length>25000000)throw Error('Varlık paketi sınırı aşıldı.');
  const file=enc.encode(name),crc=crc32(bytes),[local,lv]=block(30+file.length);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint16(12,0x21,true);lv.setUint32(14,crc,true);lv.setUint32(18,bytes.length,true);lv.setUint32(22,bytes.length,true);lv.setUint16(26,file.length,true);local.set(file,30);
  const [cen,cv]=block(46+file.length);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,0x21,true);cv.setUint32(16,crc,true);cv.setUint32(20,bytes.length,true);cv.setUint32(24,bytes.length,true);cv.setUint16(28,file.length,true);cv.setUint32(42,offset,true);cen.set(file,46);
  parts.push(local,bytes);central.push(cen);centralSize+=cen.length;offset+=local.length+bytes.length;
 }
 const [tail,tv]=block(22);tv.setUint32(0,0x06054b50,true);tv.setUint16(8,entries.length,true);tv.setUint16(10,entries.length,true);tv.setUint32(12,centralSize,true);tv.setUint32(16,offset,true);
 return new Blob([...parts,...central,tail],{type:'application/zip'});
}
function collectionR7ValidateState(data,host){
 if(!data||data.version!==1||!Array.isArray(data.albums)||!Array.isArray(data.items)||data.albums.length>COLLECTION_R7_ALBUM_CAP||data.items.length>COLLECTION_R7_CAP)throw Error('Koleksiyon biçimi geçersiz.');
 const ids=new Set(),names=new Set(),albums=data.albums.map(a=>{
  const name=collectionR7Text(a?.name,48);if(!collectionR7SafeId(a?.id)||!name||ids.has(a.id)||names.has(name.toLocaleLowerCase('tr')))throw Error('Albüm kaydı geçersiz.');
  ids.add(a.id);names.add(name.toLocaleLowerCase('tr'));return{id:a.id,name};
 }),itemIds=new Set();
 const items=data.items.map(v=>{
  if(!collectionR7SafeId(v?.id)||itemIds.has(v.id)||!collectionR7Text(v.title,80)||!collectionR7Thumb(v.thumbnail)||!v.recipe||v.recipe.format!=='Ebru-Blood-Recipe'||!Array.isArray(v.recipe.actions)||v.recipe.actions.length<8||v.recipe.actions.length>4096||!host.validate(collectionR7Copy(v.recipe)))throw Error('Geçersiz eser reçetesi.');
  itemIds.add(v.id);return{id:v.id,title:collectionR7Text(v.title,80),notes:collectionR7Text(v.notes,500),tags:collectionR7Tags(v.tags),album:ids.has(v.album)?v.album:'',frame:collectionR7Frame(v.frame),created:Number.isFinite(v.created)?v.created:0,recipe:collectionR7Copy(v.recipe),thumbnail:v.thumbnail};
 });
 const state={version:1,albums,items};if(JSON.stringify(state).length>COLLECTION_R7_LIMIT)throw Error('Koleksiyon yerel kapasite sınırını aştı.');return state;
}
function collectionR7Node(tag,attrs={},text=''){const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else if(k==='dataset')Object.assign(e.dataset,v);else e.setAttribute(k,v)}if(text)e.textContent=text;return e;}
function collectionR7Option(value,label){const o=collectionR7Node('option',{value},label);return o}
const COLLECTION_R7_CSS=`
.ebru-r7-collection{font-family:inherit;color:#eee7d4;max-width:100%;--col-gold:#d3b57e;--col-bg:#17201c;--col-line:#465048;--col-muted:#b6b6a6;font-size:14px}
.ebru-r7-collection *{box-sizing:border-box}.ebru-r7-collection h2,.ebru-r7-collection h3,.ebru-r7-collection p{margin:0}
.ebru-r7-collection h2{font:600 23px Georgia,serif;color:#f2e5ca}.ebru-r7-collection h3{font-size:15px;font-weight:600;color:#ecdcc1}
.ebru-r7-collection .col-muted{font-size:12px;color:var(--col-muted);line-height:1.5}
.ebru-r7-collection .col-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ebru-r7-collection .col-header{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.ebru-r7-collection .col-badge{border:1px solid #776849;border-radius:999px;padding:5px 9px;font-size:11px;color:#e6ce9b}
.ebru-r7-collection .col-body{display:grid;grid-template-columns:minmax(220px,1fr) minmax(270px,.95fr);gap:12px;align-items:start}
.ebru-r7-collection .col-panel{background:#1c2722;border:1px solid var(--col-line);border-radius:12px;padding:13px;min-width:0}
.ebru-r7-collection .col-section{display:grid;gap:8px;margin-bottom:14px}.ebru-r7-collection .col-divider{border-top:1px solid var(--col-line);padding-top:11px}
.ebru-r7-collection label{display:grid;gap:5px;font-size:12px;color:#ded4bd;min-width:0}
.ebru-r7-collection input,.ebru-r7-collection select,.ebru-r7-collection textarea{width:100%;min-width:0;color:#f2ead7;background:#131a17;border:1px solid var(--col-line);border-radius:7px;padding:8px 9px;font:inherit;color-scheme:dark}
.ebru-r7-collection textarea{resize:vertical;min-height:54px}.ebru-r7-collection button{padding:8px 10px;border:1px solid #586158;border-radius:7px;background:#26332c;color:#f4ebd7;font:inherit;cursor:pointer;min-height:34px}
.ebru-r7-collection button:hover:not(:disabled),.ebru-r7-collection button:focus-visible{border-color:var(--col-gold);outline:1px solid var(--col-gold)}
.ebru-r7-collection button:disabled{opacity:.5;cursor:default}.ebru-r7-collection .col-primary{background:#d0b078;color:#18201a;border-color:#d0b078;font-weight:600}
.ebru-r7-collection .col-danger{background:#56312d;border-color:#92645c;color:#f4dacf}.ebru-r7-collection .col-status{padding:7px 9px;border-radius:7px;background:#101814;font-size:12px;color:#dbcda9;white-space:normal;overflow-wrap:anywhere;min-height:33px;margin:10px 0}
.ebru-r7-collection .col-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;max-height:360px;overflow:auto;align-content:start}
.ebru-r7-collection .col-card{display:block;text-align:left;min-width:0;padding:7px;border-color:#465048;background:#141d18;overflow:hidden}
.ebru-r7-collection .col-card[aria-pressed=true]{border-color:#d3b57e;background:#30382b}
.ebru-r7-collection .col-card img{width:100%;height:96px;object-fit:contain;display:block;border-radius:5px;background:#242820;margin-bottom:6px}
.ebru-r7-collection .col-card strong,.ebru-r7-collection .col-card small{display:block;text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
.ebru-r7-collection .col-card small{font-size:11px;color:#bdb7a4;margin-top:3px}.ebru-r7-collection .col-preview{display:flex;justify-content:center;align-items:center;background:#111a15;border-radius:8px;min-height:115px;max-height:235px;padding:9px;overflow:hidden}
.ebru-r7-collection .col-preview canvas{display:block;max-width:100%;max-height:215px;width:auto;height:auto;object-fit:contain}
.ebru-r7-collection .col-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;min-width:0}
.ebru-r7-collection .col-confirm{background:#3c3027;padding:10px;border:1px solid #a17c56;border-radius:8px;display:grid;gap:7px}
.ebru-r7-collection [hidden]{display:none!important}.ebru-r7-collection .col-empty{border:1px dashed #5e665b;border-radius:8px;padding:20px;text-align:center;color:#bdb9a7;grid-column:1/-1}
@media(max-width:680px){.ebru-r7-collection .col-body{grid-template-columns:1fr}.ebru-r7-collection .col-grid{max-height:240px}.ebru-r7-collection .col-preview{max-height:190px}.ebru-r7-collection .col-preview canvas{max-height:170px}}
@media(max-width:350px){.ebru-r7-collection .col-two{grid-template-columns:1fr}.ebru-r7-collection .col-grid{grid-template-columns:1fr 1fr}}
`;
export function mountCollectionR7(host,container){
 for(const key of ['snapshot','preview','previewPaper','apply','validate'])if(typeof host?.[key]!=='function')throw Error('Koleksiyon ana uygulamaya bağlı değil: '+key);
 if(!container?.appendChild)throw Error('Koleksiyon alanı bulunamadı.');
 const D=collectionR7Node,S=(t)=>D('span',{},t);let state=COLLECTION_R7_SESSION?collectionR7Copy(COLLECTION_R7_SESSION.state):collectionR7Empty(),persistent=COLLECTION_R7_SESSION?.persistent===true,busy=false,destroyed=false,selected=state.items[0]?.id??'',confirmAction=null,previewEpoch=0,lastWriteFailed=COLLECTION_R7_SESSION?.lastWriteFailed===true,storedRaw=COLLECTION_R7_SESSION?.storedRaw??null;
 const root=D('section',{class:'ebru-r7-collection','aria-label':'Eser koleksiyonu',dataset:{collectionR7:'true'}});
 const style=D('style');style.textContent=COLLECTION_R7_CSS;root.append(style);container.append(root);
 const el=(tag,text='',className='',data='')=>D(tag,{...(className?{class:className}:{}),...(data?{dataset:{col:data}}:{})},text);
 const row=(...children)=>{const e=el('div','','col-row');e.append(...children);return e};
 const label=(name,input)=>{const e=D('label');e.append(S(name),input);return e};
 const input=(key,placeholder,max)=>D('input',{type:'text',placeholder,maxlength:max,dataset:{col:key}});
 const select=(key)=>D('select',{dataset:{col:key}});
 const textarea=(key,placeholder,max)=>D('textarea',{placeholder,maxlength:max,dataset:{col:key}});
 const button=(key,text,action,cls='')=>{const b=D('button',{type:'button',dataset:{col:key,action:'true'},...(cls?{class:cls}:{})},text);b.addEventListener('click',()=>{if(!busy&&!destroyed)action()});return b};
 const header=el('div','','col-header'),title=el('div'),badge=el('span','Geçici oturum','col-badge','badge');
 title.append(el('p','Osmanlı ebru eserleri · özel, yerel ve isteğe bağlı','col-muted'));
 header.append(title,badge);root.append(header);
 const status=el('p','Eseri kaydederek kendi koleksiyonunu oluştur.','col-status','status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(status);
 const body=el('div','','col-body'),left=el('section','','col-panel'),right=el('section','','col-panel');body.append(left,right);root.append(body);
 const setStatus=v=>{if(!destroyed)status.textContent=v};
 const current=()=>state.items.find(x=>x.id===selected)||null;
 function syncBusy(v){busy=v;root.querySelectorAll('[data-action=true]').forEach(e=>e.disabled=busy);}
 async function run(fn){if(busy||destroyed)return;clearConfirm();syncBusy(true);try{await fn();}catch(e){setStatus(collectionR7Text(e?.message,180)||'İşlem tamamlanamadı; eserler korundu.')}finally{if(!destroyed)syncBusy(false)}}
 function checkAlive(){if(destroyed)throw Error('Koleksiyon kapatıldı.')}
 function writeCurrent(){
  // A failed write does not revoke consent or replace the last durable record.
  // Keep the newer session and provide a visible, explicit retry.
  try{if(localStorage.getItem(COLLECTION_R7_KEY)!==storedRaw)throw Error('Yerel kayıt başka bir oturumda değişti.');
   storedRaw=collectionR8Write(state,true);lastWriteFailed=false;return true;
  }catch{lastWriteFailed=true;return false}
 }
 function putData(next){
  const clean=collectionR7ValidateState(next,host);state=clean;
  if(persistent)return writeCurrent();
  lastWriteFailed=false;return false;
 }
 function commitMessage(saved,pending='Değişiklik oturumda saklandı. Yerel kayıt kapalı.'){if(saved)setStatus('Yerel koleksiyon güncellendi.');else if(lastWriteFailed)setStatus('Yerel yazma başarısız. Değişiklik oturumda bekliyor; önceki tarayıcı verisi korunuyor. Yeniden deneyebilir veya yedeğini indirebilirsiniz.');else setStatus(pending)}
 const persistBtn=button('persist','Yerel kaydı aç',()=>run(async()=>{
  if(persistent){
   // Turning off persistence must never write the pending session's data.
   // Store the last durable collection together with the disabled preference.
   try{const prior=collectionR8Read(host,false);storedRaw=collectionR8Write(prior.state,false);persistent=false;lastWriteFailed=false;setStatus('Yerel yazma durduruldu. Önceki yerel kayıtlar silinmedi.');render()}catch{setStatus('Tarayıcı tercihi yazamadı; yerel kayıt açık ve önceki veri korunuyor.')}return;
  }
  // Merge pre-existing valid local records rather than overwrite. Any invalid,
  // oversized or conflicting store is retained intact; session remains usable.
  let prior;try{prior=collectionR8Read(host,false).state}catch{setStatus('Yerel kayıt okunamadı. Önceki veri değiştirilmedi; geçici oturum kullanılıyor.');return;}
  const albums=[...prior.albums],items=[...prior.items];const idx=new Map(albums.map(a=>[a.name.toLocaleLowerCase('tr'),a.id])),albumMap=new Map();
  for(const a of state.albums){const match=idx.get(a.name.toLocaleLowerCase('tr'));if(match)albumMap.set(a.id,match);else{albums.push(a);idx.set(a.name.toLocaleLowerCase('tr'),a.id);albumMap.set(a.id,a.id);}}
  const ids=new Set(items.map(v=>v.id));for(const v of state.items)if(!ids.has(v.id))items.push({...v,album:albumMap.get(v.album)??v.album});else{const ix=items.findIndex(x=>x.id===v.id);items[ix]={...v,album:albumMap.get(v.album)??v.album};}
  const merged=collectionR7ValidateState({version:1,albums,items},host);
  try{storedRaw=collectionR8Write(merged,true);state=merged;persistent=true;lastWriteFailed=false;setStatus('İsteğe bağlı yerel kayıt açık. Eserler bu tarayıcıda kalır.');render()}catch{setStatus('Tarayıcı depolamaya izin vermedi veya kapasite dolu. Önceki veri ve tercih korundu; geçici oturum kullanılabilir.')}
 }));
 const retryBtn=button('persist-retry','Yerel yazmayı yeniden dene',()=>run(async()=>{if(!persistent||!lastWriteFailed)return;const saved=writeCurrent();render();commitMessage(saved)}));
 const backupBtn=button('backup','Koleksiyon yedeği',()=>{if(!state.items.length){setStatus('Henüz yedeklenecek eser yok.');return}const b=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});collectionR7Download(b,'ebru-koleksiyon-yedegi.json');setStatus('Koleksiyon JSON yedeği hazır.')});
 left.append(row(persistBtn,retryBtn,backupBtn),el('p','Yerel kayıt isteğe bağlıdır. Yeniden açıldığında önceki kayıtlarla birleşir. Klasik ebru galerini değiştirmez.','col-muted'));
 const saveSection=el('div','','col-section col-divider');saveSection.append(el('h3','Yeni eser kaydet'));
 const newName=input('new-title','Örn. Mercan hatibi',80),newTags=input('new-tags','lale, mercan, hatip',200),newNotes=textarea('new-notes','Eser notu (isteğe bağlı)',500),newAlbum=select('new-album'),newFrame=select('new-frame');
 for(const [id,f] of Object.entries(COLLECTION_R7_FRAMES))newFrame.append(collectionR7Option(id,f.label));
 const saveBtn=button('save','Mevcut çizimi koleksiyona al',()=>run(async()=>{
  const name=collectionR7Text(newName.value,80);if(!name)throw Error('Bir eser adı girin.');if(state.items.length>=COLLECTION_R7_CAP)throw Error('24 eser sınırına ulaşıldı. Önce JSON yedeğini indirin.');
  // Capture and validate before async rendering; no mutable host references.
  const recipe=collectionR7Copy(host.snapshot());if(!recipe?.actions?.length||!host.validate(collectionR7Copy(recipe)))throw Error('Kaydedilecek tamamlanmış, geçerli çizim bulunamadı.');
  const tags=collectionR7Tags(newTags.value),notes=collectionR7Text(newNotes.value,500),album=newAlbum.value,frame=collectionR7Frame(newFrame.value);
  setStatus('Eserin yerel küçük resmi gerçek reçeteden oluşturuluyor…');const src=collectionR7CanvasCopy(await host.preview(collectionR7Copy(recipe)));checkAlive();
  const item={id:collectionR7Id(),title:name,notes,tags,album,frame,recipe,thumbnail:collectionR7Thumbnail(src),created:Date.now()};
  const stored=putData({...state,items:[item,...state.items]});selected=item.id;newName.value='';newTags.value='';newNotes.value='';filter.value='*';search.value='';render();commitMessage(stored,'Eser geçici oturuma eklendi. Kalıcı tutmak için yerel kayıt açın veya JSON indirin.');
 }),'col-primary');
 const pair=el('div','','col-two');pair.append(label('Albüm',newAlbum),label('Çerçeve',newFrame));
 saveSection.append(label('Eser adı',newName),pair,label('Etiketler (virgülle)',newTags),label('Not',newNotes),saveBtn);left.append(saveSection);
 const albumSection=el('div','','col-section col-divider');albumSection.append(el('h3','Albümler'));
 const albumName=input('album-name','Yeni albüm adı',48),addAlbum=button('add-album','Albüm oluştur',()=>run(async()=>{
  const name=collectionR7Text(albumName.value,48);if(!name)throw Error('Albüm adı girin.');if(state.albums.length>=COLLECTION_R7_ALBUM_CAP)throw Error('12 albüm sınırına ulaşıldı.');if(state.albums.some(a=>a.name.toLocaleLowerCase('tr')===name.toLocaleLowerCase('tr')))throw Error('Bu albüm zaten var.');
  const a={id:collectionR7Id(),name},stored=putData({...state,albums:[...state.albums,a]});albumName.value='';render();newAlbum.value=a.id;commitMessage(stored);
 }));
 const manageAlbum=select('manage-album'),renameName=input('rename-album-name','Yeni albüm adı',48);
 const renameAlbum=button('rename-album','Adını değiştir',()=>run(async()=>{
  const a=state.albums.find(v=>v.id===manageAlbum.value),name=collectionR7Text(renameName.value,48);if(!a||!name)throw Error('Albüm seçip yeni adını girin.');if(state.albums.some(v=>v.id!==a.id&&v.name.toLocaleLowerCase('tr')===name.toLocaleLowerCase('tr')))throw Error('Bu albüm adı zaten var.');
  const saved=putData({...state,albums:state.albums.map(v=>v.id===a.id?{...v,name}:v)});renameName.value='';render();manageAlbum.value=a.id;commitMessage(saved);
 }));
 const removeAlbum=button('remove-album','Albümü kaldır',()=>{const a=state.albums.find(v=>v.id===manageAlbum.value);if(!a){setStatus('Önce bir albüm seçin.');return;}showConfirm('“'+a.name+'” albümü kaldırılacak. İçindeki eserler Albümsüz grubuna taşınır; eserler silinmez.',true,()=>run(async()=>{
  const saved=putData({...state,albums:state.albums.filter(v=>v.id!==a.id),items:state.items.map(v=>v.album===a.id?{...v,album:''}:v)});if(filter.value===a.id)filter.value='*';render();commitMessage(saved,'Albüm oturumdan kaldırıldı; eserler korundu.');
 }));},'col-danger');
 albumSection.append(row(albumName,addAlbum),label('Albümü yönet',manageAlbum),row(renameName,renameAlbum,removeAlbum));left.append(albumSection);
 const listSection=el('div','','col-section col-divider');const listTitle=el('h3','Kayıtlı eserler'),count=el('span','0 / 24','col-badge','count');listSection.append(row(listTitle,count));
 const search=input('search','Eser, not veya etiket ara',100),filter=select('filter'),grid=el('div','','col-grid','grid');search.addEventListener('input',renderGrid);filter.addEventListener('change',renderGrid);
 const filterPair=el('div','','col-two');filterPair.append(label('Ara',search),label('Albüm',filter));listSection.append(filterPair,grid);left.insertBefore(listSection,saveSection);
 const placeholder=el('div','Koleksiyondan bir eser seçin.','','empty-detail'),detail=el('div','','col-section','detail');
 placeholder.className='col-empty';right.append(el('h3','Eser ayrıntıları'),placeholder,detail);
 const preview=el('div','','col-preview','preview'),detailTitle=input('edit-title','Eser adı',80),detailAlbum=select('edit-album'),detailTags=input('edit-tags','Etiketler',200),detailNotes=textarea('edit-notes','Not',500),detailFrame=select('edit-frame');
 for(const [id,f] of Object.entries(COLLECTION_R7_FRAMES))detailFrame.append(collectionR7Option(id,f.label));
 const exportSource=select('export-source');exportSource.append(collectionR7Option('raw','Su yüzeyi'),collectionR7Option('paper','Kâğıda aktarılmış'));
 const paperType=select('export-paper');COLLECTION_R7_PAPERS.forEach((n,i)=>paperType.append(collectionR7Option(String(i),n)));
 const absorb=D('input',{type:'checkbox',dataset:{col:'absorb'}}),mirror=D('input',{type:'checkbox',dataset:{col:'mirror'}});
 const checkLabel=(text,box)=>{const e=row(box,S(text));e.style.fontSize='12px';box.style.width='auto';return e};
 const paperOptions=el('div','','col-section','paper-options');paperOptions.append(label('Kâğıt türü',paperType),row(checkLabel('Emilim',absorb),checkLabel('Ayna',mirror)));paperOptions.hidden=true;
 exportSource.addEventListener('change',()=>paperOptions.hidden=exportSource.value!=='paper');
 const editBtn=button('save-meta','Bilgileri güncelle',()=>run(async()=>{
  const it=current();if(!it)return;const title=collectionR7Text(detailTitle.value,80);if(!title)throw Error('Eser adı boş olamaz.');
  const next={...it,title,notes:collectionR7Text(detailNotes.value,500),tags:collectionR7Tags(detailTags.value),album:detailAlbum.value,frame:collectionR7Frame(detailFrame.value)};
  const saved=putData({...state,items:state.items.map(v=>v.id===it.id?next:v)});render();commitMessage(saved);
 }));
 detailFrame.addEventListener('change',()=>renderPreview(current(),detailFrame.value));
 function chooseExport(it,source){const opts={kind:source.value,type:Math.max(0,Math.min(4,+paperType.value||0)),absorb:!!absorb.checked,mirror:!!mirror.checked};return opts}
 async function exportCanvas(recipe,opts){
  const r=collectionR7Copy(recipe);if(!host.validate(collectionR7Copy(r)))throw Error('Reçete doğrulanamadı.');
  const src=opts.kind==='paper'?await host.previewPaper(r,opts.type,opts.absorb,opts.mirror):await host.preview(r);checkAlive();return collectionR7CanvasCopy(src);
 }
 const framePng=button('frame-png','PNG indir',()=>run(async()=>{
  const it=current();if(!it)return;const opts=chooseExport(it,exportSource),frame=collectionR7Frame(detailFrame.value);setStatus('Eser yeniden hesaplanıyor…');const src=await exportCanvas(it.recipe,opts);
  const png=await collectionR7Png(collectionR7DrawFrame(src,frame));checkAlive();collectionR7Download(png,collectionR7Slug(it.title)+(frame==='none'?'':'-'+frame)+'.png');setStatus('Çerçeveli/çerçevesiz PNG indirildi. Ham eser korunuyor.');
 }),'col-primary');
 const recipeBtn=button('recipe-json','Reçete JSON indir',()=>{const it=current();if(!it)return;collectionR7Download(new Blob([JSON.stringify(it.recipe,null,2)],{type:'application/json'}),collectionR7Slug(it.title)+'-reçete.json');setStatus('Reçete JSON hazır.')});
 const openBtn=button('open','Eseri aç',()=>{const it=current();if(!it)return;showConfirm('Mevcut çalışma alanı bu eserle değişecek. Açmak istediğinize emin misiniz?',false,()=>run(async()=>{const recipe=collectionR7Copy(it.recipe);if(!host.validate(collectionR7Copy(recipe)))throw Error('Reçete doğrulanamadı.');setStatus('Eser çalışma alanına aktarılıyor…');const ok=await host.apply(recipe);checkAlive();if(ok!==true)throw Error('Eser açılamadı; önceki çizim korunuyor.');setStatus('Eser çalışma alanına aktarıldı.');host.close?.()}))},'col-primary');
 const deleteBtn=button('delete','Eseri sil',()=>{const it=current();if(!it)return;showConfirm('“'+it.title+'” yalnızca bu koleksiyondan silinecek. Çalışma alanı ve klasik galeri korunur.',true,()=>run(async()=>{const saved=putData({...state,items:state.items.filter(v=>v.id!==it.id)});selected=state.items[0]?.id??'';render();commitMessage(saved,'Eser geçici oturumdan silindi; eski yerel kayıtlar değiştirilmedi.')}))},'col-danger');
 const moduleTarget=select('module-target');for(const [k,n] of [['hat','Hat için zemin'],['tezhip','Tezhip için eser'],['cilt','Cilt için desen']])moduleTarget.append(collectionR7Option(k,n));
 const assetBtn=button('asset-export','Sanat varlığı ZIP indir',()=>run(async()=>{
  const it=current();if(!it)return;const target=moduleTarget.value,opts=chooseExport(it,exportSource);if(!['hat','tezhip','cilt'].includes(target))throw Error('Geçersiz sanat hedefi.');
  setStatus('Sanat varlığı hazırlanıyor…');const src=await exportCanvas(it.recipe,opts),png=new Uint8Array(await(await collectionR7Png(src)).arrayBuffer());checkAlive();
  // Downstream asset, not a claim that another editor is implemented.
  const metadata={format:'Ebru-Atlas-Art-Asset',version:1,artScope:'Osmanlı ebru',module:target,usage:'Manuel içe aktarılabilir ebru görsel zemini; diğer modülde düzenleme bu paket tarafından yapılmaz.',title:it.title,tags:it.tags,width:src.width,height:src.height,source:opts.kind,paper:opts.kind==='paper'?{id:opts.type,name:COLLECTION_R7_PAPERS[opts.type],absorb:opts.absorb,mirror:opts.mirror}:null,framed:false,image:'eser.png',recipe:'recete.json'};
  const text=new TextEncoder(),zip=collectionR7Zip([{name:'eser.png',bytes:png},{name:'manifest.json',bytes:text.encode(JSON.stringify(metadata,null,2))},{name:'recete.json',bytes:text.encode(JSON.stringify(it.recipe,null,2))}]);collectionR7Download(zip,collectionR7Slug(it.title)+'-'+target+'-varlik.zip');setStatus('PNG, manifest ve reçete tek ZIP dosyasında hazır.');
 }));
 const confirm=el('div','','col-confirm','confirm');confirm.hidden=true;const confirmText=el('p'),confirmYes=button('confirm-yes','Onayla',()=>{const fn=confirmAction;clearConfirm();fn?.()}),confirmNo=button('confirm-no','Vazgeç',clearConfirm);
 confirm.append(confirmText,row(confirmYes,confirmNo));
 function clearConfirm(){confirmAction=null;confirm.hidden=true}
 function showConfirm(text,danger,fn){confirmText.textContent=text;confirmYes.textContent=danger?'Evet, sil':'Evet, aç';confirmYes.className=danger?'col-danger':'col-primary';confirmAction=fn;confirm.hidden=false;confirmYes.focus()}
 const metaPair=el('div','','col-two');metaPair.append(label('Albüm',detailAlbum),label('Çerçeve',detailFrame));
 root.insertBefore(confirm,body);detail.append(preview,label('Eser adı',detailTitle),metaPair,label('Etiketler',detailTags),label('Not',detailNotes),editBtn,row(openBtn,deleteBtn));
 const exports=el('div','','col-section col-divider');exports.append(el('h3','Dışa aktar'),label('Görsel kaynağı',exportSource),paperOptions,row(framePng,recipeBtn),label('Diğer geleneksel sanatlar için varlık',moduleTarget),assetBtn,el('p','ZIP içe aktarılabilir arka plan/görsel varlıktır; hat, tezhip ve cilt düzenleyicisi değildir.','col-muted'));detail.append(exports);
 function fillAlbums(s,all=false){const old=s.options.length?s.value:(all?'*':'');s.replaceChildren(collectionR7Option(all?'*':'',all?'Tüm albümler':'Albümsüz'));if(all)s.append(collectionR7Option('','Albümsüz'));for(const a of state.albums)s.append(collectionR7Option(a.id,a.name));if([...s.options].some(o=>o.value===old))s.value=old}
 function renderGrid(){
  const query=search.value.trim().toLocaleLowerCase('tr'),album=filter.value;
  const list=state.items.filter(v=>(album==='*'||v.album===album)&&(!query||[v.title,v.notes,...v.tags].join(' ').toLocaleLowerCase('tr').includes(query)));
  grid.replaceChildren();count.textContent=state.items.length+' / '+COLLECTION_R7_CAP;if(!list.length){grid.append(el('div',state.items.length?'Filtreye uygun eser yok.':'Henüz kayıtlı eser yok.','col-empty'));return;}
  for(const it of list){const btn=button('card', '',()=>{selected=it.id;clearConfirm();render()},'col-card');btn.dataset.id=it.id;btn.setAttribute('aria-pressed',String(it.id===selected));const img=D('img',{src:it.thumbnail,alt:it.title,loading:'lazy'});btn.append(img,el('strong',it.title),el('small',state.albums.find(a=>a.id===it.album)?.name||'Albümsüz'),el('small',it.tags.join(' · ')||'Etiket yok'));grid.append(btn);btn.disabled=busy;}
 }
 async function renderPreview(it,frame){
  const mine=++previewEpoch;preview.replaceChildren();if(!it)return;
  try{const img=await collectionR7Image(it.thumbnail);if(mine!==previewEpoch||destroyed)return;preview.append(collectionR7DrawFrame(img,frame))}catch{if(mine===previewEpoch&&!destroyed)preview.textContent='Küçük resim açılamadı.';}
 }
 function renderDetail(){
  const it=current();placeholder.hidden=!!it;detail.hidden=!it;if(!it){++previewEpoch;preview.replaceChildren();return;}
  detailTitle.value=it.title;detailNotes.value=it.notes;detailTags.value=it.tags.join(', ');fillAlbums(detailAlbum);detailAlbum.value=it.album;detailFrame.value=it.frame;
  exportSource.value='raw';paperOptions.hidden=true;paperType.value=String(Math.max(0,Math.min(4,Number(it.recipe.settings?.paper)||0)));absorb.checked=!!it.recipe.settings?.paperAbsorb;mirror.checked=!!it.recipe.settings?.paperMirror;
  renderPreview(it,it.frame);
 }
 function render(){COLLECTION_R7_SESSION={state:collectionR7Copy(state),persistent,lastWriteFailed,storedRaw};badge.textContent=persistent?(lastWriteFailed?'Yerel kayıt açık · yazma bekliyor':'Yerel kayıt açık'):'Geçici oturum';persistBtn.textContent=persistent?'Yerel yazmayı durdur':'Yerel kaydı aç';retryBtn.hidden=!persistent||!lastWriteFailed;fillAlbums(newAlbum);fillAlbums(manageAlbum);manageAlbum.options[0].textContent='Albüm seçin';fillAlbums(filter,true);renderGrid();renderDetail()}
 // Read old explicit consent but never migrate/write on mount. The next
 // user-initiated save or opt-in/out updates only the authoritative record.
 // Corrupt or blocked storage gets a safe session-only fallback.
 try{if(COLLECTION_R7_SESSION===null){const prior=collectionR8Read(host);storedRaw=prior.raw;if(prior.optedIn){state=prior.state;persistent=true;selected=state.items[0]?.id??'';setStatus('Yerel koleksiyon yüklendi.')}}else if(lastWriteFailed)setStatus('Yerel yazma başarısız. Değişiklik oturumda bekliyor; önceki tarayıcı verisi korunuyor. Yeniden deneyebilirsiniz.')}catch{persistent=false;setStatus('Yerel kayıt okunamadı; önceki veri değiştirilmedi. Geçici oturum kullanılabilir.')}
 render();
 return {refresh:()=>{if(!destroyed&&!busy)render()},destroy:()=>{destroyed=true;++previewEpoch;root.remove()}};
}
