// Local, explicit renderer photo capture. No network, recording, or auto capture.
export const PHOTO_CAMERAS=Object.freeze([{id:'current',label:'Geçerli kamera'},{id:'top',label:'Tam üstten'},{id:'perspective',label:'Perspektif'},{id:'detail',label:'Yakın detay'}]);
export const PHOTO_ASPECTS=Object.freeze([{id:'native',label:'Ekran oranı'},{id:'3:2',label:'3:2 · Fotoğraf'},{id:'16:9',label:'16:9 · Geniş'},{id:'1:1',label:'1:1 · Kare'}]);
export const PHOTO_SIZES=Object.freeze([{id:'1600',label:'1600 px · Standart'},{id:'2560',label:'2560 px · Yüksek'},{id:'3840',label:'3840 px · Ultra'}]);
export const PHOTO_LIMITS=Object.freeze({maxSide:4096,maxPixels:8500000,maxBytes:48*1024*1024});
const ids=a=>a.map(x=>x.id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),even=x=>Math.max(2,Math.floor(x/2)*2);
export function photoDimensions(aspect='native',size='2560',nativeAspect=1.5){
 const ratio=aspect==='3:2'?1.5:aspect==='16:9'?16/9:aspect==='1:1'?1:typeof nativeAspect==='number'&&Number.isFinite(nativeAspect)&&nativeAspect>0?clamp(nativeAspect,.35,4):1.5;
 const n=Number(size),side=Number.isFinite(n)&&n>0?clamp(n,320,PHOTO_LIMITS.maxSide):2560;
 let width=ratio>=1?side:side*ratio,height=ratio>=1?side/ratio:side;
 const fit=Math.min(1,Math.sqrt(PHOTO_LIMITS.maxPixels/(width*height)),PHOTO_LIMITS.maxSide/Math.max(width,height));
 return {width:even(width*fit),height:even(height*fit),ratio};
}
export function photoRequest(raw={},nativeAspect=1.5){
 const camera=ids(PHOTO_CAMERAS).includes(raw.camera)?raw.camera:'current',aspect=ids(PHOTO_ASPECTS).includes(raw.aspect)?raw.aspect:'native',size=ids(PHOTO_SIZES).includes(String(raw.size))?String(raw.size):'2560';
 const {width,height}=photoDimensions(aspect,size,nativeAspect);
 return {camera,aspect,size,width,height,format:'image/png',hideHand:true,hideCursor:true,hideGuide:true,hideOverlays:true};
}
const signature=[137,80,78,71,13,10,26,10];
export async function validatePhotoBlob(value,expected=null){
 const blob=value?.blob instanceof Blob?value.blob:value;
 if(!(blob instanceof Blob)||blob.type.toLowerCase()!=='image/png'||blob.size<24||blob.size>PHOTO_LIMITS.maxBytes)throw new Error('Geçerli PNG fotoğrafı oluşturulamadı.');
 const bytes=new Uint8Array(await blob.slice(0,24).arrayBuffer());if(!signature.every((x,i)=>x===bytes[i])||bytes[12]!==73||bytes[13]!==72||bytes[14]!==68||bytes[15]!==82)throw new Error('Fotoğrafın PNG başlığı geçersiz.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),w=view.getUint32(16),h=view.getUint32(20);if(!finiteDimension(w,h))throw new Error('PNG sınırları aşıldı.');if(expected&&(w!==expected.width||h!==expected.height))throw new Error('Fotoğraf boyutu beklenen '+expected.width+' × '+expected.height+' yerine '+w+' × '+h+' çıktı.');
 return blob;
}
const cancelled=()=>({ok:false,cancelled:true});
export class PhotoSession{
 constructor(capture){if(typeof capture!=='function')throw new TypeError('Fotoğraf için render geri çağrısı gerekli.');this.capture=capture;this.generation=0;this.controller=null;this.status='idle';this.result=null;this.destroyed=false;}
 cancel(){this.generation++;this.controller?.abort();this.controller=null;this.status='idle';this.result=null;}
 isCurrent(generation){return !this.destroyed&&this.generation===generation&&!!this.controller&&!this.controller.signal.aborted;}
 async request(options,nativeAspect=1.5){if(this.destroyed)return cancelled();this.cancel();const request=photoRequest(options,nativeAspect),generation=this.generation,controller=new AbortController();this.controller=controller;this.status='capturing';
  try{const value=await this.capture({...request,signal:controller.signal});if(!this.isCurrent(generation))return cancelled();const blob=await validatePhotoBlob(value,request);if(!this.isCurrent(generation))return cancelled();
   this.status='ready';this.result={blob,request,generation,signal:controller.signal};return {ok:true,...this.result};
  }catch(err){if(!this.isCurrent(generation)||controller.signal.aborted||err?.name==='AbortError'){if(this.isCurrent(generation))this.cancel();return cancelled();}this.status='error';this.result=null;return {ok:false,error:typeof err?.message==='string'?err.message.slice(0,180):'Fotoğraf oluşturulamadı.'};}
 }
 destroy(){this.cancel();this.destroyed=true;}
}
export function photoFilename(request,date=new Date()){const d=date instanceof Date?date:new Date(date);const safe=Number.isFinite(d.getTime())?d:new Date();const p=v=>String(v).padStart(2,'0'),day=safe.getFullYear()+'-'+p(safe.getMonth()+1)+'-'+p(safe.getDate())+'-'+p(safe.getHours())+p(safe.getMinutes());const r=photoRequest(request);return 'ebru-atolye-'+day+'-'+r.camera+'-'+(request?.width||r.width)+'x'+(request?.height||r.height)+'.png';}
export function downloadPhoto(blob,filename,{documentRef=globalThis.document,urlAPI=globalThis.URL}={}){
 const url=urlAPI.createObjectURL(blob),a=documentRef.createElement('a');a.href=url;a.download=filename;a.style.display='none';documentRef.body.append(a);try{a.click();}finally{a.remove();setTimeout(()=>urlAPI.revokeObjectURL(url),1500);}
}
export async function drawPhotoPreview(blob,canvas,signal){
 if(signal?.aborted)return false;
 let image=null,url=null;
 try{
  if(typeof createImageBitmap==='function'){try{image=await createImageBitmap(blob);}catch{}}
  if(!image){url=URL.createObjectURL(blob);image=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('PNG önizlemesi açılamadı.'));im.src=url;});}
  if(signal?.aborted)return false;
  const sw=image.width||image.naturalWidth,sh=image.height||image.naturalHeight;if(!finiteDimension(sw,sh))throw new Error('PNG görsel boyutu geçersiz.');
  const scale=Math.min(1,900/sw,600/sh);canvas.width=Math.max(1,Math.round(sw*scale));canvas.height=Math.max(1,Math.round(sh*scale));const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Önizleme tuvali kullanılamıyor.');ctx.drawImage(image,0,0,canvas.width,canvas.height);return true;
 }finally{image?.close?.();if(url)URL.revokeObjectURL(url);}
}
const finiteDimension=(w,h)=>Number.isFinite(w)&&Number.isFinite(h)&&w>=1&&h>=1&&w<=PHOTO_LIMITS.maxSide&&h<=PHOTO_LIMITS.maxSide&&w*h<=PHOTO_LIMITS.maxPixels;
const defaultAspect=doc=>{const c=doc.querySelector('#viewport canvas')||doc.querySelector('#viewport');const w=c?.clientWidth,h=c?.clientHeight;return w>0&&h>0?w/h:1.5;};
function make(doc,tag,text,cls){const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function addOptionSelect(doc,items,id,label,selected){
 const wrap=make(doc,'label',undefined,'photo-field');const s=make(doc,'span',label),select=make(doc,'select',undefined,'flow-select');select.id=id;select.setAttribute('aria-label',label);
 for(const item of items){const o=make(doc,'option',item.label);o.value=item.id;select.append(o);}select.value=selected;wrap.append(s,select);return {wrap,select};
}
export function mountPhotoMode({host,capture,onStatus=()=>{},getAspect,documentRef=globalThis.document,paintPreview=drawPhotoPreview,download=downloadPhoto}={}){
 const doc=documentRef;if(!doc||!host||typeof capture!=='function')return null;
 const session=new PhotoSession(capture),dialog=make(doc,'dialog',undefined,'photo-mode-dialog');dialog.id='photoModeDialog';dialog.setAttribute('aria-labelledby','photoModeTitle');
 const button=make(doc,'button','Fotoğraf','button subtle');button.id='photoModeBtn';button.type='button';button.setAttribute('aria-haspopup','dialog');host.append(button);
 const top=make(doc,'div',undefined,'dialog-head'),h=make(doc,'div'),label=make(doc,'p','3B ATÖLYE · FOTOĞRAF MODU','eyebrow'),title=make(doc,'h2','Atölye fotoğrafı');title.id='photoModeTitle';h.append(label,title);const exit=make(doc,'button','×','iconbutton');exit.id='photoClose';exit.type='button';exit.setAttribute('aria-label','Fotoğraf modunu kapat');top.append(h,exit);
 const intro=make(doc,'p','Gerçek 3B atölyeyi temiz kadrajla fotoğrafla. El, imleç, desen kılavuzu ve arayüz görünmez. Kâğıda aktarımından ve videodan bağımsızdır.','photo-description');
 const fields=make(doc,'div',undefined,'photo-mode-fields'),camera=addOptionSelect(doc,PHOTO_CAMERAS,'photoCamera','Kamera','current'),aspect=addOptionSelect(doc,PHOTO_ASPECTS,'photoAspect','Kadraj','native'),size=addOptionSelect(doc,PHOTO_SIZES,'photoSize','Boyut','2560');fields.append(camera.wrap,aspect.wrap,size.wrap);
 const dims=make(doc,'p',undefined,'photo-mode-dims');dims.id='photoDimensions';dims.setAttribute('aria-live','polite');
 const preview=make(doc,'div',undefined,'photo-preview'),placeholder=make(doc,'p','Önizleme oluştur dediğinde gerçek 3B görüntü burada açılır.','photo-placeholder'),canvas=make(doc,'canvas');canvas.id='photoPreview';canvas.hidden=true;canvas.setAttribute('aria-label','Atölye fotoğrafı önizlemesi');preview.append(placeholder,canvas);
 const status=make(doc,'p','Hazır.','photo-status');status.id='photoStatus';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const actions=make(doc,'div',undefined,'dialog-actions'),take=make(doc,'button','Önizleme oluştur','button primary'),save=make(doc,'button','PNG kaydet','button subtle'),cancel=make(doc,'button','İptal','button subtle');take.type=save.type=cancel.type='button';take.id='photoCapture';save.id='photoSave';cancel.id='photoCancel';save.disabled=true;cancel.hidden=true;actions.append(take,save,cancel);
 dialog.append(top,intro,fields,dims,preview,status,actions);doc.body.append(dialog);
 const css=make(doc,'style');css.id='photoModeStyles';css.textContent=`#photoModeDialog{width:min(850px,calc(100% - 24px));max-height:92dvh;overflow:auto}.photo-description,.photo-status,.photo-mode-dims{font-size:12px;line-height:1.5;color:var(--muted,#d4c7b6);margin:8px 0}.photo-mode-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.photo-field{display:grid;gap:5px;color:var(--ink,#e9e0ce);font-size:12px}.photo-field .flow-select{width:100%;min-width:0}.photo-preview{min-height:150px;display:grid;place-items:center;background:#0d1b20;border:1px solid var(--line,#594b38);border-radius:8px;padding:10px}.photo-preview canvas{display:block;max-width:100%;max-height:48vh;object-fit:contain;border-radius:4px}.photo-preview canvas[hidden],#photoModeDialog [hidden]{display:none!important}.photo-placeholder{margin:18px;text-align:center;font-size:12px;color:var(--muted,#c3bba8)}.photo-mode-dims{color:var(--gold,#e2b572)}#photoModeDialog .dialog-actions{gap:8px;flex-wrap:wrap}@media(max-width:550px){.photo-mode-fields{grid-template-columns:1fr;gap:5px}.photo-preview{min-height:100px}}`;
 if(!doc.getElementById(css.id))doc.head.append(css);
 let destroyed=false,drawing=false;
 const ratio=()=>{try{return typeof getAspect==='function'?getAspect():defaultAspect(doc);}catch{return 1.5;}};
 const raw=()=>({camera:camera.select.value,aspect:aspect.select.value,size:size.select.value});
 const showDims=()=>{const r=photoRequest(raw(),ratio());dims.textContent=r.width+' × '+r.height+' piksel · PNG';};
 function setStatus(text,relay=false){status.textContent=text;if(relay)try{onStatus(text);}catch{}}
 function clearPreview(){canvas.hidden=true;placeholder.hidden=false;canvas.width=1;canvas.height=1;save.disabled=true;}
 function busy(value){drawing=value;take.disabled=value;camera.select.disabled=aspect.select.disabled=size.select.disabled=value;save.disabled=value||!session.result||canvas.hidden;cancel.hidden=!value;}
 function reset(text='Hazır.'){session.cancel();clearPreview();busy(false);showDims();setStatus(text);}
 function open(){if(destroyed)return;if(dialog.open)return;reset('Kamera ve boyutu seç; önizlemeyi kendin başlat.');dialog.showModal();button.setAttribute('aria-expanded','true');}
 function close(){if(dialog.open)dialog.close();reset();button.setAttribute('aria-expanded','false');}
 async function makePhoto(){
  if(destroyed||drawing||!dialog.open)return {ok:false,cancelled:true};clearPreview();busy(true);setStatus('3B fotoğraf hazırlanıyor…');const result=await session.request(raw(),ratio());
  if(destroyed||!dialog.open)return result;if(result.cancelled){if(session.status==='idle'&&drawing){busy(false);setStatus('Fotoğraf iptal edildi.');}return result;}
  if(!result.ok){busy(false);setStatus(result.error||'Fotoğraf oluşturulamadı. Tekrar deneyebilirsin.',true);return result;}
  try{
   const shown=await paintPreview(result.blob,canvas,result.signal);
   if(!session.isCurrent(result.generation)||destroyed||!dialog.open)return cancelled();
   if(shown===false)throw new Error('Önizleme oluşturulamadı.');
   canvas.hidden=false;placeholder.hidden=true;busy(false);save.disabled=false;setStatus('Fotoğraf hazır · '+result.request.width+' × '+result.request.height+' · PNG',true);return result;
  }catch(err){if(!session.isCurrent(result.generation)||destroyed||!dialog.open)return cancelled();reset('Önizleme açılamadı. Tekrar deneyebilirsin.');setStatus(typeof err?.message==='string'?err.message.slice(0,160):'PNG önizleme hatası.',true);return {ok:false,error:status.textContent};}
 }
 function savePhoto(){if(destroyed||drawing||save.disabled||!session.result)return false;try{download(session.result.blob,photoFilename(session.result.request),{documentRef:doc});setStatus('Fotoğraf PNG olarak kaydedildi.',true);return true;}catch{setStatus('PNG indirilemedi. Yeniden kaydetmeyi dene.',true);return false;}}
 button.addEventListener('click',open);exit.addEventListener('click',close);dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.addEventListener('close',()=>{if(dialog.open)return;reset();button.setAttribute('aria-expanded','false');});
 take.addEventListener('click',()=>{void makePhoto();});save.addEventListener('click',savePhoto);cancel.addEventListener('click',()=>reset('Fotoğraf iptal edildi.'));for(const select of [camera.select,aspect.select,size.select])select.addEventListener('change',()=>reset('Ayarlar değişti. Yeni önizleme oluştur.'));
 showDims();button.setAttribute('aria-expanded','false');
 function destroy(){if(destroyed)return;destroyed=true;session.destroy();if(dialog.open)dialog.close();dialog.remove();button.remove();if(css.parentNode)css.remove();}
 return {open,close,destroy,dialog,button,session,capture:makePhoto,save:savePhoto,controls:{camera:camera.select,aspect:aspect.select,size:size.select,take,save,cancel,canvas,status,dims}};
}
