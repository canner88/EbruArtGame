import {THEME_KEYS} from './themes.js';
import {filmTraits,surfaceMotion} from './film-flow.js';
import {regionalPhysics} from './regional-physics.js';

export const FLOW_PROFILE_KEY='ebru-named-flow-profiles-v1';
export const FLOW_PROFILE_LIMIT=30;
export const FLOW_SETTING_KEYS=Object.freeze(['fluidity','eddy','tension','wave','mix','kitre','od']);
export const FLOW_SETTING_LABELS=Object.freeze({fluidity:'Akışkanlık / atalet',eddy:'Girdap gücü',tension:'Yüzey gerilimi',wave:'Dalga hassasiyeti',mix:'Renk karışımı',kitre:'Kitre / kıvam',od:'Öd / yayılma'});
const cleanName=v=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,'').replace(/\s+/g,' ').trim().slice(0,48):'';
const keyOf=v=>cleanName(v).toLocaleLowerCase('tr');
const validTheme=v=>THEME_KEYS.includes(v);
const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,90}$/.test(v);
const scalar=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1;
const cloneRecord=r=>r?{...r,settings:{...r.settings}}:null;
export function validateFlowSettings(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!FLOW_SETTING_KEYS.every(k=>Object.hasOwn(raw,k)&&scalar(raw[k])))return null;
 return Object.fromEntries(FLOW_SETTING_KEYS.map(k=>[k,raw[k]]));
}
function stableId(theme,name){
 let h=2166136261;
 for(const c of theme+'\u0000'+keyOf(name)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}
 return 'legacy-'+theme+'-'+(h>>>0).toString(36);
}
function readRecord(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const theme=raw.theme,name=cleanName(raw.name);
 if(!validTheme(theme)||!name)return null;
 // Legacy unversioned record shapes were tolerated in development: either a
 // flat scalar record or {physics:{...}, mix,kitre,od}. Never infer absent values.
 const candidate=raw.settings??(raw.physics?{...raw.physics,mix:raw.mix,kitre:raw.kitre,od:raw.od}:raw);
 const settings=validateFlowSettings(candidate);if(!settings)return null;
 const id=raw.id===undefined?stableId(theme,name):raw.id;
 if(!validId(id))return null;
 return {id,theme,name,settings,savedAt:typeof raw.savedAt==='number'&&Number.isFinite(raw.savedAt)&&raw.savedAt>=0?raw.savedAt:0};
}
export class PhysicsProfileBook{
 constructor(storage){
  this.storage=storage;this.items=[];this.readError=false;
  try{
   if(!storage){this.readError=true;return;}
   const text=storage.getItem(FLOW_PROFILE_KEY);if(text===null||text===undefined||text==='')return;
   // Named profiles never import/overwrite the old global physics preset.
   if(typeof text!=='string'||text.length>200000){this.readError=true;return;}
   const data=JSON.parse(text);
   const records=Array.isArray(data)?data:data&&data.version===1&&Array.isArray(data.profiles)?data.profiles:null;
   if(!records){this.readError=true;return;}
   for(const raw of records.slice(0,300)){
    const r=readRecord(raw);if(!r||this.items.some(x=>x.id===r.id||(x.theme===r.theme&&keyOf(x.name)===keyOf(r.name))))continue;
    this.items.push(r);if(this.items.length>=FLOW_PROFILE_LIMIT)break;
   }
  }catch{this.readError=true;}
 }
 list(theme){return this.items.filter(x=>theme===undefined||x.theme===theme).map(cloneRecord);}
 load(id,theme){return cloneRecord(this.items.find(x=>x.id===id&&(theme===undefined||x.theme===theme)));}
 save(name,theme,raw){
  name=cleanName(name);const settings=validateFlowSettings(raw);
  if(!validTheme(theme)||!name||!settings)return {ok:false,code:'invalid',message:'Geçerli bir atölye, profil adı ve yedi fizik değeri gerekli.'};
  if(this.items.some(x=>x.theme===theme&&keyOf(x.name)===keyOf(name)))return {ok:false,code:'duplicate',message:'Bu atölyede aynı isim var. Güncellemek için profili seç ve Güncelle düğmesine bas.'};
  if(this.items.length>=FLOW_PROFILE_LIMIT)return {ok:false,code:'limit',message:'Toplam 30 profil sınırı doldu. Yeni profil için bir eski profili sil.'};
  let id=stableId(theme,name)+'-'+Date.now().toString(36),i=0;while(this.items.some(x=>x.id===id))id=stableId(theme,name)+'-'+Date.now().toString(36)+'-'+(++i);
  const r={id,name,theme,settings,savedAt:Date.now()};return this.commit([r,...this.items],r,'Akışkanlık profili kaydedildi.');
 }
 overwrite(id,theme,raw){
  const current=validTheme(theme)?this.load(id,theme):null,settings=validateFlowSettings(raw);
  if(!current||!settings)return {ok:false,code:'invalid',message:'Güncellenecek profil veya anlık fizik değerleri geçersiz.'};
  const r={...current,settings,savedAt:Date.now()};return this.commit(this.items.map(x=>x.id===id?r:x),r,'Seçili profil anlık ayarlarla güncellendi.');
 }
 rename(id,theme,name){
  const current=validTheme(theme)?this.load(id,theme):null;name=cleanName(name);
  if(!current||!name)return {ok:false,code:'invalid',message:'Bir profil seç ve geçerli yeni bir ad yaz.'};
  if(this.items.some(x=>x.theme===theme&&x.id!==id&&keyOf(x.name)===keyOf(name)))return {ok:false,code:'duplicate',message:'Bu atölyede yeni isim zaten var.'};
  const r={...current,name,savedAt:Date.now()};return this.commit(this.items.map(x=>x.id===id?r:x),r,'Profil adı değiştirildi; değerler korundu.');
 }
 remove(id,theme){
  if(!validTheme(theme)||!this.load(id,theme))return {ok:false,code:'invalid',message:'Bu atölyede seçili profil bulunamadı.'};
  return this.commit(this.items.filter(x=>x.id!==id),null,'Seçili profil silindi.');
 }
 commit(next,record,message){
  if(this.readError)return {ok:false,code:'storage',message:'Profil kasası okunamadı; mevcut kayıtların üzerine yazılmadı.'};
  try{this.storage.setItem(FLOW_PROFILE_KEY,JSON.stringify({version:1,profiles:next}));this.items=next;return {ok:true,profile:cloneRecord(record),message};}
  catch{return {ok:false,code:'storage',message:'Yerel kayıt yapılamadı; önceki profiller korundu.'};}
 }
}
export function describeFlowSettings(raw,theme){
 const p=validateFlowSettings(raw);if(!p||!validTheme(theme))return null;
 const film=filmTraits(p),motion=regionalPhysics(theme,surfaceMotion({kitre:p.kitre,od:p.od},p.mix,p));
 return {...motion,spread:film.spread,waveGain:film.waveGain,swirlGain:film.swirlGain,growthTime:film.growthTime};
}
export function compareFlowSettings(a,b,live,theme){
 const A=validateFlowSettings(a),B=validateFlowSettings(b),L=validateFlowSettings(live);
 if(!A||!B||!L||!validTheme(theme))return null;
 const rows=FLOW_SETTING_KEYS.map(k=>({key:k,label:FLOW_SETTING_LABELS[k],a:A[k],b:B[k],live:L[k],difference:B[k]-A[k]}));
 const derived=[describeFlowSettings(A,theme),describeFlowSettings(B,theme),describeFlowSettings(L,theme)];
 return {rows,derived,theme};
}
