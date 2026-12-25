// Country-specific exercises model real gestures through existing physics events.
// No automatic painting, no historic recipe claim, no cultural completion from preset images.
const W=960,H=640,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const point=e=>Number.isFinite(e.x)&&Number.isFinite(e.y)&&e.x>=0&&e.x<=W&&e.y>=0&&e.y<=H;
const tone=c=>{const m=/^#([0-9a-f]{6})$/i.exec(c||'');if(!m)return null;const n=parseInt(m[1],16);return (.2126*(n>>16)+.7152*(n>>8&255)+.0722*(n&255))/255;};
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<=r;
const outer=e=>e.x<250||e.x>710||e.y<170||e.y>470;
const low=e=>e.y>315;
const stage=(id,title,hint,rule)=>({id,title,hint,rule});
const bath=(min,max,hint)=>stage('bath','Banyoyu hazırla',hint,(s,e)=>{
 if(e.type!=='bath'&&e.type!=='prep')return null;
 const good=Number.isFinite(e.kitre)&&e.kitre>=min&&e.kitre<=max;
 return {done:good,progress:good?'Uygun kıvam':'Hedef '+Math.round(min*100)+'–'+Math.round(max*100)+'%; simülasyon ayarı.'};
});
function deposit({id='deposit',title,hint,tools=['drop','spray'],n=3,colors=2,zone=()=>true,spacing=35}){
 return stage(id,title,hint,(s,e)=>{
  if(e.type!=='stroke'||!tools.includes(e.tool)||!point(e)||tone(e.color)===null)return null;
  if(!zone(e))return {done:false,progress:'Bu görevde hedef alanı kullan.'};
  if(s.points.some(a=>near(a,e,spacing)))return {done:false,progress:'Biraz daha uzakta yeni bir damla bırak.'};
  s.points.push({x:e.x,y:e.y,color:e.color});const count=new Set(s.points.map(p=>p.color.toLowerCase())).size;
  return {done:s.points.length>=n&&count>=colors,progress:Math.min(n,s.points.length)+'/'+n+' farklı konum · '+Math.min(colors,count)+'/'+colors+' renk'};
 });
}
function rings({title,hint,n=3,r=55,alternateTone=false}){
 return stage('rings',title,hint,(s,e)=>{
  if(e.type!=='stroke'||e.tool!=='drop'||!point(e)||tone(e.color)===null)return null;
  const a=s.points[0],previous=s.points.at(-1);
  if(a&&!near(a,e,r))return {done:false,progress:'İlk halkanın merkezine dön.'};
  if(previous&&previous.color.toLowerCase()===e.color.toLowerCase())return {done:false,progress:'Sıradaki halkada farklı renk seç.'};
  if(alternateTone&&previous&&(tone(previous.color)>.55)===(tone(e.color)>.55))return {done:false,progress:'Koyu mürekkep ile açık Kâğıt rengini dönüşümlü kullan.'};
  if(alternateTone&&!previous&&tone(e.color)>.45)return {done:false,progress:'İlk halkada koyu Sumi veya İndigo seç.'};
  s.points.push({x:e.x,y:e.y,color:e.color});return {done:s.points.length>=n,progress:s.points.length+'/'+n+' yakın, dönüşümlü halka'};
 });
}
function motion({id='motion',title,hint,tools=['needle'],goal=100,zone=()=>true,maxStep=65,minPoints=3,regions=false}){
 return stage(id,title,hint,(s,e)=>{
  if(e.type!=='stroke'||!tools.includes(e.tool)||!point(e))return null;
  if(!zone(e))return {done:false,progress:'Ucu çalışma alanına geri getir.'};
  const d=clamp(Number(e.distance)||0,0,maxStep);if(!d)return {done:false,progress:'Ucu basılı tutup yavaşça sürükle.'};
  if(s.points.every(a=>!near(a,e,10)))s.points.push({x:e.x,y:e.y});
  s.distance+=d;const sectors=new Set(s.points.map(p=>(p.x>=W/2?1:0)+(p.y>=H/2?2:0))).size;
  return {done:s.distance>=goal&&s.points.length>=minPoints&&(!regions||sectors>=2),progress:Math.min(goal,Math.floor(s.distance))+'/'+goal+' kontrollü çekiş · '+Math.min(minPoints,s.points.length)+'/'+minPoints+' farklı iz'};
 });
}
const print=stage('print','Kâğıda temiz aktar','Kâğıda al; yerleştir, kaldır, kurut. Baskı bittiğinde görev tamamlanır.',(s,e)=>{
 if(e.type!=='print'||e.cancelled)return null;
 if(Number.isFinite(e.quality)){const q=e.quality<=1?e.quality*100:e.quality;if(q<50)return {done:false,progress:'Aktarım kalitesi '+Math.round(q)+'%; daha dengeli ve kabarcıksız aktar.'};}
 return {done:true,progress:'Baskı tamamlandı.'};
});
export const CULTURE_CHALLENGES={
 osmanli:{id:'osmanli-cicek',title:'Karanfil hazırlık ustası',subtitle:'Ritmik serpme, halka katmanları, ince biz',tools:['Gül dalı / at kılı fırça (Serpme)','Damlalık','İnce biz','Emici ebru kâğıdı'],materials:'Kıvamlı banyo, pigment, öd ve emici kâğıt.',note:'Karanfil tekniğine hazırlık; oyuncunun gerçek serpme, damlatma ve biz hareketleriyle ilerler.',steps:[
  bath(.50,.80,'Ayarlar > Tekne fiziği veya malzeme hazırlığı ile %50–80 kıvam seç; değerler oyun içindir.'),
  deposit({title:'Battal zemin',hint:'Serpme fırçasıyla aralıklı 3 yerde en az 2 renk kullan.',tools:['spray'],n:3,colors:2,spacing:42}),
  rings({title:'Çiçeğin renk halkaları',hint:'Damlalıkla aynı merkez yakınında 3 dönüşümlü renk bırak.',n:3,r:52}),
  motion({title:'Taç ve yaprak uçları',hint:'Bizle farklı yönlere küçük kontrollü çekişler yap.',goal:95,minPoints:4,maxStep:35}),
  print]},
 iran:{id:'iran-bordur',title:'Bulutlu şiir bordürü',subtitle:'Seyrek bulut, çevrede damar, boş merkez',tools:['İnce serpme fırçası','Biz','Emici albüm kâğıdı'],materials:'Yumuşak firuze/lapis/krem pigmentleri, kıvamlı banyo.',note:'İran Abrī kitap bordürü estetiği; kesme ve altın bezeme yerine sıvı aşamasında çevreye odaklanır.',steps:[
  bath(.52,.85,'%52–85 kıvam hedefi; tarihî reçete değil.'),
  deposit({title:'Merkezin çevresinde bulutlar',hint:'Çırak/serpme fırçasıyla kenarlara 4 ayrı renk kümesi, en az 2 renk; merkezi boş bırak.',tools:['spray','drop'],n:4,colors:2,zone:outer,spacing:75}),
  motion({title:'İnce bordür damarları',hint:'Bizle yalnız kenar bölgelerinde uzun çekişler yap; ortayı kesme.',goal:160,zone:outer,minPoints:5}),
  print]},
 cin:{id:'cin-sis',title:'Sisli su vadileri',subtitle:'Koyu/açık mürekkep adaları, aşağıda yumuşak akış',tools:['Damlalık / serpme','Su yönlendirme (Shift+sol) veya ince biz','Emici Xuan benzeri kâğıt'],materials:'Açık porselen ve koyu mürekkep tonları, daha akışkan su.',note:'Su baskısı ve modern mürekkep estetiğinden esin; her Çin mürekkep sanatı ebru değildir.',steps:[
  bath(.12,.42,'Daha akışkan banyo için %12–42 kıvam ayarla.'),
  stage('tonal','Sis ve kaya kontrastı','Teknenin alt yarısına koyu mürekkep ve açık porselen renginden ayrı 4 damla bırak; üstte sis boşluğu kalsın.',(s,e)=>{
   if(e.type!=='stroke'||e.tool!=='drop'||!point(e)||tone(e.color)===null)return null;
   if(!low(e))return {done:false,progress:'Alt yarıyı kullan, üstte boşluk kalsın.'};
   if(s.points.some(p=>near(p,e,48)))return {done:false,progress:'Kaya adaları arasında boşluk bırak.'};
   s.points.push({x:e.x,y:e.y,color:e.color});const dark=s.points.filter(p=>tone(p.color)<.32).length,light=s.points.filter(p=>tone(p.color)>.65).length;
   return {done:dark>=2&&light>=2,progress:'Koyu '+Math.min(2,dark)+'/2 · açık '+Math.min(2,light)+'/2'};
  }),
  motion({title:'Vadi ve su yönü',hint:'Shift+sol sürükle veya bizle alt yarıda 4 ayrı yumuşak çekiş yap.',tools:['stir','needle'],goal:130,zone:low,maxStep:40,minPoints:4}),
  print]},
 japon:{id:'japon-halka',title:'Sessiz halkaların ustası',subtitle:'Sade su, dönüşümlü açık-koyu halkalar, hassas çekiş',tools:['Damlalık / Sumi','Şeffaf dispersan aracı','İnce biz','Washi kâğıdı'],materials:'Sumi/indigo ve dispersan etkisi; sade suyu temsil eden düşük kıvam.',note:'Gerçek sumi–dispersan ilkesinden esinlenen alıştırma. Şeffaf dispersan, pigmenti iten açık bazlı nitel yüzey modelidir; gerçek kimya ve eşzamanlı çift el fiziksel ölçümü değildir.',steps:[
  bath(0,.20,'Sade suyu temsil etmek için kıvamı %0–20 tut.'),
  stage('ink-dispersant','Dört dönüşümlü ince halka','Aynı noktada önce koyu Sumi veya İndigo damlat. Sonra Şeffaf dispersan aracıyla dokun; sırayı bir kez daha tekrarla.',(s,e)=>{
   if(e.type!=='stroke'||!['drop','dispersant'].includes(e.tool)||!point(e))return null;
   const first=s.points[0],ink=s.points.length%2===0;
   if(first&&!near(first,e,36))return {done:false,progress:'İlk halkanın merkez yakınında kal.'};
   if(ink&&(e.tool!=='drop'||tone(e.color)===null||tone(e.color)>.45))return {done:false,progress:'Sırada koyu Sumi/İndigo damlası var.'};
   if(!ink&&e.tool!=='dispersant')return {done:false,progress:'Şimdi Şeffaf dispersan aracını seç.'};
   s.points.push({x:e.x,y:e.y,tool:e.tool});return {done:s.points.length>=4,progress:s.points.length+'/4 temas · '+(s.points.length%2?'sırada dispersan':'sırada koyu mürekkep')};
  }),
  motion({title:'Nazik kıvrımlar',hint:'İnce bizle küçük, 3 farklı çekiş yap; çok geniş kuvvet kullanma.',tools:['needle','stir'],goal:42,minPoints:3,maxStep:18}),
  print]},
 hint:{id:'hint-damar',title:'Deccan mermer damarları',subtitle:'Katmanlı renk, tarakla damar ritmi, ince detay',tools:['Serpme veya damlalık','Tarak','İnce biz','El yapımı kâğıt'],materials:'Mineral renkler, kıvamlı banyo ve emici kâğıt.',note:'Tarihî Deccan minyatürlerinde desen ve maskeler kullanılır. Bu egzersiz gerçek maske yerine sıvı damar hazırlığına odaklanır.',steps:[
  bath(.45,.78,'Orta-kıvamlı banyoyu %45–78 aralığına getir.'),
  deposit({title:'Mücevher pigment katmanları',hint:'Safran, tavuskuşu, mor gibi 3 farklı renkle 4 ayrı bölgeye pigment bırak.',n:4,colors:3,spacing:50}),
  motion({title:'Tarakla taş damarları',hint:'Tarakla 2 farklı tekne bölgesinde damarları çek.',tools:['comb'],goal:150,minPoints:4,regions:true}),
  motion({id:'detail',title:'Nim-qalam esintili ince iz',hint:'Bizle 3 ayrı küçük ayrıntıyı tamamla; bu su üstünde hazırlık çalışmasıdır.',goal:50,minPoints:3,maxStep:25}),
  print]},
 arabic:{id:'arabic-rozet',title:'Koyu suda özgün arabesk',subtitle:'Negatif koyu alan, parlak kontrast, helezon ve tarama',tools:['Damlalık / serpme','Helezon','Tarak','Emici kâğıt'],materials:'Koyu baz, altın ve krem gibi parlak renkler, kıvamlı banyo.',note:'Çağdaş anlatı ebrusu ve Arap geometrik bezemesi esinli oyun etkinliği; ayrı tarihî Arap ebru geleneği iddiasında bulunmaz.',steps:[
  bath(.55,.85,'Koyu zeminde kontrol için %55–85 kıvam kullan.'),
  deposit({title:'Parlak renk adaları',hint:'Koyu baz üzerinde altın, krem ve açık tonlarla 3 ayrı konumda 2 farklı renk oluştur.',n:3,colors:2,zone:e=>tone(e.color)>.50,spacing:60}),
  stage('swirl','Rozet kıvrımları','Helezonla birbirine çok yakın olmayan 3 nokta seç.',(s,e)=>{
   if(e.type!=='stroke'||e.tool!=='swirl'||!point(e))return null;
   if(s.points.some(p=>near(p,e,100)))return {done:false,progress:'Yeni bir kıvrım merkezine geç.'};
   s.points.push({x:e.x,y:e.y});return {done:s.points.length>=3,progress:s.points.length+'/3 kıvrım merkezi'};
  }),
  motion({title:'Tarakla ritimli geçiş',hint:'Tarakla en az iki ayrı bölgede ritmik desen geçişi yap.',tools:['comb'],goal:100,minPoints:4,regions:true}),
  print]},
 italya:{id:'italya-cam',title:'Venedik camı · özgün oyun',subtitle:'Şeffaf cam benzeri tonlar, zarif dalga ve spiral',tools:['Damlalık','Biz','Helezon','Cilt kâğıdı'],materials:'Oyun için cam tonu ve yarı geçirgen pigment.',note:'Venedik camı ve mermer kitap bezemesinden esinlenen kurgusal teknik; tarihî ebru iddiası yok.',steps:[bath(.30,.65,'Orta hafif oyun banyosu.'),rings({title:'İki renkli cam halkaları',hint:'Aynı merkeze 3 dönüşümlü damla.',n:3,r:54}),motion({title:'Cam damarını çek',hint:'Bizle kıvrımlı, kontrollü iz çiz.',goal:85,minPoints:3,maxStep:55}),print]},
 meksika:{id:'meksika-senlik',title:'Alebrije renk şenliği · özgün oyun',subtitle:'Fan serpme, canlı renk adası, ritmik dalga',tools:['Serpme fırçası','Damlalık','Tarak','Renkli kâğıt'],materials:'Canlı oyun pigmentleri ve akışkan banyo.',note:'Alebrije renk estetiğinden esinlenen kurgusal su oyunu; tarihî ebru iddiası yok.',steps:[bath(.15,.55,'Akışkan oyun banyosu.'),deposit({title:'Renk adaları',hint:'3 renkle 4 ayrı canlı alan serp.',tools:['spray'],n:4,colors:3,spacing:55}),motion({title:'Şenlik ritmi',hint:'Tarakla iki ayrı bölgede çekiş yap.',tools:['comb'],goal:145,minPoints:4,regions:true}),print]},
 afrika:{id:'afrika-dokuma',title:'Toprak ve dokuma ritmi · özgün oyun',subtitle:'Toprak tonları, sıralı bezeme ve tarama',tools:['Damlalık','Geniş tarak','Biz','Lifli kâğıt'],materials:'Toprak tonlu oyun pigmenti, kontrollü banyo.',note:'Batı Afrika dokuma geometrisinden esinlenen hayalî tasarım; kıtanın tüm kültürünü veya tarihî ebruyu temsil etmez.',steps:[bath(.55,.88,'Kontrollü kıvam.'),deposit({title:'Dokuma renk düzeni',hint:'3 renkle 4 ayrı ada bırak.',n:4,colors:3,spacing:55}),motion({title:'Ritmik dokuma damarları',hint:'Tarakla uzun, düzenli ve iki ayrı bölgede çek.',tools:['comb'],goal:170,minPoints:5,regions:true}),print]},
 amerika:{id:'amerika-jest',title:'Neon jest · özgün oyun',subtitle:'Geniş hareket, serpme ve serbest girdap',tools:['Damlalık','Serpme fırçası','Biz','Helezon'],materials:'Çağdaş soyut esinli parlak pigmentler ve çok akışkan banyo.',note:'ABD çağdaş soyut sanat estetiğinden esinlenen özgün oyun tekniği; bir sanatçının eserini kopyalamaz.',steps:[bath(.04,.40,'Serbest akışkan oyun banyosu.'),deposit({title:'Üç neon renk',hint:'3 renkli 4 ayrı pigment adası.',tools:['drop','spray'],n:4,colors:3,spacing:55}),motion({title:'Geniş jest',hint:'Shift+sol veya bizle geniş, farklı bölgelerde akışı sürükle.',tools:['stir','needle'],goal:190,minPoints:4,regions:true}),print]}
};
export function challengeFor(theme){return CULTURE_CHALLENGES[theme]||CULTURE_CHALLENGES.osmanli;}
export class CultureChallengeSession{
 constructor(theme){this.theme=CULTURE_CHALLENGES[theme]?theme:'osmanli';this.challenge=challengeFor(this.theme);this.reset();}
 reset(){this.active=false;this.complete=false;this.step=0;this.current={points:[],distance:0};this.message='Temiz tekneyle başlat.';}
 start(){this.reset();this.active=true;this.message=this.challenge.steps[0].hint;}
 invalidate(){if(this.active&&!this.complete){this.reset();this.message='Tekne değişti; görev yeniden başlatılmalı.';return true;}return false;}
 observe(event){
  if(!event||typeof event.type!=='string')return {changed:false,completed:false};
  if(event.type==='invalidate')return {changed:this.invalidate(),completed:false};
  if(!this.active||this.complete)return {changed:false,completed:false};
  const current=this.challenge.steps[this.step],before=this.message,r=current.rule(this.current,event);if(!r)return {changed:false,completed:false};
  if(r.done){this.step++;this.current={points:[],distance:0};if(this.step>=this.challenge.steps.length){this.complete=true;this.active=false;this.message='Teknik görev tamamlandı. '+r.progress;return {changed:true,completed:true};}
    this.message=this.challenge.steps[this.step].hint;
  }else this.message=r.progress||current.hint;
  return {changed:before!==this.message||r.done,completed:false};
 }
}
