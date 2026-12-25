import {CultureChallengeSession,challengeFor,CULTURE_CHALLENGES} from './culture-techniques.js';
const KEY='ebru-culture-challenges-v1';
const load=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');return Object.fromEntries(Object.entries(x).filter(([k,v])=>Object.values(CULTURE_CHALLENGES).some(c=>c.id===k)&&v===true));}catch{return{};}};
const save=v=>{try{localStorage.setItem(KEY,JSON.stringify(v));}catch{}};
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
export function mountCultureTechniques({getTheme,getMode,onStart,onComplete}){
 const completed=load();let session=null,activeMode=null;
 const button=node('button','button subtle','Teknikler');button.id='cultureTechniqueBtn';button.type='button';button.setAttribute('aria-haspopup','dialog');
 (document.querySelector('.drawing-controls')||document.querySelector('.header-right')||document.body).prepend(button);
 const hud=node('aside','culture-technique-hud');hud.hidden=true;hud.setAttribute('aria-label','Aktif kültürel görev');const hudTitle=node('strong'),hudStep=node('span'),hudHint=node('small'),hudProgress=node('small','culture-technique-progress');hud.append(hudTitle,hudStep,hudHint,hudProgress);
 (document.getElementById('stage')||document.body).append(hud);
 const dialog=node('dialog','culture-technique-dialog');dialog.id='cultureTechniqueDialog';dialog.setAttribute('aria-labelledby','cultureTechniqueTitle');
 const head=node('div','dialog-head'),copy=node('div'),eyebrow=node('p','eyebrow','KÜLTÜREL USTALIK · UYGULAMALI TEKNİKLER'),title=node('h2',null,'Teknik görev');title.id='cultureTechniqueTitle';
 const close=node('button','iconbutton','×');close.type='button';close.setAttribute('aria-label','Kapat');copy.append(eyebrow,title);head.append(copy,close);
 const subtitle=node('p','caption'),info=node('p'),materials=node('p'),toolsLabel=node('h3',null,'Aletler ve malzemeler'),tools=node('ul','culture-tools'),stepsLabel=node('h3',null,'Görev adımları'),steps=node('ol','culture-technique-steps'),progress=node('p','caption');progress.setAttribute('role','status');
 const actions=node('div','dialog-actions'),startButton=node('button','button primary','Temiz tekneyle başla'),cancelButton=node('button','button subtle','Görevi bırak');startButton.type=cancelButton.type='button';actions.append(cancelButton,startButton);
 dialog.append(head,subtitle,info,toolsLabel,materials,tools,stepsLabel,steps,progress,actions);document.body.append(dialog);
 const css=node('style',null,`
 .culture-technique-dialog{width:min(610px,calc(100% - 24px));max-height:88vh;overflow:auto}
 .culture-technique-dialog h3{font-size:14px;margin:14px 0 5px;color:var(--gold,#dfbc7a)}
 .culture-technique-dialog p{line-height:1.45}
 .culture-tools{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0;padding:0;list-style:none}
 .culture-tools li{padding:5px 8px;border:1px solid rgba(255,255,255,.13);border-radius:5px;font-size:12px}
 .culture-technique-steps{font-size:13px;line-height:1.5;margin:5px 0;padding-left:24px}
 .culture-technique-steps li{padding:3px 0}
 .culture-technique-steps .done{color:#79be9c}.culture-technique-steps .current{color:var(--gold,#dfbc7a);font-weight:bold}
 .culture-technique-hud{position:absolute;z-index:4;right:12px;bottom:12px;background:rgba(14,27,30,.91);border:1px solid rgba(229,189,122,.35);border-radius:8px;padding:10px 12px;display:grid;gap:3px;width:min(330px,calc(100% - 24px));pointer-events:none;box-shadow:0 3px 12px #0005}
 .culture-technique-hud[hidden]{display:none}.culture-technique-hud strong{font-size:13px;color:var(--gold,#e4bd7a)}.culture-technique-hud span,.culture-technique-hud small{font-size:11px;line-height:1.3}.culture-technique-progress{color:#90d3b1}
 @media(max-width:680px){.culture-technique-hud{bottom:6px;right:6px;max-width:240px;padding:7px}.culture-technique-hud small{font-size:10px}}
 `);document.head.append(css);
 function render(){
  const theme=getTheme(),c=challengeFor(theme),mode=getMode?.();
  if(session?.active&&(session.theme!==theme||activeMode!==mode)){session.invalidate();}
  const same=session?.theme===theme,active=!!(same&&session.active),done=!!(same&&session.complete);
  button.textContent=active?'Teknik '+(session.step+1)+'/'+c.steps.length:'Teknikler';
  button.title=active?c.title:'Bu atölyenin uygulamalı teknik görevi';
  hud.hidden=!active&&!done;
  if(active||done){hudTitle.textContent=c.title;hudStep.textContent=done?'Görev tamamlandı ✓':'Adım '+(session.step+1)+'/'+c.steps.length+' · '+c.steps[session.step].title;hudHint.textContent=done?'Yeni teknik seçmek için Teknikler’e tıkla.':c.steps[session.step].hint;hudProgress.textContent=session.message;}
  if(dialog.open){title.textContent=c.title;subtitle.textContent=c.subtitle;info.textContent=c.note;materials.textContent=c.materials;tools.replaceChildren(...c.tools.map(t=>node('li',null,t)));steps.replaceChildren(...c.steps.map((s,i)=>node('li',same&&session.step>i?'done':active&&session.step===i?'current':'',s.title+' · '+s.hint)));progress.textContent=(same?session.message:'Temiz tekneyle başlat.')+' · Ustalık: '+Object.keys(completed).length+'/'+Object.keys(CULTURE_CHALLENGES).length+' bölge'+(completed[c.id]?' · Bu görev daha önce tamamlandı.':'');startButton.textContent=active?'Baştan başla (temiz tekne)':done||completed[c.id]?'Tekrar et (temiz tekne)':'Temiz tekneyle başla';cancelButton.hidden=!active;}
 }
 function start(){
  const theme=getTheme(),candidate=challengeFor(theme);
  if(dialog.open)dialog.close();
  // The user explicitly chooses the clean-tray button. Parent retains mode/workshop state.
  if(onStart?.(theme,candidate.id)===false){render();return null;}
  session=new CultureChallengeSession(getTheme());activeMode=getMode?.();session.start();render();return session;
 }
 function invalidate(){if(session?.invalidate()){render();return true;}return false;}
 function observe(event){if(!session)return false;if(session.theme!==getTheme()||activeMode!==getMode?.()){invalidate();return false;}const r=session.observe(event);
  if(r.completed){const first=!completed[session.challenge.id];if(first){completed[session.challenge.id]=true;save(completed);onComplete?.(session.theme,session.challenge.id,{first:true,total:Object.keys(completed).length});}}
  if(r.changed)render();return r.completed;
 }
 button.addEventListener('click',()=>{dialog.showModal();render();});close.addEventListener('click',()=>dialog.close());startButton.addEventListener('click',start);cancelButton.addEventListener('click',()=>{invalidate();dialog.close();});render();
 return {observe,render,start,invalidate,getSession:()=>session,getCompleted:()=>({...completed})};
}
