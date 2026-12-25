import {regionalBath} from './experience.js';
import {normalizeComponents,blendPigments} from './prep-color.js';

// Unitless training scales, not true recipes or chemical quantities.
const n=(v,d)=>typeof v==='number'&&Number.isFinite(v)?v:d;
const cap=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const close=(actual,target,tolerance)=>cap(1-Math.abs(actual-target)/tolerance);
const round=v=>Math.round(v*1000)/1000;
export function prepDefaults(theme='osmanli'){
 const b=regionalBath(theme);
 return {water:.65,kitre:b.kitre,od:b.od,pigment:.6,stir:0,rest:0,mix:[],name:''};
}
export function normalizePrep(raw={},theme='osmanli'){
 const d=prepDefaults(theme);
 return {water:cap(n(raw?.water,d.water),.35,1),kitre:cap(n(raw?.kitre,d.kitre)),od:cap(n(raw?.od,d.od)),pigment:cap(n(raw?.pigment,d.pigment)),stir:Math.floor(cap(n(raw?.stir,0),0,4)),rest:Math.floor(cap(n(raw?.rest,0),0,3)),mix:normalizeComponents(raw?.mix),name:typeof raw?.name==='string'?raw.name.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,48):''};
}
export function evaluatePreparation(raw={},theme='osmanli'){
 const recipe=normalizePrep(raw,theme),target=regionalBath(theme);
 const dilution=.65/recipe.water,kitre=cap(recipe.kitre*dilution),od=cap(recipe.od*dilution);
 const materialQuality=.30*close(kitre,target.kitre,.60)+.24*close(od,target.od,.58)+.14*close(recipe.pigment,.60,.60)+.12*close(recipe.water,.65,.65);
 const stirred=Math.min(1,recipe.stir/3),settled=recipe.rest/3;
 const readiness=.20*(.58*stirred+.42*settled),quality=Math.round(100*cap(materialQuality+readiness));
 const load=cap(recipe.pigment*dilution,0,1.25),heavy=cap((load-.6)/.65),pale=cap((.6-load)/.6);
 const thick=cap((kitre-target.kitre)/.45),thin=cap((target.kitre-kitre)/.45);
 const lowOd=cap((target.od-od)/.45),highOd=cap((od-target.od)/.45);
 const unrested=(1-stirred)*.65+(1-settled)*.35;
 const pigment={spread:round(cap(1+.24*highOd+.18*thin-.34*lowOd-.29*thick-.3*heavy-.12*unrested,.28,1.55)),
  opacity:round(cap(1-.57*pale-.10*unrested,.28,1)),
  density:round(cap(1+.50*heavy-.29*pale+.22*unrested,.5,1.75)),
  affinity:round(cap(1+.28*thin+.28*highOd-.24*heavy-.20*thick,.5,1.7)),
  softness:round(cap(1+.45*pale+.45*thin+.3*unrested-.25*heavy,.6,2.1)),
  grain:round(cap(1+.95*heavy+.45*unrested,.8,2.4))};
 const notes=[];
 if(recipe.stir<3)notes.push('Tam karışmadı: pigment yer yer taneli kalabilir.');
 if(recipe.rest<3)notes.push('Banyo yeterince dinlenmedi: yüzey düzensizliği ve bulanıklık artar.');
 if(thick>.21)notes.push('Bölgesel hedefe göre çok kıvamlı: damla zor büyür, izler yavaş hareket eder.');
 else if(thin>.21)notes.push('Bölgesel hedefe göre çok ince: damla genişler, sınırlar daha kolay bozulur.');
 if(lowOd>.21)notes.push('Yüzey etkin bileşen az: pigmentin açılımı zayıflar.');
 else if(highOd>.21)notes.push('Yüzey etkin bileşen fazla: renkler fazla açılıp komşu renkleri itebilir.');
 if(heavy>.25)notes.push('Pigment yoğun: dar ve daha ağır damlalar.');
 else if(pale>.25)notes.push('Pigment seyrek: açık, ince ve saydam renk.');
 if(!notes.length)notes.push('Atölye eğitim hedefiyle uyumlu: kontrollü damla ve düzgün yüzey.');
 const mix=blendPigments(recipe.mix);if(mix&&mix.components.length>1)notes.push('Optik karışım, seçili pigmentin dokusunu ve yayılımını oyun modeli içinde değiştirir.');
 return {theme,kitre:round(kitre),od:round(od),quality,pigment,mix,mixedColor:mix?.color??null,name:recipe.name,notes,recipe:{...recipe,mix:normalizeComponents(recipe.mix)},
  target:{kitre:target.kitre,od:target.od},test:{radius:round(pigment.spread),opacity:pigment.opacity,grain:pigment.grain,density:pigment.density}};
}
export function applyPreparedPigment(effect={},prep){
 if(!prep?.pigment)return {...effect};
 const p=prep.pigment,mix=blendPigments(prep.recipe?.mix)?.traits;
 const safe=(k,d,min,max)=>cap(n(effect?.[k],d)*n(p?.[k],1)*n(mix?.[k],1),min,max);
 return {...effect,spread:safe('spread',1,.14,2.5),opacity:safe('opacity',1,.10,1),density:safe('density',1,.25,3),affinity:safe('affinity',1,.15,2.5),softness:safe('softness',.15,.01,1),grain:safe('grain',1,.15,4)};
}
export class PreparationSession{
 constructor(theme){this.theme=theme;this.reset();}
 reset(){this.recipe=prepDefaults(this.theme);this.tested=false;return this;}
 set(k,value){if(!['water','kitre','od','pigment'].includes(k))return this;const next=normalizePrep({...this.recipe,[k]:value},this.theme);if(next[k]!==this.recipe[k]){next.stir=0;next.rest=0;this.tested=false;}this.recipe=next;return this;}
 setMix(raw){const mix=normalizeComponents(raw);if(JSON.stringify(mix)!==JSON.stringify(this.recipe.mix)){this.recipe.mix=mix;this.recipe.stir=0;this.recipe.rest=0;this.tested=false;}return this;}
 setName(raw){this.recipe.name=normalizePrep({...this.recipe,name:raw},this.theme).name;return this;}
 loadRecipe(raw,name){this.recipe=normalizePrep({...raw,name:name??raw?.name},this.theme);this.tested=false;return this;}
 stir(){this.recipe.stir=Math.min(4,this.recipe.stir+1);this.recipe.rest=0;this.tested=false;return this;}
 rest(){if(this.recipe.stir>0)this.recipe.rest=Math.min(3,this.recipe.rest+1);this.tested=false;return this;}
 test(){this.tested=true;return this.result();}
 result(){return evaluatePreparation(this.recipe,this.theme);}
}
