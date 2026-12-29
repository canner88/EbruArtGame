import {regionalBath} from './experience.js';
import {normalizeComponents,blendPigments} from './prep-color.js';

// Unitless training scales, not true recipes or chemical quantities.
const n=(v,d)=>typeof v==='number'&&Number.isFinite(v)?v:d;
const cap=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const close=(actual,target,tolerance)=>cap(1-Math.abs(actual-target)/tolerance);
const round=v=>Math.round(v*1000)/1000;
const OLD_MATERIAL={name:'Atölye hazırlığı',water:.65,pigment:.6,labels:{water:'Su / seyreltme',kitre:'Kıvamlandırıcı (kitre)',od:'Yüzey etkin bileşen (öd)',pigment:'Pigment yoğunluğu'},traits:{spread:1,opacity:1,density:1,affinity:1,softness:1,grain:1},fictional:false};
const FICTIONAL_MATERIALS={
 italya:{name:'Venedik cam-damar karışımı',water:.60,pigment:.55,labels:{water:'Berrak taşıyıcı su',kitre:'Cam-damar kıvamı (oyun)',od:'Cam yüzey açıcı (oyun)',pigment:'İnce yarı saydam renk'},traits:{spread:.93,opacity:.88,density:1.04,affinity:.94,softness:.84,grain:.72}},
 meksika:{name:'Alebrije festival karışımı',water:.72,pigment:.76,labels:{water:'Festival suyu',kitre:'Yelpaze taşıyıcı (oyun)',od:'Geniş açılım düzenleyici (oyun)',pigment:'Doygun festival rengi'},traits:{spread:1.18,opacity:1,density:.91,affinity:1.20,softness:1.12,grain:1.16}},
 afrika:{name:'Toprak / dokuma karışımı',water:.57,pigment:.79,labels:{water:'Toprak tonu baz suyu',kitre:'Dokuma kıvamı (oyun)',od:'Dar alan düzenleyici (oyun)',pigment:'Toprak esintili mineral renk'},traits:{spread:.83,opacity:1,density:1.23,affinity:.81,softness:.76,grain:1.53}},
 amerika:{name:'Modern neon döküş karışımı',water:.86,pigment:.48,labels:{water:'Neon döküş suyu',kitre:'Akış taşıyıcı (oyun)',od:'Serbest yayılım düzenleyici (oyun)',pigment:'Canlı neon tonları'},traits:{spread:1.31,opacity:.94,density:.78,affinity:1.28,softness:1.34,grain:.83}}
};
export function regionalPreparationMaterials(theme){const p=FICTIONAL_MATERIALS[theme]??OLD_MATERIAL;return {...p,fictional:!!FICTIONAL_MATERIALS[theme],labels:{...p.labels},traits:{...p.traits}};}
export const OTTOMAN_PREP_PURPOSES=Object.freeze({balanced:{name:'Dengeli battal',description:'Kontrollü komşu halka ve dengeli renk açılımı.',water:.65,kitre:.65,od:.50,pigment:.60},fine:{name:'İnce damar',description:'Daha kıvamlı yüzey ve dar, hassas renk izleri.',water:.62,kitre:.72,od:.40,pigment:.66},broad:{name:'Geniş yayılım',description:'Daha akıcı banyo, daha hafif ve genişleyen renk alanları.',water:.78,kitre:.46,od:.62,pigment:.48}});
export function preparationPurpose(theme,id='balanced'){
 if(theme==='osmanli'){const key=Object.hasOwn(OTTOMAN_PREP_PURPOSES,id)?id:'balanced';return {id:key,...OTTOMAN_PREP_PURPOSES[key]};}
 const b=regionalBath(theme),m=regionalPreparationMaterials(theme);return {id:'balanced',name:b.name,description:b.detail,water:m.water,kitre:b.kitre,od:b.od,pigment:m.pigment};
}
export function prepDefaults(theme='osmanli',purpose='balanced'){
 const p=preparationPurpose(theme,purpose);return {water:p.water,kitre:p.kitre,od:p.od,pigment:p.pigment,purpose:p.id,stir:0,rest:0,mix:[],name:''};
}
export function normalizePrep(raw={},theme='osmanli'){
 const d=prepDefaults(theme,raw?.purpose);
 return {water:cap(n(raw?.water,d.water),.35,1),kitre:cap(n(raw?.kitre,d.kitre)),od:cap(n(raw?.od,d.od)),pigment:cap(n(raw?.pigment,d.pigment)),purpose:d.purpose,stir:Math.floor(cap(n(raw?.stir,0),0,4)),rest:Math.floor(cap(n(raw?.rest,0),0,3)),mix:normalizeComponents(raw?.mix),name:typeof raw?.name==='string'?raw.name.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,48):''};
}
export function evaluatePreparation(raw={},theme='osmanli'){
 const recipe=normalizePrep(raw,theme),baseline=regionalBath(theme),materials=regionalPreparationMaterials(theme),purpose=preparationPurpose(theme,recipe.purpose);
 const dilution=materials.water/recipe.water,nominalKitre=cap(recipe.kitre*dilution),nominalOd=cap(recipe.od*dilution),targetDilution=materials.water/purpose.water,target={kitre:cap(purpose.kitre*targetDilution),od:cap(purpose.od*targetDilution),water:purpose.water,pigment:purpose.pigment};
 const materialQuality=.30*close(nominalKitre,target.kitre,.60)+.24*close(nominalOd,target.od,.58)+.14*close(recipe.pigment,purpose.pigment,.60)+.12*close(recipe.water,purpose.water,.65);
 const stirred=Math.min(1,recipe.stir/3),settled=recipe.rest/3;
 // Educational normalized bath readiness. In the Ottoman game model, incomplete
 // blending/hydration leaves less effective viscosity and dispersant activity.
 // These are not real chemical kinetics or measured mixture ratios.
 const kitre=theme==='osmanli'?cap(nominalKitre*(.83+.10*stirred+.07*settled)):nominalKitre;
 const od=theme==='osmanli'?cap(nominalOd*(.82+.14*stirred+.04*settled)):nominalOd;
 const readiness=.20*(.58*stirred+.42*settled),quality=Math.round(100*cap(materialQuality+readiness));
 const load=cap(recipe.pigment*dilution*(.6/materials.pigment),0,1.25),heavy=cap((load-.6)/.65),pale=cap((.6-load)/.6);
 const thick=cap((kitre-baseline.kitre)/.45),thin=cap((baseline.kitre-kitre)/.45);
 const lowOd=cap((baseline.od-od)/.45),highOd=cap((od-baseline.od)/.45);
 const unrested=(1-stirred)*.65+(1-settled)*.35;
 const pigment={spread:round(cap(1+.24*highOd+.18*thin-.34*lowOd-.29*thick-.3*heavy-.12*unrested,.28,1.55)),
  opacity:round(cap(1-.57*pale-.10*unrested,.28,1)),
  density:round(cap(1+.50*heavy-.29*pale+.22*unrested,.5,1.75)),
  affinity:round(cap(1+.28*thin+.28*highOd-.24*heavy-.20*thick,.5,1.7)),
  softness:round(cap(1+.45*pale+.45*thin+.3*unrested-.25*heavy,.6,2.1)),
  grain:round(cap(1+.95*heavy+.45*unrested,.8,2.4))};
 for(const [key,factor] of Object.entries(materials.traits))pigment[key]=round(cap(pigment[key]*factor,.12,key==='opacity'?1:key==='grain'?3.2:key==='density'?2.4:key==='softness'?2.8:1.9));
 const notes=[];
 if(recipe.stir<3)notes.push('Tam karışmadı: pigment yer yer taneli kalabilir.');
 if(recipe.rest<3)notes.push('Banyo yeterince dinlenmedi: yüzey düzensizliği ve bulanıklık artar.');
 if(thick>.21)notes.push('Klasik dengeye göre daha kıvamlı: damla zor büyür, izler yavaş hareket eder.');
 else if(thin>.21)notes.push('Klasik dengeye göre daha akıcı: damla genişler, sınırlar daha kolay bozulur.');
 if(lowOd>.21)notes.push('Yüzey etkin bileşen düşük: pigmentin açılımı zayıflar.');
 else if(highOd>.21)notes.push('Yüzey etkin bileşen yüksek: renkler daha çok açılıp komşu renkleri itebilir.');
 if(heavy>.25)notes.push('Pigment yoğun: dar ve daha ağır damlalar.');
 else if(pale>.25)notes.push('Pigment seyrek: açık, ince ve saydam renk.');
 if(!notes.length)notes.push('Atölye eğitim hedefiyle uyumlu: kontrollü damla ve düzgün yüzey.');
 if(materials.fictional)notes.push(materials.name+': kültürel sanat esinli, yalnızca oyun için tasarlanmış malzeme davranışı.');
 const mix=blendPigments(recipe.mix);if(mix&&mix.components.length>1)notes.push('Optik karışım, seçili pigmentin dokusunu ve yayılımını oyun modeli içinde değiştirir.');
 const checks=Object.fromEntries(['water','kitre','od','pigment'].map(k=>{const delta=recipe[k]-purpose[k];return [k,{target:purpose[k],value:recipe[k],delta:round(delta),direction:Math.abs(delta)<=.035?'ok':delta<0?'increase':'decrease'}];}));
 return {theme,kitre:round(kitre),od:round(od),nominal:{kitre:round(nominalKitre),od:round(nominalOd)},purpose:{id:purpose.id,name:purpose.name,description:purpose.description},checks,readiness:{stirred,settled,ready:stirred===1&&settled===1},quality,pigment,mix,mixedColor:mix?.color??null,name:recipe.name,notes,recipe:{...recipe,mix:normalizeComponents(recipe.mix)},
  materials:{name:materials.name,fictional:materials.fictional},target:{kitre:round(target.kitre),od:round(target.od),water:target.water,pigment:target.pigment},test:{radius:round(pigment.spread),opacity:pigment.opacity,grain:pigment.grain,density:pigment.density}};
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
 setPurpose(id){const old=this.recipe;this.recipe={...prepDefaults(this.theme,id),name:old.name,mix:normalizeComponents(old.mix)};this.tested=false;return this;}
 correct(k){const p=preparationPurpose(this.theme,this.recipe.purpose);return Object.hasOwn(p,k)&&['water','kitre','od','pigment'].includes(k)?this.set(k,p[k]):this;}
 setMix(raw){const mix=normalizeComponents(raw);if(JSON.stringify(mix)!==JSON.stringify(this.recipe.mix)){this.recipe.mix=mix;this.recipe.stir=0;this.recipe.rest=0;this.tested=false;}return this;}
 setName(raw){this.recipe.name=normalizePrep({...this.recipe,name:raw},this.theme).name;return this;}
 loadRecipe(raw,name){this.recipe=normalizePrep({...raw,name:name??raw?.name},this.theme);this.tested=false;return this;}
 stir(){this.recipe.stir=Math.min(4,this.recipe.stir+1);this.recipe.rest=0;this.tested=false;return this;}
 rest(){if(this.recipe.stir>0)this.recipe.rest=Math.min(3,this.recipe.rest+1);this.tested=false;return this;}
 test(){this.tested=true;return this.result();}
 result(){return evaluatePreparation(this.recipe,this.theme);}
}
