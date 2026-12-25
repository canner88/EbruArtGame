import {LESSONS,lessonProgress} from './experience.js';
export function mountExperience({getMode,getTheme,getLesson,selectMode,startLesson,workshop}){
 const $=id=>document.getElementById(id);const modes=[...document.querySelectorAll('[data-experience]')];
 modes.forEach(b=>b.addEventListener('click',()=>selectMode(b.dataset.experience)));
 $('lessonStart').addEventListener('click',startLesson);
 function render(){const mode=getMode(),theme=getTheme(),lesson=getLesson(),p=lessonProgress(workshop.state.lessons);
 modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.experience===mode)));
 $('experienceLabel').textContent=mode==='career'?'KARİYER · MÜŞTERİ SİPARİŞİ':mode==='lesson'?'USTA DERSLERİ · ÜCRETSİZ PRATİK':'SERBEST ATÖLYE · ÜCRETSİZ PRATİK';
 $('lessonPanel').hidden=mode!=='lesson';$('lessonTitle').textContent=LESSONS[theme].title;$('lessonDescription').textContent=LESSONS[theme].note;
 $('lessonCount').textContent=p.count+'/'+p.total+' bölge tamamlandı';$('lessonStep').textContent=lesson.step===0?'Başlamaya hazır':lesson.complete?'Ders tamamlandı':'Adım '+lesson.step+'/4';$('lessonFeedback').textContent=lesson.message;$('lessonStart').textContent=lesson.step===0?'Temiz ders teknesi aç':lesson.complete?'Dersi tekrar et':'Dersi yeniden başlat';
 const steps=['Temiz tekneyi aç','Kıvamı ayarla','Yakına iki farklı pigment bırak','Kontrollü '+(LESSONS[theme].tool==='comb'?'tarak':'biz')+' çekişi','Kâğıda aktar']; const ol=$('lessonSteps');if(ol.childElementCount!==steps.length){ol.replaceChildren();steps.forEach(()=>ol.append(document.createElement('li')));}steps.forEach((s,i)=>{ol.children[i].textContent=(lesson.step>i?'✓ ':'')+s;ol.children[i].className=lesson.step>i?'done':lesson.step===i?'current':'';});
 $('studyRank').textContent=workshop.state.completed>=20?'Usta':workshop.state.completed>=5?'Kalfa':'Çırak';$('studyRankCount').textContent=workshop.state.completed+' sipariş · '+p.count+' ders';
 }
 return {render};
}
