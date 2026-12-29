import {ACHIEVEMENTS} from './mastery.js';
const stars=n=>'★'.repeat(Math.max(0,Math.min(5,n||0)))+'☆'.repeat(5-Math.max(0,Math.min(5,n||0)));
function node(tag,text=null,cls=null){const e=document.createElement(tag);if(text!==null)e.textContent=text;if(cls)e.className=cls;return e;}
export function renderEvaluation(container,evaluation,{mode='career'}={}){
 if(!container)return;container.replaceChildren();container.hidden=!evaluation||mode==='free';if(container.hidden)return;
 const head=node('h3',mode==='career'?'Eser değerlendirmesi · '+evaluation.score+'/100':'Teknik geri bildirim · '+evaluation.score+'/100');
 container.append(head,node('p',stars(evaluation.stars),'mastery-stars'));
 const grid=node('div',null,'mastery-evaluation-grid');
 for(const c of evaluation.criteria||[]){const card=node('article',null,'mastery-criterion');const title=node('div',null,'mastery-criterion-title');title.append(node('strong',c.label),node('span',c.score+'/100'));card.append(title,node('span',stars(c.stars),'mastery-stars'),node('p',c.feedback));grid.append(card);}
 container.append(grid,node('p',mode==='career'?evaluation.reason:evaluation.reason+' · Ders puanı kariyer deneyimi değildir.','caption'));
}
export function mountMastery({mastery,workshop,onChange=()=>{},onExhibit=null}){
 if(!mastery||!workshop)return {render(){},renderEvaluation(){}};
 const dialog=document.getElementById('workshopDialog'),paperDialog=document.getElementById('paperDialog');
 const style=node('style');style.textContent=`
 .mastery-section{border:1px solid var(--line,#5a4d35);border-radius:8px;padding:14px;margin:14px 0;background:#ffffff06}
 .mastery-section[hidden],#exhibitBtn[hidden]{display:none!important}#paperDialog .dialog-actions{flex-wrap:wrap;gap:8px}.mastery-section h3{margin:0 0 8px}.mastery-row,.mastery-criterion-title{display:flex;justify-content:space-between;gap:10px;align-items:center}
 .mastery-section progress{display:block;width:100%;height:8px;margin:8px 0;accent-color:#e9bd70}
 .mastery-achievements,.mastery-exhibits,.mastery-evaluation-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}
 .mastery-badge,.mastery-criterion,.mastery-exhibit{border:1px solid var(--line,#554733);background:#ffffff07;border-radius:6px;padding:8px;min-width:0}
 .mastery-badge[aria-disabled="true"]{opacity:.60}.mastery-badge p,.mastery-criterion p,.mastery-exhibit p{font-size:12px;line-height:1.38;margin:6px 0 0;color:#c3b89e}
 .mastery-stars{color:#f0c576;font-size:16px;letter-spacing:1.2px}.mastery-criterion-title span{white-space:nowrap;color:#e9bd70;font-size:12px}
 .mastery-exhibit img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:4px;margin-bottom:6px}
 .mastery-evaluation-grid{gap:6px}.mastery-evaluation-grid .mastery-criterion{padding:7px}.mastery-evaluation-grid .mastery-criterion p{font-size:11px}
 @media(max-width:520px){.mastery-achievements,.mastery-exhibits,.mastery-evaluation-grid{grid-template-columns:1fr}}
 `;style.id='masteryStyles';if(!document.getElementById(style.id))document.head.append(style);
 const section=node('section',null,'mastery-section');section.id='masteryPanel';
 if(dialog){const after=dialog.querySelector('.management-grid');if(after)after.after(section);else dialog.append(section);}
 const evaluationBox=node('section',null,'mastery-section');evaluationBox.id='masteryEvaluation';evaluationBox.hidden=true;
 const exhibitBtn=node('button','Sergiye ekle','button subtle');exhibitBtn.type='button';exhibitBtn.id='exhibitBtn';exhibitBtn.hidden=true;
 if(paperDialog){const actions=paperDialog.querySelector('.dialog-actions');if(actions){actions.before(evaluationBox);if(onExhibit)actions.insertBefore(exhibitBtn,actions.firstChild);}else paperDialog.append(evaluationBox);}
 if(onExhibit)exhibitBtn.addEventListener('click',()=>{const result=onExhibit();if(result?.ok){exhibitBtn.disabled=true;onChange();render();}});
 function render(){
  const p=mastery.progress;section.replaceChildren(node('h3','Ustalık yolculuğu'));
  const row=node('div',null,'mastery-row');row.append(node('strong',p.rank+' · '+p.xp+' XP'),node('span',p.next?p.next+' · '+p.nextXP+' XP':'En yüksek rütbe'));section.append(row);
  const bar=node('progress');bar.value=p.percent;bar.max=100;bar.setAttribute('aria-label','Bir sonraki rütbeye ilerleme');section.append(bar,node('p',p.delivered+' sipariş · '+p.regions+'/'+p.totalRegions+' bölge · '+p.achievements+'/'+p.totalAchievements+' başarım','caption'));
  section.append(node('h3','Başarımlar'));const gallery=node('div',null,'mastery-achievements');
  for(const a of ACHIEVEMENTS){const won=mastery.state.achievements.includes(a.id),badge=node('article',null,'mastery-badge');badge.setAttribute('aria-disabled',String(!won));badge.append(node('strong',(won?'✓ ':'◇ ')+a.title),node('p',a.detail));gallery.append(badge);}section.append(gallery);
  section.append(node('h3','Yerel sergi · '+p.exhibits+' eser'));
  if(!p.exhibits)section.append(node('p','Kabul edilmiş kariyer eserlerinden birini sergiye ekle. Gerçek para veya ağ paylaşımı yok.','caption'));
  else{const exhibits=node('div',null,'mastery-exhibits');for(const ex of mastery.state.exhibits){const card=node('article',null,'mastery-exhibit'),art=workshop.state.gallery?.find(g=>(g.id&&g.id===ex.galleryId)||(g.fingerprint&&g.fingerprint===ex.id.split(':').at(-1))||(g.title===ex.title&&g.theme===ex.theme));if(art?.thumb&&typeof art.thumb==='string'&&art.thumb.startsWith('data:image/')){const img=node('img');img.src=art.thumb;img.alt=ex.title;img.loading='lazy';card.append(img);}card.append(node('strong',ex.title),node('p',stars(ex.stars)+' · '+ex.score+'/100 · '+ex.date));exhibits.append(card);}section.append(exhibits);}
 }
 function showEvaluation(evaluation,options={}){renderEvaluation(evaluationBox,evaluation,options);exhibitBtn.hidden=!onExhibit||options.mode!=='career'||!options.canExhibit;exhibitBtn.disabled=!!options.exhibited;}
 render();return {render,renderEvaluation:showEvaluation,exhibitBtn};
}
