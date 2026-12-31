// Fictional, deterministic workshop progression; no real currency or external service.
export const CAREER_R7_ORDERS=Object.freeze([
 {id:'battal',title:'Çırak · renk dengesi',level:1,desc:'En az 6 damla, 3 pigment, 12% gerçek pigment örtüsü; 3 farklı manuel renk.',drops:6,colors:3,coverage:.12,manualColors:3,kind:null,xp:110,coins:24},
 {id:'tarak',title:'Çırak · taraklı',level:1,desc:'En az 6 damla, 3 renk, gerçek tarak işlemi ve manuel tarak izi.',drops:6,colors:3,coverage:.16,manualColors:3,kind:'comb',xp:130,coins:30},
 {id:'hatip',title:'Kalfa · biz ustalığı',level:4,desc:'En az 10 damla, 3 renk, 2 biz işlemi ve manuel biz çekişi.',drops:10,colors:3,coverage:.20,manualColors:3,kind:'swirl',xp:160,coins:45},
 {id:'sal',title:'Kalfa · akış çalışması',level:6,desc:'En az 10 damla, 4 renk ve 2 akış/çekiş işlemi; manuel tarak veya biz.',drops:10,colors:4,coverage:.28,manualColors:3,kind:'flow',xp:190,coins:55},
 {id:'usta',title:'Usta · kâğıda aktarım',level:10,desc:'En az 12 damla, 4 pigment, 3 farklı işlem ile rehberli baskı aşamasını tamamla.',drops:12,colors:4,coverage:.32,manualColors:3,kind:'print',xp:230,coins:70},
]);
const CAREER_R7_ITEMS=Object.freeze([
 {id:'fine',name:'İnce usta bizi',price:45,minLevel:2,settings:{tool:'swirl',radius:3,force:3},description:'Sonraki biz çekişinde dar iz ve düşük kuvvet.'},
 {id:'comb',name:'Hassas tarak ayarı',price:70,minLevel:4,settings:{tool:'comb',radius:5,force:4},description:'Sonraki tarak izinde dar aralık ve dengeli çekiş.'},
 {id:'brush',name:'Yoğun serpme ayarı',price:90,minLevel:6,settings:{tool:'spray',radius:13,force:4},description:'Daha geniş serpme alanı; gerçek araç ayarını değiştirir.'},
 {id:'paper',name:'Usta baskı hazırlığı',price:120,minLevel:10,settings:{paper:0,paperAbsorb:true,kitre:65,od:48,density:42},description:'Yaklaşık emilim ve malzeme hazırlığı için özel ayar.'}
]);
const CAREER_R7_KEY='EbruAtlas.Blood.R7.career.v1';

export function careerR7Initial(){return {xp:0,coins:0,owned:[],records:[],sales:[]}}
export function careerR7Level(xp){return Math.min(100,1+Math.floor(Math.max(0,xp)/100))}
function careerR7Title(level){return level>=10?'Usta':level>=4?'Kalfa':'Çırak'}
function careerR7ID(recipe){
 const a=new Float32Array(recipe.actions),bytes=new Uint8Array(a.buffer);let h=2166136261;
 for(const b of bytes)h=Math.imul(h^b,16777619)>>>0;
 for(const c of String(recipe.aspect))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
 return h.toString(16).padStart(8,'0')+'-'+a.length;
}
export function careerR7Evaluate(order,recipe,metrics,events){
 if(!order||!recipe||!Array.isArray(recipe.actions)||recipe.actions.length%8||recipe.actions.length>4096||!recipe.actions.every(Number.isFinite)||!metrics||!Array.isArray(events))throw Error('Geçersiz eser verisi');
 const a=recipe.actions,drops=[],kinds=new Map(),manualColors=new Set();
 for(let i=0;i<a.length;i+=8){const k=a[i];kinds.set(k,(kinds.get(k)||0)+1);if(k===0)drops.push(a[i+4])}
 for(const e of events)if(e.type==='pigment'&&Number.isFinite(e.color))manualColors.add(e.color);
 const count=ks=>ks.reduce((n,k)=>n+(kinds.get(k)||0),0),has=t=>events.some(e=>e.type===t);
 const checks=[['Damla sayısı',drops.length>=order.drops,`${drops.length}/${order.drops}`],['Görünür pigment rengi',metrics.colors>=order.colors,`${metrics.colors}/${order.colors}`],['Pigment örtüsü',Number.isFinite(metrics.coverage)&&metrics.coverage>=order.coverage,`${Math.round(metrics.coverage*100)}% / ${Math.round(order.coverage*100)}%`],['Manuel farklı renkler',manualColors.size>=order.manualColors,`${manualColors.size}/${order.manualColors}`]];
 if(order.kind==='comb')checks.push(['Manuel tarak',has('comb')&&count([1,2,5,7,8])>=1,`${count([1,2,5,7,8])} işlem`]);
 if(order.kind==='swirl')checks.push(['Manuel biz',has('swirl')&&count([3,4,9,10])>=2,`${count([3,4,9,10])}/2`]);
 if(order.kind==='flow')checks.push(['Akış ve elle müdahale',(has('comb')||has('swirl'))&&count([3,4,6,9,10,12,13])>=2,`${count([3,4,6,9,10,12,13])}/2`]);
 if(order.kind==='print')checks.push(['Baskı alıştırması',has('print')&&kinds.size>=3,`${kinds.size} işlem türü`]);
 const passed=checks.every(c=>c[1]),score=Math.min(100,Math.round(40*(checks.filter(c=>c[1]).length/checks.length)+30*Math.min(1,metrics.coverage/.7)+20*Math.min(1,metrics.colors/6)+10*Math.min(1,kinds.size/4)));
 return {passed,checks,score,id:careerR7ID(recipe),coverage:metrics.coverage,colors:metrics.colors};
}
export function careerR7Award(state,order,assessment){
 if(!assessment.passed||careerR7Level(state.xp)<order.level||state.records.some(x=>x.id===assessment.id))return null;
 if(state.records.length>=250)return null;
 return {...state,xp:Math.min(9900,state.xp+order.xp),coins:Math.min(100000,state.coins+order.coins),records:[{id:assessment.id,order:order.id,score:assessment.score,title:order.title,coverage:assessment.coverage,colors:assessment.colors},...state.records]};
}
export function careerR7Purchase(state,id){const item=CAREER_R7_ITEMS.find(x=>x.id===id);if(!item||state.owned.includes(id)||careerR7Level(state.xp)<item.minLevel||state.coins<item.price)return null;return {...state,coins:state.coins-item.price,owned:[...state.owned,id]}}
export function careerR7Offer(state,record){if(!record||careerR7Level(state.xp)<10||state.sales.includes(record.id))return null;return 20+Math.round(record.score*.8)+Math.min(40,Math.floor(state.xp/100)*2)}
export function careerR7Sale(state,id){const r=state.records.find(x=>x.id===id),price=careerR7Offer(state,r);return price===null?null:{...state,coins:Math.min(100000,state.coins+price),sales:[...state.sales,id]}}
// The legacy storage key and schema deliberately remain unchanged. A failed
// write never demotes the newer, valid in-memory session to the older disk copy.
function careerR7Parse(raw){
 if(raw===null)return careerR7Initial();
 if(typeof raw!=='string'||raw.length>200000)throw Error('Depo sınırı');
 const v=JSON.parse(raw);
 if(!v||!Number.isInteger(v.xp)||v.xp<0||v.xp>9900||!Number.isInteger(v.coins)||v.coins<0||v.coins>100000||!Array.isArray(v.records)||v.records.length>250||!Array.isArray(v.owned)||!Array.isArray(v.sales))throw Error('Geçersiz kayıt');
 const ids=new Set();for(const r of v.records){if(!r||typeof r.id!=='string'||!/^\w{8}-\d+$/.test(r.id)||ids.has(r.id)||!CAREER_R7_ORDERS.some(o=>o.id===r.order)||!Number.isFinite(r.score)||r.score<0||r.score>100||!Number.isFinite(r.coverage)||r.coverage<0||r.coverage>1||!Number.isFinite(r.colors)||r.colors<0)throw Error('Geçersiz eser kaydı');ids.add(r.id)}
 if(v.owned.some(x=>!CAREER_R7_ITEMS.some(y=>y.id===x))||v.sales.some(x=>!ids.has(x))||new Set(v.owned).size!==v.owned.length||new Set(v.sales).size!==v.sales.length)throw Error('Geçersiz envanter');
 return v;
}
export function createCareerR8Store(storage=()=>globalThis.localStorage){
 let state=careerR7Initial(),baseKnown=false,baseRaw=null,dirty=false,stored=false,reason='unavailable';
 const result=()=>({state,stored,dirty,reason});
 const read=()=>{
  if(dirty)return result(); // stale persisted data must not replace awarded session progress
  try{const raw=storage().getItem(CAREER_R7_KEY),parsed=careerR7Parse(raw);
   state=parsed;baseKnown=true;baseRaw=raw;stored=true;reason='';
  }catch{stored=false;reason='unavailable'} // keep last successfully read state
  return result();
 };
 const retry=()=>{
  if(!dirty)return read();
  try{
   const target=storage(),raw=target.getItem(CAREER_R7_KEY),next=JSON.stringify(state);
   if(raw===next){ // a write that succeeded before an exception, or equivalent external record
    baseKnown=true;baseRaw=next;dirty=false;stored=true;reason='';return result();
   }
   if((baseKnown&&raw!==baseRaw)||(!baseKnown&&raw!==null)){
    // A different record (including one first seen after a blocked read) must never
    // be silently replaced. Retain both versions; the player may download the session.
    stored=false;reason='conflict';return result();
   }
   target.setItem(CAREER_R7_KEY,next);
   baseKnown=true;baseRaw=next;dirty=false;stored=true;reason='';
  }catch{stored=false;reason='unavailable'}
  return result();
 };
 const save=next=>{state=next;dirty=true;stored=false;return retry()};
 return Object.freeze({read,save,retry});
}
const careerR8Store=createCareerR8Store();
export function mountCareerR7(host,container){
 const scope=document.createElement('div');scope.className='career-r7';container.append(scope);
 const style=document.createElement('style');style.textContent='.career-r7 .cr7-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}.career-r7 .cr7-card{border:1px solid #45473d;background:#1b1e1b;padding:12px;border-radius:10px;min-width:0}.career-r7 .cr7-card h3{font:19px Georgia;margin:0 0 6px}.career-r7 .cr7-card p{font-size:12px;color:#bbb8a9;line-height:1.5}.career-r7 button{margin:5px 5px 0 0}.career-r7 .cr7-note{color:#e1c28c;margin:10px 0}.career-r7 .cr7-progress{height:7px;background:#373b32;border-radius:5px;overflow:hidden}.career-r7 .cr7-progress i{display:block;height:100%;background:#c8a472}.career-r7 .pass{color:#b7cda5}.career-r7 .fail{color:#e1a88f}.career-r7 input{width:100%}';scope.append(style);
 let saved=careerR8Store.read(),state=saved.state,dead=false,busy=false;
 function sync(next){saved=next;state=next.state}
 function save(next){sync(careerR8Store.save(next))}
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const info=el('div',undefined,'cr7-card'),nav=el('div'),body=el('div'),status=el('div','Bu oyun içi ilerleme; gerçek para, gerçek müzayede veya ustalık sertifikası değildir.','cr7-note');status.setAttribute('aria-live','polite');scope.append(info,nav,status,body);
 let tab='orders';
 function btn(text,cb,disabled=false){const b=el('button',text);b.type='button';b.disabled=disabled;b.onclick=cb;return b}
 function panel(){
  if(dead)return;info.replaceChildren();const level=careerR7Level(state.xp);
  info.append(el('h3',careerR7Title(level)+' · Seviye '+level),el('p',state.xp+' deneyim · '+state.coins+' atölye puanı · '+state.records.length+' tamamlanan eser'));
  const bar=el('div',undefined,'cr7-progress'),fill=el('i');fill.style.width=(level===100?100:state.xp%100)+'%';bar.append(fill);info.append(bar,el('p',saved.stored?'İlerleme yerel tarayıcıda saklanır.':saved.reason==='conflict'?'Başka bir kayıt bulundu; eski kayıt korunuyor. Yeni ilerleme yalnız bu oturumda.':'Depo kullanılamıyor; ilerleme yalnız bu oturumda.'));
  if(!saved.stored){
   info.append(btn('Yerel kaydı yeniden dene',()=>{if(dead||busy)return;sync(careerR8Store.retry());status.textContent=saved.stored?'Yerel kariyer kaydı doğrulandı.':saved.reason==='conflict'?'Farklı tarayıcı kaydı korunuyor; bu oturumu yedekleyebilirsin.':'Yerel kayıt yine kullanılamıyor; oturum ilerlemesi korundu.';panel()},busy));
   if(saved.dirty)info.append(btn('Oturum yedeğini indir',()=>{if(dead||busy)return;const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download='Ebru-kariyer-oturum.json';scope.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)},busy));
  }
  nav.replaceChildren(...[['orders','Siparişler'],['shop','Alet atölyesi'],['exhibit','Sergi ve müzayede']].map(([k,t])=>btn(t,()=>{tab=k;panel()},busy||tab===k)));
  body.replaceChildren();const grid=el('div',undefined,'cr7-grid');body.append(grid);
  if(tab==='orders')for(const order of CAREER_R7_ORDERS){const c=el('article',undefined,'cr7-card');c.append(el('h3',order.title),el('p',order.desc),el('p','+'+order.xp+' XP · +'+order.coins+' puan'));
   const eligible=level>=order.level;c.append(btn(eligible?'Mevcut eseri değerlendir':'Seviye '+order.level+' gerekli',async()=>{
    if(busy||dead)return;busy=true;panel();status.textContent='Gerçek pigment ve işlemler ölçülüyor…';try{const recipe=host.snapshot(),events=host.activity(),metrics=await host.measure(recipe);if(dead)return;const a=careerR7Evaluate(order,recipe,metrics,events),next=careerR7Award(state,order,a);if(next){save(next);status.textContent='Sipariş tamamlandı! '+a.score+'/100 mekanik ölçüt puanı; sanat kalitesi değildir.'}else status.textContent=a.passed?'Bu eser zaten değerlendirildi veya sınır doldu.':'Kriterler tamamlanmadı.';busy=false;panel();const details=el('div',undefined,'cr7-card');details.append(el('strong','Gerçek işlem ve alan ölçütleri'));for(const [label,ok,n] of a.checks)details.append(el('p',(ok?'✓ ':'× ')+label+' · '+n,ok?'pass':'fail'));body.prepend(details)}catch(e){if(!dead){busy=false;status.textContent='Değerlendirme yapılamadı: '+e.message;panel()}}
   },!eligible||busy));grid.append(c)}
  else if(tab==='shop')for(const item of CAREER_R7_ITEMS){const c=el('article',undefined,'cr7-card');c.append(el('h3',item.name),el('p',item.description),el('p',item.price+' puan · seviye '+item.minLevel));const owned=state.owned.includes(item.id);
   c.append(btn(owned?'Ayarı kullan':'Oyun puanıyla al',async()=>{if(dead||busy)return;if(!owned){const next=careerR7Purchase(state,item.id);if(next){save(next);status.textContent='Ayar envantere eklendi.';panel()}return}
    busy=true;panel();try{const ok=await host.applySettings(item.settings);if(!dead)status.textContent=ok?'Özel alet/malzeme ayarı sonraki işlemler için kullanıldı.':'Ayar uygulanamadı.'}catch(e){if(!dead)status.textContent=e.message}finally{busy=false;panel()}
   },busy||(!owned&&(level<item.minLevel||state.coins<item.price))));grid.append(c)}
  else{
   if(!state.records.length)grid.append(el('p','Henüz sergilenen eser yok. Sipariş tamamla.'));
   for(const r of state.records){const c=el('article',undefined,'cr7-card');c.append(el('h3',CAREER_R7_ORDERS.find(x=>x.id===r.order)?.title||'Eser'),el('p','Mekanik puan '+r.score+'/100 · örtü '+Math.round(r.coverage*100)+'% · '+r.colors+' renk'));const offer=careerR7Offer(state,r);
    c.append(btn(state.sales.includes(r.id)?'Satıldı (oyun)':offer===null?'Müzayede seviye 10’da':'Sanal teklif: '+offer+' puan',()=>{const next=careerR7Sale(state,r.id);if(next){save(next);status.textContent='Sanal teklif kabul edildi; eser kaydı sergide kalır.';panel()}},offer===null||busy));grid.append(c)}
  }
 }
 panel();return {destroy(){dead=true;scope.remove()}};
}
