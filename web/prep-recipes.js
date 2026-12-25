import {normalizePrep} from './prep.js';
import {THEME_KEYS} from './themes.js';
const KEY='ebru-prep-recipes-v1',LIMIT=30;
const cleanName=v=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,'').replace(/\s+/g,' ').trim().slice(0,48):'';
const keyOf=v=>v.toLocaleLowerCase('tr');
const validTheme=v=>THEME_KEYS.includes(v)?v:'osmanli';
function record(raw){
 if(!raw||typeof raw!=='object'||!raw.recipe||typeof raw.recipe!=='object')return null;
 const name=cleanName(raw.name),theme=validTheme(raw.theme);if(!name)return null;
 return {name,theme,recipe:normalizePrep(raw.recipe,theme),savedAt:Number.isFinite(raw.savedAt)?raw.savedAt:0};
}
export class PreparationRecipes{
 constructor(storage){this.storage=storage;this.items=[];try{const data=JSON.parse(storage?.getItem(KEY)||'[]');if(Array.isArray(data)){for(const raw of data.slice(0,LIMIT)){const r=record(raw);if(r&&!this.items.some(x=>keyOf(x.name)===keyOf(r.name)))this.items.push(r);}}}catch{}}
 list(){return this.items.map(r=>({...r,recipe:normalizePrep(r.recipe,r.theme)}));}
 load(name){const found=this.items.find(x=>keyOf(x.name)===keyOf(cleanName(name)));return found?{...found,recipe:normalizePrep(found.recipe,found.theme)}:null;}
 save(name,theme,recipe){
   name=cleanName(name);if(!name)return {ok:false,message:'Reçeteye bir isim yaz.'};
   const r=record({name,theme,recipe,savedAt:Date.now()});if(!r)return {ok:false,message:'Geçersiz reçete.'};
   const index=this.items.findIndex(x=>keyOf(x.name)===keyOf(name)),next=this.items.slice();
   if(index>=0)next.splice(index,1);else if(next.length>=LIMIT)return {ok:false,message:'30 reçete sınırı doldu.'};
   next.unshift(r);return this.commit(next,index>=0?'Reçete güncellendi.':'Reçete saklandı.',r);
 }
 remove(name){const next=this.items.filter(x=>keyOf(x.name)!==keyOf(cleanName(name)));if(next.length===this.items.length)return {ok:false,message:'Reçete bulunamadı.'};return this.commit(next,'Reçete silindi.');}
 commit(next,message,recipe){try{if(!this.storage)throw Error();this.storage.setItem(KEY,JSON.stringify(next));this.items=next;return {ok:true,message,recipe};}catch{return {ok:false,message:'Yerel kayıt yapılamadı; önceki reçeteler korunuyor.'};}}
}
