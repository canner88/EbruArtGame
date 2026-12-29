// Deterministic scoring and local career mastery; no network or real-money rewards.
import {scoreArt} from './workshop.js';
import {hexRgb} from './engine.js';
import {THEME_KEYS} from './themes.js';
const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
const whole=(v)=>Math.round(clamp(v,0,100));
const arr=x=>Array.isArray(x)?x:[];
const count=x=>Math.max(0,Math.floor(Number.isFinite(x)?x:0));
const keyOf=x=>typeof x==='string'&&x.length>0&&x.length<160?x:null;
const themes=THEME_KEYS;
const toolNames=['drop','spray','needle','comb','swirl','stir','air','dispersant','broad','soap','mask','pressure'];
const normalizeQuality=(v,fallback)=>Number.isFinite(v)?clamp(v):Number.isFinite(v?.score)?clamp(v.score):Number.isFinite(v?.quality)?clamp(v.quality):fallback;
export const STARS=(score)=>score>=90?5:score>=75?4:score>=55?3:score>=35?2:score>0?1:0;
export const CRITERIA=[
 {id:'color',label:'Renk uyumu',weight:.25},
 {id:'composition',label:'Desen ve kompozisyon',weight:.25},
 {id:'technique',label:'Alet hâkimiyeti',weight:.20},
 {id:'detail',label:'Pigment sınırları',weight:.15},
 {id:'print',label:'Baskı bütünlüğü',weight:.15}
];
export function createTechniqueLog(){return {touches:0,tools:{},distance:0,colors:[],visited:[],pressureSum:0,pressureCount:0,loaded:0};}
export function cloneTechniqueLog(log){const a=log||createTechniqueLog();return {touches:count(a.touches),tools:{...(a.tools||{})},distance:Math.max(0,Number(a.distance)||0),colors:[...arr(a.colors)].slice(0,24),visited:[...arr(a.visited)].slice(0,24),pressureSum:Math.max(0,Number(a.pressureSum)||0),pressureCount:count(a.pressureCount),loaded:count(a.loaded)};}
export function recordTechnique(log,{tool,x,y,color,distance=0,pressure,loaded=false,width=960,height=640}={}){
 if(!log||!toolNames.includes(tool))return log;
 log.touches=count(log.touches)+1;log.tools[tool]=count(log.tools[tool])+1;const logicalWidth=width<=1?960:width,logicalHeight=height<=1?640:height;log.distance+=clamp(distance,0,Math.hypot(logicalWidth,logicalHeight))/Math.max(1,logicalWidth);
 if((['drop','spray','broad'].includes(tool))&&typeof color==='string'&&!log.colors.includes(color)&&log.colors.length<24)log.colors.push(color);
 if(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&y>=0&&x<=width&&y<=height){const cell=Math.min(5,Math.floor(x/width*6))+6*Math.min(3,Math.floor(y/height*4));if(!log.visited.includes(cell))log.visited.push(cell);}
 if(Number.isFinite(pressure)){log.pressureSum+=clamp(pressure,0,1);log.pressureCount++;}
 if(loaded)log.loaded++;return log;
}
function analyzePixels(pixels,width,height,order){
 const valid=pixels?.length>=width*height*4&&width>0&&height>0;
 if(!valid)return {legacy:{score:0,ratios:[0,0]},coverage:0,contrast:0,edges:0,firmEdges:0,fingerprint:'empty'};
 const targets=order?.colors?.map(c=>hexRgb(c[1]))||[];
 const legacy=targets.length===2?scoreArt(pixels,order):{score:0,ratios:[0,0]};
 const nx=Math.min(120,width),ny=Math.min(84,height),fine=Math.max(1,Math.round(Math.min(width,height)/320));
 const cells=new Uint8Array(96);let all=0,edge=0,strong=0,lmin=255,lmax=0,hash=2166136261;
 const dist=(i,j)=>Math.sqrt((pixels[i]-pixels[j])**2+(pixels[i+1]-pixels[j+1])**2+(pixels[i+2]-pixels[j+2])**2);
 for(let sy=0;sy<ny;sy++)for(let sx=0;sx<nx;sx++){
  const x=Math.min(width-1,Math.floor((sx+.5)*width/nx)),y=Math.min(height-1,Math.floor((sy+.5)*height/ny)),i=(y*width+x)*4;
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2],l=.2126*r+.7152*g+.0722*b;
  lmin=Math.min(lmin,l);lmax=Math.max(lmax,l);hash=Math.imul(hash^(r<<16|g<<8|b),16777619)>>>0;all++;
  if(targets.some(c=>(r-c[0])**2+(g-c[1])**2+(b-c[2])**2<65**2))cells[Math.min(11,Math.floor(sx/nx*12))+12*Math.min(7,Math.floor(sy/ny*8))]=1;
  const j=(y*width+Math.min(width-1,x+fine))*4,k=(Math.min(height-1,y+fine)*width+x)*4;
  const d=Math.max(dist(i,j),dist(i,k));if(d>12)edge++;if(d>30)strong++;
 }
 return {legacy,coverage:cells.reduce((s,c)=>s+c,0)/cells.length,contrast:(lmax-lmin)/255,edges:edge/all,firmEdges:strong/all,fingerprint:width.toString(36)+'-'+height.toString(36)+'-'+hash.toString(36)};
}
function criterion(id,score,feedback){const c=CRITERIA.find(x=>x.id===id);const s=whole(score);return {...c,score:s,stars:STARS(s),feedback};}
export function evaluateArtwork({pixels,width,height,order,worked=0,technique,paperQuality,prepQuality,paper}={}){
 width=count(width);height=count(height);const data=analyzePixels(pixels,width,height,order),log=cloneTechniqueLog(technique);
 const work=Math.max(count(worked),log.touches),r=data.legacy.ratios||[0,0],hasColor=r.some(x=>x>.005);
 const requested=order?.colors?.map(x=>x[0])||['İlk renk','İkinci renk'];
 const balance=r[0]+r[1]>0?1-Math.abs(r[0]-r[1])/(r[0]+r[1]):0;
 const color=criterion('color',data.legacy.score,requested.map((c,i)=>c+': %'+(100*(r[i]||0)).toFixed(1)).join(' · ')+(data.legacy.score<(order?.min??52)?' — Siparişin iki rengini artır.':' — Sipariş renkleri yeterli.'));
 const composition=criterion('composition',hasColor?35+25*balance+25*Math.min(1,data.coverage/.45)+15*Math.min(1,data.contrast/.55):0,'İstenen tonlar '+Math.round(data.coverage*96)+'/96 bölgeye yayılmış; renk dengesi %'+Math.round(balance*100)+'. '+(balance<.35?'İkinci rengi daha dengeli dağıt.':'Desenin odak noktasını koru.'));
 const toolTypes=Object.values(log.tools).filter(v=>v>0).length,shaping=count(log.tools.needle)+count(log.tools.comb)+count(log.tools.swirl)+count(log.tools.stir)+count(log.tools.air)+count(log.tools.mask)+count(log.tools.dispersant);
 const skill=work>0?35+27*Math.min(1,work/16)+12*Math.min(1,log.distance/1.5)+10*Math.min(1,toolTypes/3)+8*Math.min(1,log.visited.length/10)+8*Math.min(1,shaping/6):0;
 const prep=normalizeQuality(prepQuality,null);
 const techniqueResult=criterion('technique',work>0?(prep===null?skill:skill*.9+prep*.1):0,work+' dokunuş'+(toolTypes?' · '+toolTypes+' teknik · '+Math.round(log.distance*100)+'% tekne genişliği kadar çekiş':'')+'. '+(work<4?'Aletlerle kontrollü yeni dokunuşlar ekle.':shaping>=3?'Boya ve biçimlendirme birlikte kullanılmış.':'Biz, tarak veya akışla biçimlendir.')+(prep!==null?' Hazırlık: '+Math.round(prep)+'/100.':''));
 // A sampled local-contrast measure, not an assertion of artistic value or calibrated chemistry.
 const edgeSignal=Math.min(1,data.edges/.065),firmSignal=Math.min(1,data.firmEdges/.025);
 const detail=criterion('detail',hasColor?38+30*edgeSignal+20*firmSignal+12*Math.min(1,data.contrast/.55):0,'Yerel geçişler %'+(data.edges*100).toFixed(1)+'; belirgin sınırlar %'+(data.firmEdges*100).toFixed(1)+'. '+(edgeSignal<.4?'Renk geçişlerini ve ayrıntıyı artırmayı dene.':'İnce renk geçişleri görünüyor.'));
 const retention=Number.isFinite(paper?.effect?.retention)?(paper.effect.retention*100):88;
 const printScore=normalizeQuality(paperQuality,retention);
 const print=criterion('print',printScore,'Aktarım puanı '+Math.round(printScore)+'/100. '+(printScore>=90?'Kâğıt, renkleri iyi taşıdı.':printScore>=65?'Küçük aktarım kusurları; yerleştirme ve kaldırmayı yavaşlat.':'Kâğıt yerleştirme, bekleme ve kaldırma adımlarını yeniden dene.'));
 const criteria=[color,composition,techniqueResult,detail,print],score=whole(criteria.reduce((s,c)=>s+c.score*c.weight,0));
 const minimums=order?.criteriaMin||order?.minStars||{};const issues=[];
 if(!work)issues.push('Önce kendi dokunuşunu yap.');
 if(color.score<(order?.min??52))issues.push('Renk uyumu en az '+(order?.min??52)+' olmalı.');
 if(techniqueResult.score<35)issues.push('Alet hâkimiyeti için daha fazla kontrollü çalışma yap.');
 if(print.score<50)issues.push('Baskı bütünlüğü en az 50/100 olmalı.');
 for(const c of criteria){const target=Number(minimums[c.id]);if(Number.isFinite(target)&&target>0&&c.stars<target)issues.push(c.label+' için '+Math.min(5,Math.ceil(target))+' yıldız gerekiyor.');}
 if(Number.isFinite(order?.overallMin)&&score<order.overallMin)issues.push('Genel puan en az '+order.overallMin+' olmalı.');
 return {score,stars:STARS(score),criteria,eligible:issues.length===0,reason:issues.length?issues.join(' '):'Sipariş için gereken temel kalite sağlandı.',issues,colorScore:color.score,ratios:r,fingerprint:data.fingerprint};
}
export const RANKS=[{name:'Çırak',xp:0},{name:'Kalfa',xp:220},{name:'Nakkaş',xp:500},{name:'Usta',xp:950},{name:'Başusta',xp:1700},{name:'Üstat',xp:3000}];
export const ACHIEVEMENTS=[
 {id:'first-order',title:'İlk Sipariş',detail:'Bir kariyer siparişini tamamla.'},
 {id:'five-stars',title:'Kusursuz İş',detail:'Tek siparişte beş kriterin her birinden en az 4 yıldız al.'},
 {id:'paper-master',title:'Kâğıt Ustası',detail:'Kariyerde 90 ve üzeri baskı bütünlüğüyle teslim et.'},
 {id:'silk-road',title:'İpek Yolu',detail:'Üç farklı bölgede kariyer siparişi tamamla.'},
 {id:'world-atlas',title:'Altı Kültür Ustası',detail:'Altı farklı bölgede kariyer siparişi tamamla.'},
 {id:'world-master-10',title:'Dünya Sanat Ustası',detail:'On farklı atölyenin tamamında kariyer siparişi tamamla.'},
 {id:'first-show',title:'İlk Sergi',detail:'Kabul edilmiş bir kariyer eserini sergiye ekle.'},
 {id:'collector',title:'Sergi Sahibi',detail:'Üç farklı eseri sergiye ekle.'},
 {id:'master-xp',title:'Ustalık Yolunda',detail:'1000 deneyim puanına ulaş.'}
];
export function normalizeMastery(raw,legacy={}){
 const valid=raw&&typeof raw==='object';
 const deliveries=Object.create(null);
 if(valid&&raw.deliveries&&typeof raw.deliveries==='object')for(const [k,v] of Object.entries(raw.deliveries)){
  if(!keyOf(k)||!v||!themes.includes(v.theme))continue;
  deliveries[k]={theme:v.theme,score:whole(v.score),stars:Math.min(5,count(v.stars)),fingerprint:keyOf(v.fingerprint)||'',date:typeof v.date==='string'?v.date.slice(0,10):''};
 }
 const achievements=arr(raw?.achievements).filter(x=>ACHIEVEMENTS.some(a=>a.id===x));
 const exhibits=arr(raw?.exhibits).filter(x=>x&&keyOf(x.id)&&themes.includes(x.theme)).slice(0,50).map(x=>({id:x.id,theme:x.theme,title:typeof x.title==='string'?x.title.slice(0,120):'Ebru eseri',galleryId:keyOf(x.galleryId)||null,score:whole(x.score),stars:Math.min(5,count(x.stars)),date:typeof x.date==='string'?x.date.slice(0,10):''}));
 const legacyCount=count(legacy.completed);const xp=valid?count(raw.xp):legacyCount*50+Math.min(legacyCount*10,count(legacy.reputation)*2);
 return {version:1,xp,legacyCompleted:valid?count(raw.legacyCompleted):legacyCount,deliveries,achievements:[...new Set(achievements)],exhibits};
}
const nowDate=()=>new Date().toISOString().slice(0,10);
const rankFor=xp=>RANKS.reduce((current,r)=>xp>=r.xp?r:current,RANKS[0]);
export class Mastery{
 constructor(raw,legacy){this.state=normalizeMastery(raw,legacy);}
 get progress(){const {xp,deliveries,achievements,exhibits,legacyCompleted}=this.state;const rank=rankFor(xp),index=RANKS.indexOf(rank),next=RANKS[index+1]||null;return {xp,rank:rank.name,next:next?.name||null,nextXP:next?.xp??xp,percent:next?Math.round(100*(xp-rank.xp)/(next.xp-rank.xp)):100,delivered:Object.keys(deliveries).length+legacyCompleted,regions:new Set(Object.values(deliveries).map(x=>x.theme)).size,totalRegions:themes.length,achievements:achievements.length,totalAchievements:ACHIEVEMENTS.length,exhibits:exhibits.length};}
 unlock(id){if(!this.state.achievements.includes(id))this.state.achievements.push(id);}
 recordDelivery({orderKey,theme,evaluation,mode}={}){
  if(mode!=='career'||!keyOf(orderKey)||!themes.includes(theme)||!evaluation?.eligible)return {ok:false,gain:0,reason:'Yalnız kabul edilmiş kariyer siparişleri deneyim kazandırır.'};
  if(Object.hasOwn(this.state.deliveries,orderKey))return {ok:false,gain:0,reason:'Bu siparişin deneyim puanı daha önce kazanıldı.'};
  const before=[...this.state.achievements],score=whole(evaluation.score),stars=Math.min(5,count(evaluation.stars)),gain=25+Math.round(score*.65);
  this.state.deliveries[orderKey]={theme,score,stars,fingerprint:keyOf(evaluation.fingerprint)||'',date:nowDate()};
  this.state.xp+=gain;this.unlock('first-order');if(arr(evaluation.criteria).length===5&&evaluation.criteria.every(c=>c.stars>=4))this.unlock('five-stars');
  if(evaluation.criteria?.find(c=>c.id==='print')?.score>=90)this.unlock('paper-master');
  if(this.progress.regions>=3)this.unlock('silk-road');if(this.progress.regions>=6)this.unlock('world-atlas');if(this.progress.regions>=10)this.unlock('world-master-10');if(this.state.xp>=1000)this.unlock('master-xp');
  return {ok:true,gain,unlocked:this.state.achievements.filter(x=>!before.includes(x)),rank:this.progress.rank,reason:'+'+gain+' deneyim puanı'};
 }
 recordExhibition({id,theme,title,galleryId,evaluation,mode,orderKey}={}){
  if(mode!=='career'||!themes.includes(theme)||!evaluation?.eligible)return {ok:false,reason:'Sergi için önce kariyer siparişini kabul ettir.'};
  const accepted=this.state.deliveries[orderKey];if(!accepted||accepted.theme!==theme||accepted.fingerprint!==evaluation.fingerprint||!evaluation.fingerprint)return {ok:false,reason:'Bu eserin kabul edilmiş siparişi bulunamadı.'};
  const ref=theme+':'+evaluation.fingerprint;
  if(this.state.exhibits.some(x=>x.id===ref))return {ok:false,reason:'Bu eser zaten sergide.'};
  if(this.state.exhibits.length>=50)return {ok:false,reason:'Sergideki 50 eserlik sınır dolu.'};
  this.state.exhibits.unshift({id:ref,theme,title:typeof title==='string'?title.slice(0,120):'Ebru eseri',galleryId:keyOf(galleryId)||keyOf(id),score:whole(evaluation.score),stars:Math.min(5,count(evaluation.stars)),date:nowDate()});
  this.unlock('first-show');if(this.state.exhibits.length>=3)this.unlock('collector');
  return {ok:true,gain:0,reason:'Eser yerel sergiye eklendi.'};
 }
}
