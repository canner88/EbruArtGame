export const PIGMENT_FAVORITES_KEY='ebru-pigment-favorites-v1';
export const FAVORITE_LIMIT=8;
export function normalizePigmentColor(value){
 return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value.trim())?value.trim().toLowerCase():null;
}
export function normalizeFavoriteName(value,hex){
 return (typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,48):'')||hex.toUpperCase();
}
export function normalizePigmentFavorites(value){
 if(!Array.isArray(value))return [];
 const seen=new Set(),result=[];
 for(const item of value){
  if(result.length>=FAVORITE_LIMIT)break;
  const hex=normalizePigmentColor(item?.hex);
  if(!hex||seen.has(hex))continue;
  seen.add(hex);result.push({hex,name:normalizeFavoriteName(item.name,hex)});
 }
 return result;
}
export function loadPigmentFavorites(storage){
 try {return normalizePigmentFavorites(JSON.parse((storage??globalThis.localStorage)?.getItem(PIGMENT_FAVORITES_KEY)||'[]'));}catch{return [];}
}
export function savePigmentFavorites(favorites,storage){
 try {const target=storage??globalThis.localStorage;if(!target)return false;target.setItem(PIGMENT_FAVORITES_KEY,JSON.stringify(normalizePigmentFavorites(favorites)));return true;}catch{return false;}
}
export function updatePigmentFavorites(favorites,action){
 const list=normalizePigmentFavorites(favorites),hex=normalizePigmentColor(action?.hex);
 if(!hex)return {list,ok:false,reason:'invalid'};
 const index=list.findIndex(item=>item.hex===hex);
 switch(action.type){
  case 'add':
   if(index>=0)return {list,ok:false,reason:'duplicate'};
   if(list.length>=FAVORITE_LIMIT)return {list,ok:false,reason:'full'};
   list.push({hex,name:normalizeFavoriteName(action.name,hex)});break;
  case 'rename':
   if(index<0)return {list,ok:false,reason:'missing'};
   list[index]={hex,name:normalizeFavoriteName(action.name,hex)};break;
  case 'remove':
   if(index<0)return {list,ok:false,reason:'missing'};
   list.splice(index,1);break;
  default:return {list,ok:false,reason:'invalid'};
 }
 return {list,ok:true};
}
const css=`.pigment-picker .pigment-row{display:flex;align-items:center;gap:8px;margin:8px 0;flex-wrap:wrap}.pigment-picker .pigment-chip{display:inline-block;width:21px;height:21px;flex:0 0 21px;border-radius:5px;border:1px solid #fff7;box-shadow:0 0 0 1px #0005}.pigment-picker .pigment-row button{margin:0;min-height:32px}.pigment-picker .pigment-row .pigment-name{flex:1 1 130px;min-width:0;overflow-wrap:anywhere;text-align:left}.pigment-picker input[type=text]{flex:1 1 100px;min-width:0;background:#0003;color:inherit;border:1px solid #fff4;border-radius:4px;padding:7px}.pigment-picker .pigment-active{font-variant-numeric:tabular-nums}.pigment-picker [aria-pressed=true]{outline:2px solid var(--accent,currentColor);outline-offset:2px}.pigment-picker button:focus-visible,.pigment-picker input:focus-visible{outline:2px solid currentColor;outline-offset:2px}.pigment-picker .pigment-local{margin-top:8px}.pigment-picker .pigment-label{display:block;margin-top:8px}.pigment-picker .pigment-favorite-list{display:grid;gap:4px}.pigment-picker .pigment-status{min-height:1.2em;color:inherit}`;
export function mountPigmentPicker({host,onPick=()=>{},onArm=()=>{},onStatus=()=>{},getColor=()=>null,storage}={}){
 if(!host)throw new TypeError('pigment picker host required');
 const doc=host.ownerDocument??document;
 function el(tag,attrs={},label=''){
  const node=doc.createElement(tag);
  for(const [key,value] of Object.entries(attrs)){if(key==='className')node.className=value;else node.setAttribute(key,value);}
  if(label)node.textContent=label;return node;
 }
 const root=el('details',{id:'pigmentPickerDetails',className:'section pigment-picker'});
 root.append(el('summary',{},'Renk damlalığı ve favoriler'));
 root.append(el('p',{className:'profile-note'},'Tekne yüzeyinden gerçek pigment rengini al, paletinde kullan. Favori renkler bu cihazda saklanır.'));
 const arm=el('button',{type:'button',id:'pigmentPickerArm',className:'button','aria-pressed':'false'},'Yüzeyden renk seç');
 const active=el('div',{className:'pigment-row'});
 const chip=el('span',{className:'pigment-chip','aria-hidden':'true'});
 const value=el('span',{className:'pigment-active'});
 active.append(chip,value,arm);root.append(active);
 root.append(el('label',{for:'pigmentFavoriteName',className:'pigment-label'},'Favori renk adı (isteğe bağlı)'));
 const input=el('input',{id:'pigmentFavoriteName',type:'text',maxlength:'48',placeholder:'Örn. Gece mavisi'});
 const add=el('button',{type:'button',id:'pigmentFavoriteAdd',className:'button subtle'},'Aktif rengi kaydet');
 const controls=el('div',{className:'pigment-row'});controls.append(input,add);root.append(controls);
 const count=el('p',{className:'profile-note pigment-local'});
 const listNode=el('div',{className:'pigment-favorite-list','aria-label':'Favori renkler'});
 const status=el('div',{className:'profile-note pigment-status',role:'status','aria-live':'polite'});
 root.append(count,listNode,status);
 if(!doc.getElementById('pigmentPickerStyle')){
  const style=el('style',{id:'pigmentPickerStyle'});style.textContent=css;doc.head.append(style);
 }
 let favorites=loadPigmentFavorites(storage),armed=false,destroyed=false,editing=null;
 const old=host.querySelector('#pigmentPickerDetails');
 if(old)old.replaceWith(root);else host.append(root);
 function announce(message){status.textContent=message;onStatus(message);}
 function refresh(){
  const hex=normalizePigmentColor(getColor());
  chip.style.backgroundColor=hex||'transparent';
  value.textContent=hex?('Aktif: '+hex.toUpperCase()):'Aktif renk yok';
  add.disabled=!hex||favorites.length>=FAVORITE_LIMIT||favorites.some(item=>item.hex===hex);
  add.title=!hex?'Geçerli renk yok':favorites.some(item=>item.hex===hex)?'Bu renk zaten kayıtlı':favorites.length>=FAVORITE_LIMIT?'8 favori sınırı dolu':'Aktif rengi cihazda sakla';
 }
 function setArmed(next){
  if(destroyed||armed===next)return false;
  armed=next;arm.setAttribute('aria-pressed',String(armed));
  arm.textContent=armed?'Renk seçimini iptal et':'Yüzeyden renk seç';
  onArm(armed);return true;
 }
 function cancel(){const changed=setArmed(false);if(changed)announce('Renk seçimi iptal edildi.');return changed;}
 function accept(hex){
  if(destroyed||!armed)return false;
  const color=normalizePigmentColor(hex);
  if(!color){announce('Geçerli pigment okunamadı. Başka bir yüzey noktası seç.');return false;}
  setArmed(false);onPick(color);refresh();announce('Yüzey rengi seçildi: '+color.toUpperCase());return true;
 }
 function persist(action,message){
  const result=updatePigmentFavorites(favorites,action);
  if(!result.ok){announce({full:'8 favori sınırı dolu.',duplicate:'Bu renk zaten kayıtlı.',missing:'Favori bulunamadı.'}[result.reason]||'Geçerli renk bulunamadı.');return false;}
  favorites=result.list;
  const saved=savePigmentFavorites(favorites,storage);
  render();announce(saved?message:message+' Cihaz depolaması kullanılamıyor; yalnızca bu oturumda geçerli.');return true;
 }
 function render(){
  count.textContent=favorites.length+' / '+FAVORITE_LIMIT+' favori renk';listNode.replaceChildren();
  for(const favorite of favorites){
   const row=el('div',{className:'pigment-row'});
   if(editing===favorite.hex){
    const edit=el('input',{type:'text',maxlength:'48','aria-label':favorite.hex.toUpperCase()+' yeni renk adı'});edit.value=favorite.name;
    const done=el('button',{type:'button',className:'button subtle'},'Kaydet');
    const back=el('button',{type:'button',className:'button subtle'},'Vazgeç');
    const submit=()=>{editing=null;persist({type:'rename',hex:favorite.hex,name:edit.value},'Favori adı değiştirildi.');};
    done.addEventListener('click',submit);back.addEventListener('click',()=>{editing=null;render();});
    edit.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();submit();}if(event.key==='Escape'){event.stopPropagation();editing=null;render();}});
    row.append(edit,done,back);listNode.append(row);edit.focus();continue;
   }
   const swatch=el('span',{className:'pigment-chip','aria-hidden':'true'});swatch.style.backgroundColor=favorite.hex;
   const select=el('button',{type:'button',className:'button subtle pigment-name','aria-label':favorite.name+' '+favorite.hex.toUpperCase()+' rengini seç'},favorite.name+' · '+favorite.hex.toUpperCase());
   const rename=el('button',{type:'button',className:'button subtle','aria-label':favorite.name+' adını değiştir'},'Ad');
   const remove=el('button',{type:'button',className:'button subtle','aria-label':favorite.name+' favorisini kaldır'},'Kaldır');
   select.addEventListener('click',()=>{setArmed(false);onPick(favorite.hex);refresh();announce('Favori renk seçildi: '+favorite.name);});
   rename.addEventListener('click',()=>{editing=favorite.hex;render();});
   remove.addEventListener('click',()=>persist({type:'remove',hex:favorite.hex},'Favori kaldırıldı.'));
   row.append(swatch,select,rename,remove);listNode.append(row);
  }
  refresh();
 }
 arm.addEventListener('click',()=>{if(armed){cancel();return;}setArmed(true);announce('Tekne yüzeyinde bir noktayı seç. İptal: Esc.');});
 add.addEventListener('click',()=>{if(persist({type:'add',hex:getColor(),name:input.value},'Aktif renk favorilere eklendi.'))input.value='';});
 input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();if(!add.disabled)add.click();}});
 const handleEscape=event=>{if(event.key==='Escape'&&armed)cancel();};doc.addEventListener('keydown',handleEscape);
 render();
 return {root,get armed(){return armed;},accept,cancel,refresh,destroy(){if(destroyed)return;setArmed(false);destroyed=true;doc.removeEventListener('keydown',handleEscape);root.remove();}};
}
