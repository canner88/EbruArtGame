import { THEMES } from './themes.js';
import { hexRgb } from './engine.js';
import { normalizeMarket,buyProduct,marketStock } from './shop.js';
export const DEFAULT_STATE={coins:120,reputation:0,completed:0,cycle:{},toolLevel:0,trayLevel:0,gallery:[]};
const names={osmanli:['Nakkaş Kemal','Sahaf Leyla','Hat ustası Mahir'],iran:['Zehra','Ramin','Mina'],cin:['Lin','Mei','Jian'],japon:['Aiko','Haru','Ren'],hint:['Nila','Ravi','Mira'],arabic:['Layla','Samir','Noura'],italya:['Luca','Sofia','Giulia'],meksika:['Marisol','Diego','Lucía'],afrika:['Ama','Kofi','Abena'],amerika:['Maya','Jordan','Alex']};
const briefs={
 osmanli:[['kit','Çırak için ilk battal','İki renkten 3–4 halka bırak; tek bir ince biz çekişiyle kıvrım oluştur.'],['flower','Sahaf için çiçekli kapak','Halkaları yakın tut, renkleri dengele ve yaprak gibi çek.'],['ribbon','Hat levhası için damar','Yanyana renkler bırak ve tarakla düzenli damarlar oluştur.']],
 iran:[['cloud','Albüm için bulutlar','Yumuşak kıvrımlı iki renk alanı oluştur, kenarı sakin tut.']],
 cin:[['ink','Mürekkep ve boşluk','İki renk adası ve ince iz; boş alanı koru.']],
 japon:[['rings','Halka çalışması','Renk ve dispersanla farklı çaplarda halkalar, sonra hafifçe biçim ver.']],
 hint:[['ribbon','Mermer desenli sayfa','İki rengi damar gibi birleştir; yumuşak çekişler yap.']],
 arabic:[['flower','Simetrik bezeme','Bir merkez etrafında iki kontrast renk ve tekrarlı kıvrımlar.']],
 italya:[['rings','Cam damarları','İki komşu renk, ince spiral ve saydam görünümlü kıvrımlar.']],
 meksika:[['flower','Renk şenliği','İki güçlü rengi serp, geniş ritmik yelpaze hareketi yap.']],
 afrika:[['ribbon','Dokuma ritmi','Farklı renk adalarını şeritler halinde biçimlendir.']],
 amerika:[['cloud','Modern akış','İki renk alanını geniş ama kontrollü jestlerle iç içe geçir.']]
};
export function makeOrder(key,cycle=0){const t=THEMES[key],p=t.palette,a=(cycle*2+1)%p.length,b=(a+2)%p.length,choices=briefs[key],spec=choices[cycle%choices.length];return {key:key+'-'+cycle,cycle,customer:names[key][cycle%3],theme:key,colors:[p[a],p[b]],min:52,reward:85+Math.min(140,cycle*15),brief:{style:spec[0],title:spec[1],instruction:spec[2]},title:spec[1],...(cycle>=6?{criteriaMin:{color:4,composition:4,technique:4,detail:4,print:4},overallMin:75}:cycle>=3?{criteriaMin:{composition:3,technique:3,detail:3,print:4},overallMin:65}:{})};}
export function scoreArt(pixels,order){
 const c=order.colors.map(x=>hexRgb(x[1])),counts=[0,0];let total=0;const step=4*11;
 for(let i=0;i<pixels.length;i+=step){const r=pixels[i],g=pixels[i+1],b=pixels[i+2];const d=c.map(v=>(r-v[0])**2+(g-v[1])**2+(b-v[2])**2);const min=Math.min(...d);if(min<42*42){counts[d[0]<d[1]?0:1]++;}total++;}
 const ratios=counts.map(x=>x/Math.max(1,total));const each=ratios.map(r=>Math.min(1,r/.16));const score=Math.round((each[0]+each[1])*45+Math.min(10,(ratios[0]+ratios[1])*25));return {score,ratios};}
function copy(v){return JSON.parse(JSON.stringify(v));}
export class Workshop{
 constructor(state=null){this.state={...copy(DEFAULT_STATE),...(state&&typeof state==='object'&&!Array.isArray(state)?state:{})};for(const k of ['coins','reputation','completed'])this.state[k]=Number.isFinite(Number(this.state[k]))?Math.max(0,Math.min(1e9,Math.floor(Number(this.state[k])))):DEFAULT_STATE[k];for(const k of ['toolLevel','trayLevel'])this.state[k]=Number(this.state[k])>0?1:0;this.state.cycle=Object.fromEntries(Object.keys(THEMES).map(k=>[k,Number.isFinite(Number(state?.cycle?.[k]))?Math.max(0,Math.min(100000,Math.floor(Number(state.cycle[k])))):0]));this.state.gallery=Array.isArray(state?.gallery)?state.gallery.filter(x=>x&&typeof x==='object'&&typeof x.title==='string'&&Object.hasOwn(THEMES,x.theme)).slice(0,30):[];this.state.market=normalizeMarket(state?.market,!!this.state.trayLevel,!!this.state.toolLevel);}
 order(key){return makeOrder(key,this.state.cycle[key]||0);}
 deliver(key,pixels,worked,evaluation){const order=this.order(key);if(!evaluation?.eligible||evaluation.orderKey!==order.key||worked<4||!Number.isFinite(evaluation.score))return {ok:false,score:0,reason:evaluation?.reason??'Önce kendi eserinizi değerlendirip sipariş hedeflerini tamamlayın.'};const result={score:Math.min(100,Math.max(0,evaluation.colorScore??0)),ratios:evaluation.ratios};const gain=Math.round(order.reward*(.7+evaluation.score/100*.3));this.state.coins+=gain;this.state.completed++;this.state.reputation+=Math.max(1,Math.round(result.score/20));this.state.cycle[key]=(this.state.cycle[key]||0)+1;return {...result,ok:true,gain,reason:'Sipariş tamamlandı.'};}
 upgrade(key){if(key!=='tray'&&key!=='tool')return {ok:false,reason:'Geçersiz atölye geliştirmesi.'};if(key==='tray'){if(marketStock(this.state,'tray-brass')>0)return {ok:false,reason:'Bu tekne zaten çantanda.'};const result=buyProduct(this.state,'tray-brass');if(result.ok)this.state.trayLevel=1;return result;}if(key==='tool'){if(marketStock(this.state,'comb-fine')>0)return {ok:false,reason:'Bu tarak zaten çantanda.'};const result=buyProduct(this.state,'comb-fine');if(result.ok)this.state.toolLevel=1;return result;}const price=key==='tool'?75:95;const prop=key==='tool'?'toolLevel':'trayLevel';if(this.state[prop]>=1)return {ok:false,reason:'Bu geliştirme zaten alındı.'};if(this.state.coins<price)return {ok:false,reason:'Yeterli atölye puanın yok.'};this.state.coins-=price;this.state[prop]=1;return {ok:true,reason:key==='tool'?'Usta tarağı atölyene eklendi.':'Pirinç kaplamalı tekne atölyene eklendi.'};}
 addArt(theme,thumb,meta={}){const entry={id:'art-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),theme,title:THEMES[theme].subtitle+' · Eser '+(Date.now()%100000),thumb,date:new Date().toLocaleDateString('tr-TR'),fingerprint:meta.fingerprint??null,score:meta.score??null,paper:meta.paper??null,orderKey:meta.orderKey??null};this.state.gallery.unshift(entry);this.state.gallery=this.state.gallery.slice(0,30);return entry;}
}
export function loadWorkshop(){try{return new Workshop(JSON.parse(localStorage.getItem('ebru-atlas-workshop-v1')||'null'));}catch{return new Workshop();}}
export function saveWorkshop(w){try{localStorage.setItem('ebru-atlas-workshop-v1',JSON.stringify(w.state));return true;}catch{return false;}}
