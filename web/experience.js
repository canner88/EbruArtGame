import {activeProduct,consumeProduct} from './shop.js';
import {THEME_KEYS} from './themes.js';
const modes=['career','lesson','free'],themes=THEME_KEYS;
export const normalizeExperience=m=>modes.includes(m)?m:'career';
export const experienceKey=(m,t)=>normalizeExperience(m)+':'+(themes.includes(t)?t:'osmanli');
export function practiceMaterial(state,category,mode){return normalizeExperience(mode)==='career'?consumeProduct(state,category):activeProduct(state,category);}
export function lessonProgress(value){const completed=themes.filter(k=>value?.[k]===true);return {completed,count:completed.length,total:themes.length};}
const BATHS={
 osmanli:{kitre:.65,od:.50,name:'Kitre / öd',detail:'Kıvamlı, kontrollü pigment itişi.'},
 iran:{kitre:.70,od:.42,name:'Bulutsu Abrī',detail:'Yumuşak ve daha sakin damarlar için nitel oyun profili.'},
 cin:{kitre:.28,od:.48,name:'Mürekkep-su',detail:'Daha serbest akış; mürekkep yoğunluğu sonraki fizik adımı.'},
 japon:{kitre:.08,od:.46,name:'Sade su / dispersan',detail:'Düşük viskozite ve hızlı hareket; çift fırça ve şeffaf dispersan.'},
 hint:{kitre:.58,od:.56,name:'Deccan Abrī',detail:'Damar ve katman çalışması için nitel oyun profili; maskeleme ayrı adım.'},
 arabic:{kitre:.73,od:.58,name:'Koyu anlatı banyosu',detail:'Koyu baz üzerinde yüksek kontrastlı pigment; simülasyon ayarı.'},
 italya:{kitre:.48,od:.43,name:'Venedik cam damarı banyosu',detail:'Cam ve cilt bezemesinden esinlenen özgün oyun kurgusu; orta kıvam, geçirgen ince renk halkaları.'},
 meksika:{kitre:.34,od:.71,name:'Alebrije renk festivali banyosu',detail:'Canlı alebrije estetiğinden esinlenen özgün oyun kurgusu; düşük kıvam, yüksek renk yayılımı.'},
 afrika:{kitre:.72,od:.34,name:'Toprak / dokuma çizgi banyosu',detail:'Batı Afrika dokuma estetiğinden esinlenen özgün oyun kurgusu; yüksek kıvam, ritmik şerit sınırları.'},
 amerika:{kitre:.19,od:.64,name:'Modern neon döküş banyosu',detail:'Soyut ekspresyonizm ve modern döküş sanatından esinlenen özgün oyun kurgusu; akışkan yüzey, geniş jestler.'}
};
export function regionalBath(theme){return {...(BATHS[theme]||BATHS.osmanli)};}
export const LESSONS={
 osmanli:{title:'Ebru banyosu: renkler birbirini iter',min:.50,max:.80,tool:'needle',note:'Kıvamlı banyo ve ayrı renk halkaları; biz ile itilen pigment. Bu temel alıştırma, karanfilin önceki aşamasıdır.'},
 iran:{title:'Abrī: sakin bulut ve damar',min:.52,max:.85,tool:'needle',note:'Damarları yavaş çek ve boş alanı koru. Albüm bordürü ve altın bezeme daha sonraki dersler.'},
 cin:{title:'Mürekkep: açık ve koyu alan',min:.12,max:.42,tool:'needle',note:'Daha akışkan banyo ve ince çekiş. Geleneksel kâğıt fırçası ve hava kontrolü henüz ayrı modül olarak planlanıyor.'},
 japon:{title:'Sumi: sade su ve halkalar',min:0,max:.20,tool:'needle',note:'Kıvamlandırılmamış suyu temsil eden düşük kıvam. Bu ders temel renk halkası deneyi.'},
 hint:{title:'Deccan: taş damarları',min:.45,max:.78,tool:'comb',note:'Mermer damarlarını oluştur. Pozitif/negatif maske ve kâğıt üstü gölgeleme daha sonra.'},
 arabic:{title:'Koyu su: kontrast ve kıvrım',min:.55,max:.85,tool:'comb',note:'Koyu yüzeyde iki güçlü renk, kontrollü tarak çekişi. Garip Ay anlatı ebrusundan ve arabesk ritimlerden esin; dönerek tarama ve kamış hat kalemi henüz plan.'},
 italya:{title:'Cam damarları: üç zarif kıvrım',min:.40,max:.59,odMin:.35,odMax:.54,tool:'swirl',
  note:'Venedik cam ve mermer cilt bezemesinden esinlenmiş hayalî bir oyun pratiği. İnce, komşu iki halkayı ayrı üç helezonla kıvır.',
  paint:{tool:'drop',count:2,minGap:12,maxSpan:90,label:'Yakın iki farklı damla, en az 12 piksel ayrı'},gesture:{kind:'taps',goal:3,minGap:25,label:'Üç ayrı helezon dokunuşu'},printQuality:55},
 meksika:{title:'Renk festivali: renkli yelpaze',min:.25,max:.46,odMin:.60,odMax:.84,tool:'comb',
  note:'Alebrije renk dünyasından esinlenen hayalî oyun pratiği. Yelpaze ile üç ayrı renk adası kur ve geniş tarakla birbirine bağla.',
  paint:{tool:'spray',count:3,minGap:45,maxSpan:260,label:'Üç farklı rengi ayrı ayrı serp'},gesture:{kind:'distance',goal:120,label:'Geniş tarak çekişi · 120 oyun pikseli'},printQuality:55},
 afrika:{title:'Toprak damarları: dokuma ritmi',min:.62,max:.84,odMin:.25,odMax:.45,tool:'comb',
  note:'Batı Afrika dokuma ve doğal toprak tonlarından esinlenen hayalî oyun pratiği. Renk noktalarını yatay bir sırada diz, tarakla ritmik şerit izleri oluştur.',
  paint:{tool:'drop',count:3,minGap:28,maxSpan:220,band:40,label:'Yatay sıraya üç farklı toprak tonu damlat'},gesture:{kind:'distance',goal:145,label:'Ritmik tarak çekişi · 145 oyun pikseli'},printQuality:65},
 amerika:{title:'Neon akış: geniş modern jest',min:.08,max:.30,odMin:.52,odMax:.80,tool:'needle',
  note:'Soyut ekspresyonizmden ve çağdaş neon döküş estetiğinden esinlenen hayalî oyun pratiği. Üç geniş renk alanı aç, uzun ve serbest bir su hareketi oluştur.',
  paint:{tool:'drop',count:3,minGap:60,maxSpan:340,label:'Üç farklı rengi geniş aralıklarla damlat'},gesture:{kind:'distance',goal:180,label:'Geniş akış ucu çekişi · 180 oyun pikseli'},printQuality:50}
};
const toolNames={drop:'damlalık',spray:'fırça',needle:'biz / akış ucu',comb:'tarak',swirl:'helezon'};
export function lessonStepLabels(theme){
 const l=LESSONS[theme]??LESSONS.osmanli;
 return ['Temiz tekneyi aç',l.odMin!==undefined?'Kıvamı ve yüzey etkinliğini ayarla':'Kıvamı ayarla',l.paint?.label??'Yakına iki farklı pigment bırak',l.gesture?.label??'Kontrollü '+(l.tool==='comb'?'tarak':'biz')+' çekişi',l.printQuality?'Kâğıda aktar · hedef en az '+l.printQuality+'/100':'Kâğıda aktar'];
}
const hasXY=e=>Number.isFinite(e.x)&&Number.isFinite(e.y);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export class LessonSession{
 constructor(theme){this.theme=themes.includes(theme)?theme:'osmanli';this.reset();}
 reset(){this.step=0;this.first=null;this.deposits=[];this.gestures=[];this.distance=0;this.message='Ders başlatıldığında kendi temiz teknen açılır.';this.complete=false;}
 start(){this.reset();this.step=1;this.message=lessonStepLabels(this.theme)[1]+'; değerler oyun ayarıdır.';}
 observe(e){
 if(e.type==='invalidate'){if(!this.complete)this.reset();return false;}if(this.complete||this.step===0)return false;
 const l=LESSONS[this.theme],old=this.step;
 if(this.step===1&&e.type==='bath'){
   const kitOK=e.kitre>=l.min&&e.kitre<=l.max,odOK=l.odMin===undefined||(e.od>=l.odMin&&e.od<=l.odMax);
   if(kitOK&&odOK){this.step=2;this.message=l.paint?.label??'Şimdi aynı alanda iki farklı pigment bırak ve birbirini itmesini izle.';}
   else this.message='Hedef kıvam %'+Math.round(l.min*100)+'–'+Math.round(l.max*100)+(l.odMin===undefined?'':' · yüzey etkinliği %'+Math.round(l.odMin*100)+'–'+Math.round(l.odMax*100))+'.';
 }
 else if(this.step===2&&l.paint&&e.type==='stroke'&&e.tool===l.paint.tool&&hasXY(e)&&typeof e.color==='string'){
   const config=l.paint,first=this.deposits[0];
   if(this.deposits.some(p=>p.color===e.color)){this.message='Yeni bir renk seç; aynı pigment tekrar sayılmaz.';}
   else if(this.deposits.some(p=>gap(p,e)<config.minGap)){this.message='Renk adalarını '+config.minGap+' oyun pikseli kadar ayır.';}
   else if(first&&config.band!==undefined&&Math.abs(first.y-e.y)>config.band){this.message='Yatay şeride yaklaş: ilk rengin hizasından en çok '+config.band+' oyun pikseli sap.';}
   else if(first&&gap(first,e)>config.maxSpan){this.message='Renkleri '+config.maxSpan+' oyun pikseli içindeki aynı çalışma alanında tut.';}
   else{this.deposits.push({x:e.x,y:e.y,color:e.color});if(this.deposits.length>=config.count){this.step=3;this.message=l.gesture.label;}else this.message=config.label+' · '+this.deposits.length+'/'+config.count+'.';}
 }
 else if(this.step===2&&!l.paint&&e.type==='stroke'&&e.tool==='drop'&&hasXY(e)){
   if(!this.first){this.first={x:e.x,y:e.y,color:e.color};this.message='İlk pigment hazır; farklı renk seçip yakınına ikinci damla bırak.';}
   else if(e.color!==this.first.color&&gap(e,this.first)<=100){this.step=3;this.message='Renkler komşu. Şimdi '+(l.tool==='comb'?'tarak':'biz')+' ile kontrollü biçimde çek.';}
   else this.message='Aynı rengin tekrarından kaçın. İkinci rengi ilk damlanın yakınına bırak.';
 }
 else if(this.step===3&&e.type==='stroke'&&e.tool===l.tool){
   const g=l.gesture;
   if(g?.kind==='taps'){
      if(!hasXY(e)||this.gestures.some(p=>gap(p,e)<g.minGap)){this.message='Helezon dokunuşlarını en az '+g.minGap+' oyun pikseli kadar ayır.';}
      else{this.gestures.push({x:e.x,y:e.y});if(this.gestures.length>=g.goal){this.step=4;this.message='Yüzeydeki akışı gözle, sonra eserini kâğıda aktar.';}else this.message=g.label+' · '+this.gestures.length+'/'+g.goal+'.';}
   }else{
      const target=g?.goal??80;this.distance+=Math.min(100,Math.max(0,Number(e.distance)||0));
      if(this.distance>=target){this.step=4;this.message='Yüzeydeki akışı gözle, sonra eserini kâğıda aktar.';}
      else this.message=(g?toolNames[l.tool]+' çekişi':'Kontrollü çekiş')+': '+Math.round(this.distance)+' / '+target+'.';
   }
 }
 else if(this.step===4&&e.type==='print'){
   if((Number.isFinite(e.quality)&&e.quality<(l.printQuality??50))||(l.printQuality&&!Number.isFinite(e.quality)))this.message='Baskıyı daha dengeli yerleştir, kaldır ve kurut. Hedef '+(l.printQuality??50)+'/100.';
   else{this.step=5;this.complete=true;this.message='Temel teknik alıştırması tamamlandı. Kültürel Teknikler bölümünde ileri görevi dene.';}
 }
 return old!==this.step;
 }
}
