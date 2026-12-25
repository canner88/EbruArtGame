import {RegionalGameplaySession,regionalProfile,REGIONAL_GAMEPLAY} from './regional-gameplay.js';
const KEY='ebru-regional-style-mastery-v1';
function read(){try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');return Object.fromEntries(Object.entries(x).filter(([id,v])=>v===true&&Object.values(REGIONAL_GAMEPLAY).some(p=>p.id===id)));}catch{return{};}}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v));}catch{}}
const E=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const B=(text,cls='button subtle')=>{const b=E('button',cls,text);b.type='button';return b;};
export function mountRegionalGameplay({getTheme,getMode,onStart,onPractice,applyBath,onArm,onComplete,setStatus}){
 const completed=read();let session=null,mode=null,shownTheme=null;
 const details=E('details','section regional-gameplay-panel');details.id='regionalGameplay';
 const summary=E('summary',null,'Bölge stili · gerçek özel araçlar'),title=E('h3'),sub=E('p','caption'),history=E('p'),bathInfo=E('p','caption'),desc=E('p','caption','Görev kipinde farklı gerçek hareketler, ardından temiz baskı gerekir. Serbest deneme tekneyi silmez ve ödül vermez.');
 const btns=E('div','regional-gameplay-buttons'),startBtn=B('Temiz tekneyle bölge görevi','button primary'),practiceBtn=B('Bu eserde serbest dene'),bathBtn=B('Bölge banyosunu uygula'),stopBtn=B('Olağan araçlara dön'),cancelBtn=B('Bölge modunu kapat');btns.append(startBtn,practiceBtn,bathBtn,stopBtn,cancelBtn);
 const tools=E('div','regional-action-list'),goals=E('ul','regional-gameplay-goals'),progress=E('p','caption');progress.setAttribute('role','status');
 const sourceBox=E('div','regional-gameplay-sources');
 details.append(summary,title,sub,history,bathInfo,desc,btns,tools,goals,progress,sourceBox);
 (document.getElementById('drawingTools')||document.getElementById('settingsDialog')||document.body).append(details);
 const css=E('style',null,`
 #regionalGameplay{grid-column:1/-1;border:1px solid #ffffff26;border-radius:8px;background:#ffffff04;padding:10px}
 #regionalGameplay summary{font-weight:700;color:var(--gold,#dfbc7a);cursor:pointer}
 #regionalGameplay h3{margin:9px 0 3px;font-size:16px}
 #regionalGameplay p{font-size:12px;line-height:1.42;margin:5px 0}
 .regional-gameplay-buttons{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
 .regional-gameplay-buttons .button{font-size:11px;padding:6px 9px}
 .regional-action-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px}
 .regional-action-card{padding:9px;background:#101c1d66;border:1px solid #ffffff1e;border-radius:7px}
 .regional-action-card[aria-current=true]{border-color:var(--gold,#e6c280)}
 .regional-action-card .button{width:100%;text-align:left;white-space:normal;font-size:12px}
 .regional-action-card label{display:grid;gap:3px;margin:6px 0;font-size:12px}
 .regional-action-card input,.regional-action-card select{width:100%;min-width:0;box-sizing:border-box}
 .regional-action-card .caption{font-size:11px!important}
 .regional-gameplay-goals{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:8px 0;font-size:11px;padding-left:15px}
 .regional-gameplay-goals li.done{color:#8edcbb;font-weight:700}
 .regional-gameplay-sources{display:grid;gap:4px;font-size:11px;margin:8px 0}
 @media(max-width:600px){.regional-gameplay-goals{grid-template-columns:1fr}}
 `);document.head.append(css);
 function isSame(){return session?.theme===getTheme()&&mode===getMode?.();}
 function renderTheme(key){
  const p=regionalProfile(key);if(!p)return;shownTheme=key;title.textContent=p.name;sub.textContent=p.subtitle;history.textContent=p.history;bathInfo.textContent='Bölgesel oyun banyosu: kıvam '+Math.round(p.bath.kitre*100)+'% · öd/yayılma '+Math.round(p.bath.od*100)+'% · karışım '+Math.round(p.bath.mix*100)+'%. Tarihî reçete değildir.';
  tools.replaceChildren();for(const a of p.actions){const card=E('div','regional-action-card');card.dataset.regionalAction=a.id;const button=B(a.title,'button subtle regional-arm');button.dataset.action=a.id;
   button.addEventListener('click',()=>arm(a.id));const text=E('p','caption',a.description),label=E('label',null,a.param.label),out=E('output',null,String(a.param.initial));
   let input;if(a.param.options){input=E('select');for(const x of a.param.options){const option=E('option',null,String(x));option.value=String(x);input.append(option);}}else{input=E('input');input.type='range';input.min='0';input.max='100';input.step='1';}
   input.dataset.parameter=a.id;input.value=String(a.param.initial);input.addEventListener('input',()=>{if(session&&isSame()){session.setParameter(a.id,Number(input.value));out.textContent=input.value;}});label.append(out,input);
   card.append(button,text,label,E('small','caption',a.param.description));tools.append(card);}
  sourceBox.replaceChildren(E('strong',null,'Kaynak ve esin'));if(p.fiction)sourceBox.append(E('p','caption','Bu profil özgün kurgusal oyun tasarımıdır; tarihî bir ebru biçimi olarak sunulmaz.'));for(const [name,url] of p.source){const a=E('a',null,name+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';sourceBox.append(a);}
 }
 function render(){
  const key=getTheme(),p=regionalProfile(key);if(!p){details.hidden=true;return;}details.hidden=false;if(session?.active&&!isSame()){session.invalidate();session=null;mode=null;}
  if(shownTheme!==key)renderTheme(key);
  const active=!!(session?.active&&isSame()),same=isSame(),selected=session?.getAction(),earned=!!completed[p.id];
  summary.textContent=active?'Bölge stili · '+(selected?.title??(session.practiceOnly?'Serbest deneme':'Görev sürüyor')):'Bölge stili · '+p.name;
  startBtn.textContent=earned?'Bölge görevini tekrar et (temiz tekne)':'Temiz tekneyle bölge görevi';practiceBtn.disabled=getMode?.()!=='free'&&typeof onPractice!=='function';practiceBtn.title=practiceBtn.disabled?'Serbest Atölye modunu seç; mevcut eser silinmez.':'Mevcut Serbest Atölye taslağını silmeden dene.';
  bathBtn.disabled=!active;stopBtn.hidden=!selected;cancelBtn.hidden=!active;
  for(const card of tools.children){const id=card.dataset.regionalAction,a=p.actions.find(x=>x.id===id),button=card.querySelector('.regional-arm'),input=card.querySelector('[data-parameter]'),out=card.querySelector('output');button.disabled=!active;button.textContent=(selected?.id===id?'✓ ':'')+a.title;button.setAttribute('aria-pressed',String(selected?.id===id));card.setAttribute('aria-current',String(selected?.id===id));input.disabled=!active;const value=String(same?session.parameters[id]:a.param.initial);if(input.value!==value)input.value=value;out.textContent=value;}
  if(same&&!session.practiceOnly){const data=session.goals();if(goals.childElementCount!==data.length)goals.replaceChildren(...data.map(()=>E('li')));data.forEach((g,i)=>{goals.children[i].textContent=(g.done?'✓ ':'')+g.label+' · '+g.progress;goals.children[i].className=g.done?'done':'';});goals.hidden=false;}else goals.hidden=true;
  progress.textContent=(same?session.feedback:'Görev ya da serbest deneme başlat.')+' · '+Object.keys(completed).length+'/'+Object.keys(REGIONAL_GAMEPLAY).length+' bölge stili'+(earned?' · Bu stil önceden kazanıldı.':'');
 }
 function begin(practiceOnly){
  const key=getTheme(),p=regionalProfile(key);if(!p)return false;
  if(practiceOnly){if(getMode?.()!=='free'&&(!onPractice||onPractice(key,p.id)===false))return false;}
  else if(onStart?.(key,p.id)===false)return false;
  session=new RegionalGameplaySession(getTheme());mode=getMode?.();session.start({practiceOnly});if(!practiceOnly)applyBath?.(session.profile.bath,session.theme);details.open=true;render();setStatus?.(session.feedback);return true;
 }
 function arm(id){if(!session?.active||!isSame())return false;const a=session.profile.actions.find(x=>x.id===id);if(!a)return false;if(onArm?.({...a,value:session.parameters[id]})===false)return false;session.arm(id);render();setStatus?.(a.title+' · '+a.description);return true;}
 function disarm(){if(session?.getAction()){session.disarm();render();return true;}return false;}
 function invalidate(){const changed=session?.invalidate()??false;if(changed)render();return changed;}
 function observe(e){if(!session?.active||!isSame())return false;const o=session.observe(e);if(o.completed&&!completed[session.profile.id]){completed[session.profile.id]=true;save(completed);onComplete?.(session.theme,session.profile.id,{first:true,total:Object.keys(completed).length});}if(o.changed)render();return o.completed;}
 function commit(p){if(!session?.active||!isSame())return false;const result=session.commit(p);if(result)render();return result;}
 startBtn.addEventListener('click',()=>begin(false));practiceBtn.addEventListener('click',()=>begin(true));bathBtn.addEventListener('click',()=>{if(session?.active&&isSame()){applyBath?.(session.profile.bath,session.theme);setStatus?.('Bölgesel oyun banyosu uygulandı.');}});stopBtn.addEventListener('click',disarm);cancelBtn.addEventListener('click',()=>{invalidate();session=null;mode=null;render();setStatus?.('Bölge stili kapatıldı.');});render();
 return {observe,render,invalidate,disarm,start:()=>begin(false),practice:()=>begin(true),arm,getAction:()=>isSame()?session.getAction():null,getSelection:()=>isSame()?session.getAction():null,getState:()=>isSame()?session:null,getMask:()=>isSame()&&session.active&&session.mask?{...session.mask}:null,plan:input=>isSame()?session.plan(input):{ok:false,reason:'Etkin bölge aracı yok.',ops:[]},commit,applyMask:(pixels,w,h,paperTone,options)=>isSame()?session.applyMask(pixels,w,h,paperTone,options):pixels,confirmMask:()=>isSame()&&session.confirmMask(),getCompleted:()=>({...completed})};
}
