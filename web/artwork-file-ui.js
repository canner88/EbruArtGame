import {ARTWORK_MAX_BYTES,ARTWORK_MIME,encodeArtworkFile,decodeArtworkFile,artworkFileName} from './artwork-file.js';
import {THEMES} from './themes.js';
const CSS=`
.artwork-file-dialog{border:1px solid #b09b6b80;border-radius:12px;padding:18px;width:min(660px,calc(100vw - 24px));max-height:93dvh;overflow:auto;color:#eee0c7;background:#152b30;box-shadow:0 18px 64px #000a}.artwork-file-dialog::backdrop{background:#061316c4;backdrop-filter:blur(3px)}.artwork-file-dialog [hidden]{display:none!important}.artwork-file-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.artwork-file-head p{font-size:10px;letter-spacing:.12em;color:#d8bc84;margin:0}.artwork-file-head h2{font:400 24px Georgia,serif;margin:6px 0 12px}.artwork-file-dialog button{font:inherit;font-size:13px;border:1px solid #bfa16a8a;border-radius:6px;padding:8px 11px;cursor:pointer;color:#eedcbe;background:#244047}.artwork-file-dialog button:disabled{opacity:.45;cursor:not-allowed}.artwork-file-dialog .artwork-file-close{font-size:22px;padding:0 10px}.artwork-file-box{border:1px solid #ffffff24;background:#ffffff04;border-radius:7px;padding:10px;display:grid;gap:7px;margin-top:8px}.artwork-file-box h3{font-size:14px;margin:0}.artwork-file-box p,.artwork-file-box label{font-size:12px;color:#d5c8ae;line-height:1.5;margin:0}.artwork-file-box input[type=file]{color:#d8c9af;font:inherit;font-size:12px;max-width:100%}.artwork-file-box input[type=file]::file-selector-button{color:#e8d5ab;background:#243b40;border:1px solid #bfa16a77;padding:7px;border-radius:4px;cursor:pointer}.artwork-file-preview{display:grid;gap:8px;grid-template-columns:minmax(120px,1fr) minmax(140px,1fr)}.artwork-file-preview canvas{width:100%;height:auto;background:#0e1f22;border:1px solid #d7b77a66;border-radius:5px;align-self:start}.artwork-file-preview dl{font-size:11px;margin:0;display:grid;grid-template-columns:auto 1fr;gap:5px 8px;align-content:start}.artwork-file-preview dt{color:#b4c1ba}.artwork-file-preview dd{margin:0;color:#f1dfbd}.artwork-file-confirm{background:#d8b779!important;color:#14242a!important;font-weight:700}.artwork-file-warning{color:#edc485!important;background:#c8913c16;padding:7px;border-radius:4px}.artwork-file-status{font-size:12px;color:#dfbd82;min-height:19px;margin:6px 0 0}.artwork-file-dialog button:focus-visible,.artwork-file-dialog input:focus-visible{outline:2px solid #e1bf80;outline-offset:2px}@media(max-width:520px){.artwork-file-preview{grid-template-columns:1fr}.artwork-file-dialog{padding:10px}}`;
const MODES={career:'Kariyer',lesson:'Ders',free:'Serbest'};
const TOOLS={drop:'Damlalık',spray:'Fırça',needle:'Biz',comb:'Tarak',swirl:'Helezon',air:'Kamış pipet',dispersant:'Şeffaf dispersan'};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
function previewPixels(draft,canvas){const scale=Math.min(1,420/draft.width,300/draft.height),w=Math.max(1,Math.round(draft.width*scale)),h=Math.max(1,Math.round(draft.height*scale)),data=new Uint8ClampedArray(w*h*4);canvas.width=w;canvas.height=h;
 for(let y=0;y<h;y++){const sy=Math.min(draft.height-1,Math.floor((y+.5)*draft.height/h));for(let x=0;x<w;x++){const sx=Math.min(draft.width-1,Math.floor((x+.5)*draft.width/w)),si=(sy*draft.width+sx)*4,di=(y*w+x)*4;data[di]=draft.pixels[si];data[di+1]=draft.pixels[si+1];data[di+2]=draft.pixels[si+2];data[di+3]=draft.pixels[si+3];}}
 const context=canvas.getContext('2d');if(!context)throw Error('Eser önizlemesi açılamadı.');context.putImageData(new ImageData(data,w,h),0,0);
}
export function downloadArtworkFile(draft,{date=new Date(),documentRef=document,urlAPI=URL}={}){
 const blob=new Blob([encodeArtworkFile(draft)],{type:ARTWORK_MIME}),name=artworkFileName(draft,date),url=urlAPI.createObjectURL(blob);
 const link=documentRef.createElement('a');link.href=url;link.download=name;link.style.display='none';
 try{documentRef.body.append(link);link.click();return {name,size:blob.size};}finally{link.remove();setTimeout(()=>urlAPI.revokeObjectURL(url),1000);}
}
export function mountArtworkFile({getDraft,onImport,onStatus,host,download=downloadArtworkFile}={}){
 if(typeof getDraft!=='function'||typeof onImport!=='function')throw new TypeError('Eser dosyası için kaydetme ve içe aktarma işlevleri gerekiyor.');
 let modal=null,closeModal=null,button=null;
 const notify=message=>{try{onStatus?.(message);}catch(error){console.warn('Eser dosyası durumu',error);}};
 if(host){button=el('button','button artwork-file-btn','Eser dosyası (.ebru)');button.id='artworkFileBtn';button.type='button';button.addEventListener('click',()=>open());host.append(button);}
 function open(){
  if(modal?.open)return modal;
  const dialog=el('dialog','artwork-file-dialog');dialog.setAttribute('aria-label','Taşınabilir eser dosyası');const style=el('style');style.textContent=CSS;dialog.append(style);
  const header=el('div','artwork-file-head'),title=el('div'),closeButton=el('button','artwork-file-close','×');closeButton.type='button';closeButton.setAttribute('aria-label','Eser dosyası penceresini kapat');title.append(el('p','','YEREL PROJE DOSYASI'),el('h2','','Eserini taşı'));header.append(title,closeButton);
  const exp=el('section','artwork-file-box'),exportButton=el('button','artwork-file-export','Aktif eseri .ebru olarak dışa aktar');exportButton.type='button';exp.append(el('h3','','Eseri kaydet'),el('p','','Teknedeki gerçek RGBA pikselleri, kültür, mod ve çizim ayarları kayıpsız kaydedilir. Oyun puanı, profil, hesap bilgisi ve başka taslaklar bu dosyaya girmez.'),exportButton);
  const imp=el('section','artwork-file-box'),label=el('label','','Yerel .ebru dosyasını seç'),input=el('input','artwork-file-input');input.type='file';input.accept='.ebru,'+ARTWORK_MIME;label.append(input);
  const preview=el('div','artwork-file-preview'),canvas=el('canvas','artwork-file-thumbnail'),meta=el('dl','');canvas.setAttribute('aria-label','İçe aktarılacak gerçek eser önizlemesi');preview.append(canvas,meta);preview.hidden=true;
  const warning=el('p','artwork-file-warning','');warning.hidden=true;const confirm=el('button','artwork-file-confirm','Önizlenen eseri aktar ve hedef taslağı değiştir');confirm.type='button';confirm.disabled=true;
  imp.append(el('h3','','Eseri içe aktar'),label,preview,warning,confirm);
  const status=el('p','artwork-file-status','Dosya seçilmeden hiçbir taslak değişmez.');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  dialog.append(header,exp,imp,status);document.body.append(dialog);modal=dialog;
  let candidate=null,generation=0,closed=false,reading=false,exporting=false,importing=false;
  function sync(){exportButton.disabled=exporting||importing;input.disabled=importing;confirm.disabled=!candidate||reading||importing||exporting;closeButton.disabled=importing;}
  function message(text){if(!closed)status.textContent=text;notify(text);}
  function dispose(force=false){if(closed||importing&&!force)return false;closed=true;generation++;candidate=null;try{if(dialog.open)dialog.close();}finally{dialog.remove();if(modal===dialog){modal=null;closeModal=null;}}return true;}
  closeModal=()=>dispose();closeButton.addEventListener('click',()=>dispose());dialog.addEventListener('cancel',e=>{e.preventDefault();dispose();});dialog.addEventListener('close',()=>{if(!closed)dispose(true);});
  function showCandidate(draft,file){previewPixels(draft,canvas);meta.replaceChildren();
   const rows=[['Dosya',String(file.name??'eser.ebru').slice(0,96)],['Kültür',THEMES[draft.theme]?.name??draft.theme],['Mod',MODES[draft.mode]],['Çözünürlük',draft.width+' × '+draft.height],['Araç',TOOLS[draft.tool]],['Renk',draft.color],['Kitre / öd',Math.round(draft.kitre*100)+'% / '+Math.round(draft.od*100)+'%'],['Dosya boyutu',(file.size/1024/1024).toFixed(2)+' MB']];
   for(const [term,value] of rows)meta.append(el('dt','',term),el('dd','',value));warning.textContent='Onaylarsan '+(THEMES[draft.theme]?.name??draft.theme)+' · '+MODES[draft.mode]+' hedef taslağındaki eser değiştirilecek. Mevcut eseri korumak için önce o atölyede dışa aktar. Çözünürlük farklıysa oyun yeni boyuta ölçekleyebilir.';preview.hidden=false;warning.hidden=false;}
  input.addEventListener('change',async()=>{
   if(closed||importing)return;const file=input.files?.[0],token=++generation;candidate=null;preview.hidden=true;warning.hidden=true;reading=false;sync();
   if(!file){message('Dosya seçilmedi. Hiçbir eser değiştirilmedi.');return;}
   if(!Number.isFinite(file.size)||file.size<24||file.size>ARTWORK_MAX_BYTES){message('Geçersiz dosya boyutu. Desteklenen en büyük eser 2880 × 1920.');input.value='';return;}
   reading=true;sync();status.textContent='Dosya doğrulanıyor…';
   try{const bytes=await file.arrayBuffer();if(closed||token!==generation)return;const draft=decodeArtworkFile(bytes);showCandidate(draft,file);candidate=draft;message('Dosya doğrulandı. İçe aktarmak için açıkça onayla.');}
   catch(error){if(!closed&&token===generation){candidate=null;preview.hidden=true;warning.hidden=true;message(String(error?.message??'Dosya okunamadı.')+' Eser değiştirilmedi.');input.value='';}}
   finally{if(!closed&&token===generation){reading=false;sync();}}
  });
  exportButton.addEventListener('click',async()=>{if(closed||exporting||importing)return;exporting=true;sync();status.textContent='Eser dosyası hazırlanıyor…';
   try{const draft=await getDraft();if(closed)return;const result=await download(draft);if(!closed)message((result?.name??'.ebru dosyası')+' dışa aktarıldı.');}
   catch(error){if(!closed)message(String(error?.message??'Eser dışa aktarılamadı.'));}
   finally{if(!closed){exporting=false;sync();}}
  });
  confirm.addEventListener('click',async()=>{if(closed||importing||reading||exporting||!candidate)return;const draft=candidate;importing=true;sync();status.textContent='Eser içe aktarılıyor…';
   try{const result=await onImport(draft);if(result===false){if(!closed)message('İçe aktarma tamamlanmadı; yeni bir dosya seçebilir veya tekrar deneyebilirsin.');return;}message('Eser dosyası içe aktarıldı.');importing=false;dispose(true);}
   catch(error){if(!closed)message(String(error?.message??'Eser içe aktarılamadı.'));}
   finally{importing=false;if(!closed)sync();}
  });
  try{dialog.showModal();sync();exportButton.focus();}catch(error){dispose(true);throw error;}return dialog;
 }
 return {open,close:()=>closeModal?.()??false,button};
}
