import {activeProduct,consumeProduct} from './shop.js';
import {THEME_KEYS} from './themes.js';
const modes=['career','lesson','free'],themes=THEME_KEYS;
export const normalizeExperience=m=>modes.includes(m)?m:'career';
export const experienceKey=(m,t)=>normalizeExperience(m)+':'+(themes.includes(t)?t:'osmanli');
export function practiceMaterial(state,category,mode){return normalizeExperience(mode)==='career'?consumeProduct(state,category):activeProduct(state,category);}
export function lessonProgress(value){const completed=themes.filter(k=>value?.[k]===true);return {completed,count:completed.length,total:themes.length};}
const BATHS={osmanli:{kitre:.65,od:.50,name:'Kitre / öd',detail:'Kıvamlı, kontrollü pigment itişi.'},iran:{kitre:.70,od:.42,name:'Bulutsu Abrī',detail:'Yumuşak ve daha sakin damarlar için nitel oyun profili.'},cin:{kitre:.28,od:.48,name:'Mürekkep-su',detail:'Daha serbest akış; mürekkep yoğunluğu sonraki fizik adımı.'},japon:{kitre:.08,od:.46,name:'Sade su / dispersan',detail:'Düşük viskozite ve hızlı hareket; çift fırça ve şeffaf dispersan henüz plan.'},hint:{kitre:.58,od:.56,name:'Deccan Abrī',detail:'Damar ve katman çalışması için nitel oyun profili; maskeleme ayrı adım.'},arabic:{kitre:.73,od:.58,name:'Koyu anlatı banyosu',detail:'Koyu baz üzerinde yüksek kontrastlı pigment; simülasyon ayarı.'}};
export function regionalBath(theme){return {...(BATHS[theme]||BATHS.osmanli)};}
export const LESSONS={
 osmanli:{title:'Ebru banyosu: renkler birbirini iter',min:.50,max:.80,tool:'needle',note:'Kıvamlı banyo ve ayrı renk halkaları; biz ile itilen pigment. Bu temel alıştırma, karanfilin önceki aşamasıdır.'},
 iran:{title:'Abrī: sakin bulut ve damar',min:.52,max:.85,tool:'needle',note:'Damarları yavaş çek ve boş alanı koru. Albüm bordürü ve altın bezeme daha sonraki dersler.'},
 cin:{title:'Mürekkep: açık ve koyu alan',min:.12,max:.42,tool:'needle',note:'Daha akışkan banyo ve ince çekiş. Geleneksel kâğıt fırçası ve hava kontrolü henüz ayrı modül olarak planlanıyor.'},
 japon:{title:'Sumi: sade su ve halkalar',min:0,max:.20,tool:'needle',note:'Kıvamlandırılmamış suyu temsil eden düşük kıvam. Çift fırça ve gerçek şeffaf dispersan halkası henüz plan; bu ders temel renk halkası deneyi.'},
 hint:{title:'Deccan: taş damarları',min:.45,max:.78,tool:'comb',note:'Mermer damarlarını oluştur. Pozitif/negatif maske ve kâğıt üstü gölgeleme daha sonra.'},
 arabic:{title:'Koyu su: kontrast ve kıvrım',min:.55,max:.85,tool:'comb',note:'Koyu yüzeyde iki güçlü renk, kontrollü tarak çekişi. Garip Ay anlatı ebrusundan ve arabesk ritimlerden esin; dönerek tarama ve kamış hat kalemi henüz plan.'}
};
export class LessonSession{
 constructor(theme){this.theme=themes.includes(theme)?theme:'osmanli';this.reset();}
 reset(){this.step=0;this.first=null;this.distance=0;this.message='Ders başlatıldığında kendi temiz teknen açılır.';this.complete=false;}
 start(){this.reset();this.step=1;this.message='Kıvamı hedef aralığa getir; değerler oyun ayarıdır.'}
 observe(e){if(e.type==='invalidate'){if(!this.complete)this.reset();return false;}if(this.complete||this.step===0)return false;
 const l=LESSONS[this.theme];const old=this.step;
 if(this.step===1&&e.type==='bath'){if(e.kitre>=l.min&&e.kitre<=l.max){this.step=2;this.message='Şimdi aynı alanda iki farklı pigment bırak ve birbirini itmesini izle.';}else this.message='Hedef aralığa yaklaş: %'+Math.round(l.min*100)+'–'+Math.round(l.max*100)+'.';}
 else if(this.step===2&&e.type==='stroke'&&e.tool==='drop'&&Number.isFinite(e.x)&&Number.isFinite(e.y)){if(!this.first){this.first={x:e.x,y:e.y,color:e.color};this.message='İlk pigment hazır; farklı renk seçip yakınına ikinci damla bırak.';}else if(e.color!==this.first.color&&Math.hypot(e.x-this.first.x,e.y-this.first.y)<=100){this.step=3;this.message='Renkler komşu. Şimdi '+(l.tool==='comb'?'tarak':'biz')+' ile kontrollü biçimde çek.';}else this.message='Aynı rengin tekrarından kaçın. İkinci rengi ilk damlanın yakınına bırak.';}
 else if(this.step===3&&e.type==='stroke'&&e.tool===l.tool){this.distance+=Math.min(100,Math.max(0,Number(e.distance)||0));if(this.distance>=80){this.step=4;this.message='Yüzeydeki akışı gözle, sonra eserini kâğıda aktar.';}else this.message='Kontrollü çekiş: '+Math.round(this.distance)+' / 80.';}
 else if(this.step===4&&e.type==='print'){if(Number.isFinite(e.quality)&&e.quality<50){this.message='Baskıyı daha dengeli yerleştir, kaldır ve kurut.';}else{this.step=5;this.complete=true;this.message='Temel teknik alıştırması tamamlandı. Kültürel Teknikler bölümünde ileri görevi dene.';}}
 return old!==this.step;
 }
}
