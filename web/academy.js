// Offline guided patterns, physical tool exercises and local challenges.
import {THEMES,THEME_KEYS} from './themes.js';
import {evaluateArtwork} from './mastery.js';
const W=960,H=640;
const finite=v=>Number.isFinite(v);
const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,finite(v)?v:a));
const cleanId=v=>typeof v==='string'&&v.length>0&&v.length<=160;
const score=v=>Math.round(clamp(v));
const distXY=(a,b)=>Math.hypot((a.x-b.x)*W,(a.y-b.y)*H);
const nameTool={drop:'Damlalık',spray:'Serpme fırçası',needle:'Biz',comb:'Tarak',swirl:'Helezon',stir:'Akış (Shift+sol sürükle)'};
const target=(x,y,color,label)=>({kind:'point',tool:'drop',x,y,color,label,tolerance:62});
const path=(tool,from,to,pressure,label,angle)=>({kind:'path',tool,from,to,pressure,label,angle,minRatio:.80});
const chain=(color,positions,label)=>positions.map(([x,y],i)=>target(x,y,color,label+' '+(i+1)));
const patterns=[
 {id:'battal-copy',type:'pattern',theme:'osmanli',title:'Battal · Dört renk adası',summary:'Ustanın düzenini dört ayrı noktada damlatarak ve merkezleri katmanlayarak yeniden yap.',visual:'battal',steps:[...chain(0,[[.28,.30],[.72,.30],[.28,.70],[.72,.70]],'Lacivert ada'),...chain(1,[[.28,.30],[.72,.30],[.28,.70],[.72,.70]],'Mercan merkez'),{kind:'print',label:'Kâğıda aktar ve baskı kaliteni ölç.'}]},
 {id:'gelgit-copy',type:'pattern',theme:'osmanli',title:'Gelgit · Dönüşümlü damar',summary:'Damlaları bırak; bizle bir sağa, bir sola yatay geçiş yap. Yön oklarını izle.',visual:'gelgit',steps:[...chain(0,[[.32,.36],[.68,.64]],'Lacivert başlangıç'),...chain(1,[[.32,.36],[.68,.64]],'Mercan katman'),path('needle',[.16,.36],[.84,.36],[.48,.86],'Bizle yatay olarak soldan sağa çek.'),path('needle',[.84,.64],[.16,.64],[.48,.86],'Bizle sağdan sola dön.'),{kind:'print',label:'Deseni kâğıda aktar.'}]},
 {id:'comb-copy',type:'pattern',theme:'hint',title:'Tarak · İki paralel tüy',summary:'Dört canlı renk noktasını sonra iki eş yönlü dikey tarama hareketini uygula.',visual:'comb',steps:[...chain(0,[[.35,.33],[.65,.33]],'Safran damlası'),...chain(1,[[.35,.33],[.65,.33]],'Pembe damla'),path('comb',[.35,.18],[.35,.82],[.48,.85],'Tarağı yatay tutup yukarıdan aşağı çek.',0),path('comb',[.65,.18],[.65,.82],[.48,.85],'İkinci dikey çekişi tekrarla.',0),{kind:'print',label:'Tüy desenini aktar.'}]},
 {id:'venezia-copy',type:'pattern',theme:'italya',title:'Venedik · Cam spirali',summary:'Murano camının ışıklı katmanlarından esinlenen özgün sıvı desen. İki renk merkezi, kontrollü helezon ve baskı. Geleneksel cam işçiliği değil, hayalî atölye çalışması.',visual:'spiral',steps:[target(.43,.5,0,'İlk ışıklı pigment adası'),target(.43,.5,1,'İkinci renk, iç katman'),target(.57,.5,2,'Komşu yansıma rengi'),{kind:'point',tool:'swirl',x:.43,y:.5,pressure:[.45,.88],tolerance:70,label:'Helezonla ilk renk adasının ortasında döndür.'},{kind:'point',tool:'swirl',x:.57,y:.5,pressure:[.45,.88],tolerance:70,label:'İkinci merkezde karşılıklı kıvrım oluştur.'},{kind:'print',label:'Camdan esinlenen deseni kâğıda aktar.'}]},
 {id:'alebrije-copy',type:'pattern',theme:'meksika',title:'Alebrije · Canlı renk adaları',summary:'Meksika alebrije renklerinden esinlenen özgün pigment düzeni. Üç ayrı renkle adaları yerleştirip ince kavisler oluştur.',visual:'battal',steps:[target(.25,.35,0,'Sol üst ana renk'),target(.75,.35,1,'Sağ üst ikinci renk'),target(.5,.72,2,'Alt merkez üçüncü renk'),target(.25,.35,2,'Sol üst vurgu'),target(.75,.35,0,'Sağ üst vurgu'),target(.5,.72,1,'Alt merkez vurgu'),path('needle',[.25,.35],[.5,.72],[.46,.88],'Sol renk adasından alt merkeze doğru çapraz çek.'),path('needle',[.75,.35],[.5,.72],[.46,.88],'Sağ renk adasından alt merkeze doğru çapraz çek.'),{kind:'print',label:'Özgün canlı deseni aktar.'}]},
 {id:'african-weave-copy',type:'pattern',theme:'afrika',title:'Afrika · Dokuma ritmi',summary:'Batı Afrika bölgesinin dokuma ritimleri ve toprak pigmentlerinden esinlenen hayalî su yüzeyi örüntüsü. İki yönlü tarak alıştırması; tek bir gerçek geleneğin taklidi değildir.',visual:'comb',steps:[target(.3,.3,0,'Sol üst renk'),target(.7,.3,1,'Sağ üst renk'),target(.3,.7,1,'Sol alt renk'),target(.7,.7,2,'Sağ alt renk'),path('comb',[.5,.14],[.5,.86],[.48,.85],'Tarağı 0°/180° tutup düz aşağı çek.',0),path('comb',[.14,.5],[.86,.5],[.48,.85],'Tarağı 90°/270° tutup düz sağa çek.',90),{kind:'print',label:'Dokumadan esinlenen örüntüyü kâğıda aktar.'}]},
 {id:'american-gesture-copy',type:'pattern',theme:'amerika',title:'Amerika · Neon hareket ve akış',summary:'Soyut ekspresyonizm ve dökme boyanın özgür jestlerinden esinlenen kurmaca su atölyesi. Gerçek serpme, geniş hareket ve boyasız akış.',visual:'spray',steps:[target(.24,.3,0,'İlk neon damla'),target(.76,.7,1,'Karşı renk damlası'),{...target(.24,.7,2,'Üçüncü renk ile geniş serpme'),tool:'spray',tolerance:85,pressure:[.45,.90]},{...target(.76,.3,1,'İkinci renk serpme'),tool:'spray',tolerance:85,pressure:[.45,.90]},path('stir',[.16,.22],[.84,.78],[.45,.9],'Shift+sol sürükle ile çapraz geniş akış (boya harcanmaz).'),{kind:'point',tool:'swirl',x:.5,y:.5,pressure:[.45,.88],tolerance:100,label:'Helezonla merkezde özgün girdap oluştur.'},{kind:'print',label:'Soyut akışı kâğıda aktar.'}]},
 {id:'needle-training',type:'training',theme:'osmanli',title:'Biz · Basınç ve doğrultu',summary:'Belirlenen çizgiyi doğru yönde, kontrollü açı ile çiz. Boya gerekmez.',visual:'line',steps:[path('needle',[.15,.5],[.85,.5],[.50,.72],'Biz ile çizginin başından sonuna ilerle. Shift+teker ile hafif temas (%50–72).')]},
 {id:'comb-training',type:'training',theme:'osmanli',title:'Tarak · Açı ve mesafe',summary:'Dişler yatay (0° veya 180°), hareket dikey. Kısa darbeler değil, tam çekiş.',visual:'vertical',steps:[path('comb',[.50,.18],[.50,.82],[.48,.82],'Tarak yönünü tekerlekle yatay ayarla, düz aşağı çek.',0)]},
 {id:'spray-training',type:'training',theme:'iran',title:'Fırça · Ritmik serpme',summary:'Üç hedefi fırça ile orta kuvvette serp. Her hedefte ayrı temas gerekir.',visual:'spray',steps:[[.24,.50],[.5,.5],[.76,.5]].map(([x,y],i)=>({kind:'point',tool:'spray',x,y,pressure:[.45,.80],tolerance:75,label:'Fırçayı hedef '+(i+1)+' noktasına serp.'}))}
];
export const ACADEMY_JOBS=patterns.filter(j=>THEMES[j.theme]).map(j=>({...j,tool:j.steps[0]?.tool,steps:j.steps.map(s=>({...s,from:s.from?{x:s.from[0],y:s.from[1]}:undefined,to:s.to?{x:s.to[0],y:s.to[1]}:undefined}))}));
export const academyJob=id=>ACADEMY_JOBS.find(j=>j.id===id)||null;
export const academyToolName=tool=>nameTool[tool]||tool;
function artColor(theme,index){return THEMES[theme]?.palette?.[index]?.[1]?.toLowerCase();}
function colorName(theme,index){return THEMES[theme]?.palette?.[index]?.[0]||'Seçilen renk';}
function angleDistance(a,b){const v=((a-b)%180+180)%180;return Math.min(v,180-v);}
function pressureQuality(value,range){if(!range)return 100;if(!finite(value))return 0;if(value>=range[0]&&value<=range[1])return 100;return clamp(100-500*Math.min(Math.abs(value-range[0]),Math.abs(value-range[1])));}
function normalizedEvent(e){return {x:e.x/W,y:e.y/H};}
export function normalizeAcademy(raw){
 const completed={};for(const j of ACADEMY_JOBS){const s=raw?.completed?.[j.id];if(s&&finite(s.best))completed[j.id]={best:score(s.best),attempts:Math.max(1,Math.floor(Number(s.attempts)||1))};}
 return {version:1,completed};
}
export class Academy{
 constructor(raw){this.state=normalizeAcademy(raw);this.session=null;}
 start(id){const job=academyJob(id);if(!job)return {ok:false,reason:'Görev bulunamadı.'};this.session={job,step:0,qualities:[],segment:null,feedback:'Görev başladı. '+job.steps[0].label,done:false};return {ok:true,job};}
 invalidate(){if(this.session){this.session=null;return true;}return false;}
 current(){const s=this.session;return s?{job:s.job,step:s.step,stepInfo:s.job.steps[s.step]||null,done:s.done,score:s.done?score(s.qualities.reduce((a,b)=>a+b,0)/s.qualities.length):null,feedback:s.feedback,progress:s.segment?Math.min(100,Math.round(100*s.segment.forward/s.segment.length)):null}:null;}
 advance(mark){const s=this.session;s.qualities.push(score(mark));s.step++;s.segment=null;if(s.step===s.job.steps.length){s.done=true;const result=score(s.qualities.reduce((a,b)=>a+b,0)/s.qualities.length),prior=this.state.completed[s.job.id];this.state.completed[s.job.id]={best:Math.max(prior?.best??0,result),attempts:(prior?.attempts??0)+1};s.feedback='Görev tamamlandı · '+result+'/100 · En iyi '+this.state.completed[s.job.id].best;return {changed:true,completed:true,score:result};}s.feedback=s.job.steps[s.step].label;return {changed:true,completed:false};}
 observe(e={}){
  const s=this.session;if(!s||s.done||e.mode!=='free'||e.theme!==s.job.theme)return {changed:false};
  const t=s.job.steps[s.step];if(t.kind==='print'){if(e.type==='print')return this.advance(score(e.quality??0));return {changed:false};}
  if(e.type!=='stroke'||!finite(e.x)||!finite(e.y))return {changed:false};
  if(e.tool!==t.tool){s.feedback='Önce '+academyToolName(t.tool)+' seç. '+t.label;return {changed:false};}
  const p=normalizedEvent(e);if(p.x<0||p.x>1||p.y<0||p.y>1)return {changed:false};
  const pressure=pressureQuality(e.pressure,t.pressure);
  if(t.kind==='point'){
   if(t.color!==undefined&&e.color?.toLowerCase()!==artColor(s.job.theme,t.color)){s.feedback='Bu hedef için '+colorName(s.job.theme,t.color)+' seç.';return {changed:false};}
   const d=distXY(p,t);if(d>t.tolerance){s.feedback='İşaretli hedefe yaklaş. Mesafe '+Math.round(d)+' piksel.';return {changed:false};}
   if(t.pressure&&pressure<60){s.feedback='Teması yumuşat veya artır (hedef %'+Math.round(t.pressure[0]*100)+'–'+Math.round(t.pressure[1]*100)+').';return {changed:false};}
   return this.advance(.75*(100-50*d/t.tolerance)+.25*pressure);
  }
  if(t.kind==='path'){
   if(t.angle!==undefined&&(!finite(e.angleDegrees)||angleDistance(e.angleDegrees,t.angle)>25)){s.feedback='Tarak yönü için tekerlekle '+t.angle+'°/'+(t.angle+180)+'° çizgisine yaklaş.';s.segment=null;return {changed:false};}
   if(pressure<65){s.feedback='Temas aralığını koru: %'+Math.round(t.pressure[0]*100)+'–'+Math.round(t.pressure[1]*100)+'.';s.segment=null;return {changed:false};}
   const ax=t.from.x*W,ay=t.from.y*H,bx=t.to.x*W,by=t.to.y*H,px=p.x*W,py=p.y*H,dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,forward=(px-ax)*ux+(py-ay)*uy,side=Math.abs((px-ax)*uy-(py-ay)*ux);
   const startTolerance=86,sideLimit=75;
   if(!s.segment){if(distXY(p,t.from)>startTolerance){s.feedback='Başlangıç işaretine dön; çizgiyi baştan sona takip et.';return {changed:false};}s.segment={length:len,forward:Math.max(0,forward),startForward:forward,lastForward:forward,last:p,path:0,accuracy:0,pressure:0,angle:0,count:0};return {changed:true};}
   const a=s.segment,step=distXY(p,a.last),increment=forward-a.lastForward,expected=finite(e.distance)?e.distance:step;
   // Large teleports and reversing do not earn training distance. New pass must start at source.
   if(side>sideLimit||forward< -startTolerance||forward>len+startTolerance||step>110||expected<.2||step>Math.max(14,expected*1.8+5)||increment< -8){s.segment=null;s.feedback='Çizgiyi kesintisiz, ok yönünde ve işaretli alan içinde izle.';return {changed:true};}
   if(increment<=0.2){a.last=p;a.lastForward=forward;return {changed:false};}
   a.forward=Math.max(a.forward,forward);a.lastForward=forward;a.last=p;a.path+=Math.min(step,expected*1.4);a.count++;a.accuracy+=clamp(100-75*side/sideLimit);a.pressure+=pressure;a.angle+=t.angle!==undefined?clamp(100-2*angleDistance(e.angleDegrees,t.angle)):100;
   if(a.forward>=len*.90&&a.forward-a.startForward>=len*t.minRatio&&a.path>=len*.70&&a.count>=4&&distXY(p,t.to)<=startTolerance){const direction=clamp(100*len/Math.max(a.path,len)),accuracy=a.accuracy/a.count,press=a.pressure/a.count,angle=a.angle/a.count;return this.advance(.4*accuracy+.25*press+.2*direction+.15*angle);}
   s.feedback='Yön doğru · '+Math.round(Math.min(100,100*a.forward/len))+'% mesafe';return {changed:false};
  }
  return {changed:false};
 }
}
export function localDay(date=new Date()){
 const d=date instanceof Date?date:new Date(date);if(!finite(d.getTime()))throw new Error('Geçersiz tarih.');
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
const twoColors=(theme,offset)=>{const p=THEMES[theme].palette;return [p[offset%p.length],p[(offset+2)%p.length]];};
const dailyIndex=date=>{const d=date.split('-').map(Number);return Math.floor(Date.UTC(d[0],d[1]-1,d[2])/86400000);};
const challengeTools=['needle','comb','swirl','stir'];
const legacyThemeKeys=['osmanli','iran','cin','japon','hint','arabic'];
const mod=(n,m)=>((n%m)+m)%m;
function themeForDay(index){const list=[...THEME_KEYS],block=Math.floor(index/list.length);let r=(Math.imul(block,2654435761)^0x62d7f3a1)>>>0;for(let i=list.length-1;i>0;i--){r=(Math.imul(r,1664525)+1013904223)>>>0;const j=r%(i+1);[list[i],list[j]]=[list[j],list[i]];}return list[mod(index,list.length)];}
export function dailyChallenge(date=new Date(),savedTheme=null){const day=localDay(date),n=dailyIndex(day),theme=THEMES[savedTheme]?savedTheme:themeForDay(n);return {id:'daily:'+day,type:'daily',day,theme,tool:challengeTools[mod(n,4)],colors:twoColors(theme,mod(n,4)),title:'Günün deseni · '+THEMES[theme].name,goal:70};}
export function personalChallenge(theme='osmanli'){if(!THEMES[theme])theme='osmanli';return {id:'personal:'+theme,type:'personal',theme,tool:'needle',colors:twoColors(theme,0),title:'Kişisel rekor · '+THEMES[theme].name,goal:75};}
const normalizeResult=x=>x&&finite(x.best)?{best:score(x.best),attempts:Math.max(1,Math.floor(Number(x.attempts)||1)),fingerprint:cleanId(x.fingerprint)?x.fingerprint:'',date:typeof x.date==='string'?x.date.slice(0,10):'',theme:THEME_KEYS.includes(x.theme)?x.theme:null}:null;
export class ChallengeBook{
 constructor(raw){this.state={version:1,days:{},personal:{}};for(const [k,v] of Object.entries(raw?.days||{})){const s=normalizeResult(v);if(s&&/^\d{4}-\d{2}-\d{2}$/.test(k))this.state.days[k]=s;}for(const theme of THEME_KEYS){const s=normalizeResult(raw?.personal?.[theme]);if(s)this.state.personal[theme]=s;}this.session=null;}
 daily(date=new Date()){const day=localDay(date),saved=this.state.days[day],legacy=saved&&!saved.theme?legacyThemeKeys[mod(dailyIndex(day),legacyThemeKeys.length)]:null;return dailyChallenge(date,saved?.theme||legacy);}
 start(kind,theme,date=new Date()){const job=kind==='daily'?this.daily(date):kind==='personal'?personalChallenge(theme):null;if(!job)return {ok:false,reason:'Meydan okuma bulunamadı.'};this.session={job,touches:0,shaping:0,submitted:false,feedback:'İstenen renk ve aleti kullan, sonra kâğıda aktar.'};return {ok:true,job};}
 invalidate(){if(!this.session)return false;this.session=null;return true;}
 observe(e){const s=this.session;if(!s||s.submitted||e.mode!=='free'||e.theme!==s.job.theme||e.type!=='stroke')return false;s.touches++;if(e.tool===s.job.tool&&e.distance>0)s.shaping++;return true;}
 submit({pixels,width,height,theme,mode,worked,technique,paperQuality,prepQuality,date=new Date()}={}){
  const s=this.session;if(!s||s.submitted||mode!=='free'||theme!==s.job.theme)return null;
  if(s.job.type==='daily'&&localDay(date)!==s.job.day){this.session=null;return {ok:false,reason:'Yeni gün başladı. Bugünün görevini seç.'};}
  if(s.touches<4||s.shaping<2||worked<4){s.feedback='En az dört dokunuş ve hedef aletle iki gerçek çekiş gerekli.';return {ok:false,reason:s.feedback};}
  const evaluation=evaluateArtwork({pixels,width,height,order:{theme,colors:s.job.colors,min:52},worked,technique,paperQuality,prepQuality});
  // Scores are actually evaluated from supplied artwork. Failing the goal still records a personal best.
  if(!pixels?.length||!evaluation.fingerprint||evaluation.fingerprint==='empty')return {ok:false,reason:'Kâğıda aktarılmış geçerli eser gerekli.'};
  const adjusted=score(evaluation.score*.8+20*Math.min(1,s.shaping/6)),bucket=s.job.type==='daily'?this.state.days:this.state.personal,key=s.job.type==='daily'?s.job.day:theme,prior=bucket[key],record=!prior||adjusted>prior.best;
  bucket[key]={best:record?adjusted:prior.best,attempts:(prior?.attempts??0)+1,date:record?localDay(date):prior.date,fingerprint:record?evaluation.fingerprint:prior.fingerprint,theme};
  if(s.job.type==='daily'&&Object.keys(this.state.days).length>366){const old=Object.keys(this.state.days).sort()[0];delete this.state.days[old];}
  s.submitted=true;s.feedback='Skor '+adjusted+'/100 · '+(record?'Yeni kişisel rekor!':'Rekor: '+prior.best)+(adjusted>=s.job.goal?' · Hedef tamam!':' · Hedef '+s.job.goal+'.');
  return {ok:true,score:adjusted,best:bucket[key].best,record,goalReached:adjusted>=s.job.goal,reason:s.feedback,evaluation};
 }
}
export const FRAMES=[
 {id:'none',name:'Çerçevesiz',color:'transparent'},
 {id:'gold',name:'Altın varak',color:'#b58a43'},
 {id:'oak',name:'Ceviz ahşap',color:'#6a452b'},
 {id:'ink',name:'Mat mürekkep',color:'#181a20'},
 {id:'ivory',name:'Fildişi paspartu',color:'#e9ddbf'}
];
const hash=v=>{let h=2166136261;for(let i=0;i<v.length;i++)h=Math.imul(h^v.charCodeAt(i),16777619);return (h>>>0).toString(36);};
export const galleryKey=art=>cleanId(art?.id)?art.id:'legacy-'+hash([art?.theme,art?.title,art?.date,art?.thumb?.slice(-250)].join('|'));
export function normalizeGalleryStudio(raw){const frames=Object.create(null);for(const [id,v] of Object.entries(raw?.frames||{}))if(cleanId(id)&&FRAMES.some(f=>f.id===v))frames[id]=v;const entries=(Array.isArray(raw?.entries)?raw.entries:[]).filter(e=>e&&cleanId(e.id)&&cleanId(e.galleryId)&&THEME_KEYS.includes(e.theme)&&finite(e.score)&&/^\d{4}-\d{2}$/.test(e.period)).slice(0,300).map(e=>({...e,score:score(e.score),title:String(e.title||'Ebru eseri').slice(0,120)}));return {version:1,frames,entries};}
export class GalleryStudio{
 constructor(raw){this.state=normalizeGalleryStudio(raw);}
 frame(art){return FRAMES.find(f=>f.id===this.state.frames[galleryKey(art)])||FRAMES[0];}
 setFrame(art,id){if(!art||!FRAMES.some(f=>f.id===id))return false;this.state.frames[galleryKey(art)]=id;return true;}
 enter(art,{date=new Date()}={}){if(!art||!THEME_KEYS.includes(art.theme)||!finite(art.score)||art.score<0)return {ok:false,reason:'Yarışmaya değerlendirilmiş bir eser ekle.'};const period=localDay(date).slice(0,7),galleryId=galleryKey(art),identity=cleanId(art.fingerprint)?art.theme+':'+art.fingerprint:galleryId,id=period+':'+identity;if(this.state.entries.some(e=>e.id===id))return {ok:false,reason:'Bu eser bu ay zaten yarışmada.'};if(this.state.entries.length>=300)return {ok:false,reason:'Yerel yarışma kayıt sınırı dolu.'};this.state.entries.push({id,galleryId,theme:art.theme,title:String(art.title||'Ebru eseri').slice(0,120),score:score(art.score),period,date:localDay(date)});return {ok:true,reason:'Eser bu ayın yerel kişisel yarışmasına eklendi.'};}
 leaderboard(date=new Date()){const period=localDay(date).slice(0,7);return this.state.entries.filter(e=>e.period===period).sort((a,b)=>b.score-a.score||a.date.localeCompare(b.date)||a.id.localeCompare(b.id));}
}
