import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepDefaults,normalizePrep,evaluatePreparation,PreparationSession,applyPreparedPigment} from './prep.js';
import {regionalBath} from './experience.js';
test('all six regional target baths remain distinct and perfect preparation succeeds',()=>{for(const theme of ['osmanli','iran','cin','japon','hint','arabic']){const s=new PreparationSession(theme);s.stir().stir().stir().rest().rest().rest();const r=s.test(),b=regionalBath(theme);assert.equal(r.quality,100);assert.equal(r.kitre,b.kitre);assert.equal(r.od,b.od);assert.equal(r.pigment.spread,1);assert.equal(r.pigment.opacity,1);assert.equal(r.pigment.density,1);assert.equal(r.pigment.affinity,1);assert.equal(r.pigment.softness,1);assert.equal(r.pigment.grain,1);}});
test('less water strengthens effective composition; bad recipes physically constrain film',()=>{const good=evaluatePreparation({...prepDefaults('osmanli'),stir:3,rest:3},'osmanli'),poor=evaluatePreparation({water:.35,kitre:1,od:.05,pigment:1,stir:0,rest:0},'osmanli');assert(poor.kitre>good.kitre);assert(poor.od<good.od);assert(poor.pigment.spread<good.pigment.spread);assert(poor.pigment.density>good.pigment.density);assert(poor.pigment.grain>good.pigment.grain);assert(poor.quality<good.quality);assert(poor.notes.length>=4);});
test('dilution and pigment errors are separable; pale mixture has lower opacity',()=>{const pale=evaluatePreparation({water:1,kitre:.4,od:.4,pigment:.05,stir:3,rest:3},'osmanli');assert(pale.pigment.opacity<.6);assert(pale.pigment.density<1);const thick=evaluatePreparation({water:.35,kitre:.65,od:.5,pigment:.6,stir:3,rest:3},'japon');assert(thick.kitre>.08);assert(thick.quality<100);});
test('mixing and virtual rest are bounded; changing inputs invalidates preparation',()=>{const s=new PreparationSession('iran');s.rest();assert.equal(s.recipe.rest,0);s.stir().stir().stir().rest().rest().rest();s.test();assert.equal(s.tested,true);assert.equal(s.result().quality,100);s.set('water',.45);assert.equal(s.recipe.stir,0);assert.equal(s.recipe.rest,0);assert.equal(s.tested,false);assert(s.result().quality<90);for(let i=0;i<15;i++)s.stir();assert.equal(s.recipe.stir,4);for(let i=0;i<15;i++)s.rest();assert.equal(s.recipe.rest,3);});
test('prepared pigment preserves shop product effects and clamps all fields',()=>{const e={spread:1.38,opacity:.6,affinity:1.55,softness:.85,grain:.35,density:.68,other:'kept'};const s=new PreparationSession('cin');s.stir().stir().stir().rest().rest().rest();assert.deepEqual(applyPreparedPigment(e,s.result()),e);assert.deepEqual(applyPreparedPigment(e,null),e);const p=evaluatePreparation({water:.35,kitre:1,od:0,pigment:1},'cin');const changed=applyPreparedPigment(e,p);assert(changed.spread<e.spread);assert(changed.grain>e.grain);assert.equal(changed.other,'kept');assert(changed.opacity<=1&&changed.softness<=1);assert.equal(e.opacity,.6);});
test('normalization handles malformed user saves and clamps to safe game ranges',()=>{const p=normalizePrep({water:-1,kitre:Infinity,pigment:'bad',od:9,stir:-9,rest:7},'cin');assert.equal(p.water,.35);assert.equal(p.kitre,regionalBath('cin').kitre);assert.equal(p.pigment,.6);assert.equal(p.od,1);assert.equal(p.stir,0);assert.equal(p.rest,3);});

import {blendPigments,normalizeComponents,contrastRatio,simulateVision,analyzePalette,harmonyLabel} from './prep-color.js';
import {PreparationRecipes} from './prep-recipes.js';
import {materialTestCard,compareMaterials} from './prep-testcard.js';
import {bathProperties} from './fluid.js';
import {filmTraits,surfaceMotion} from './film-flow.js';
test('multi-pigment optical blends use normalized ratios, merge duplicates and respect endpoints',()=>{
 const x=blendPigments([{color:'#ff0000',weight:75},{color:'#0000ff',weight:25}]),y=blendPigments([{color:'#ff0000',weight:25},{color:'#0000ff',weight:75}]);
 assert.notEqual(x.color,y.color);assert.equal(x.components[0].fraction,.75);assert.equal(x.components[1].fraction,.25);assert(x.traits.density>1&&x.traits.spread<1&&x.traits.grain>1);
 assert.equal(blendPigments([{color:'#ff0000',weight:100},{color:'#0000ff',weight:0}]).color,'#ff0000');
 assert.equal(blendPigments([{color:'#123ABC',weight:50},{color:'#123abc',weight:50}]).components.length,1);
 assert.equal(blendPigments([{color:'#f00',weight:100},{color:'#123abc',weight:0}]),null);
 assert.equal(normalizeComponents(Array.from({length:9},()=>({color:'#123abc',weight:300}))).length,5);
 assert.equal(normalizeComponents([{color:'#123abc',weight:300}])[0].weight,100);
});
test('custom blend alters actual prepared material profile without purchasing or replacing equipped base effect',()=>{
 const effect={spread:1.38,opacity:.6,density:.68,affinity:1.55,softness:.85,grain:.35};
 const s=new PreparationSession('osmanli');s.setMix([{color:'#ff0000',weight:25},{color:'#0000ff',weight:75}]).stir().stir().stir().rest().rest().rest();
 const mixed=s.result(),p=applyPreparedPigment(effect,mixed);assert(isFinite(p.spread));assert.equal(mixed.quality,100);assert(mixed.mixedColor&&mixed.mixedColor!==mixed.mix.components[0].color);
 assert(p.spread<effect.spread&&p.density>effect.density&&p.grain>effect.grain);assert.equal(effect.spread,1.38);
 s.setMix([{color:'#ff0000',weight:90},{color:'#0000ff',weight:10}]);assert.equal(s.recipe.stir,0);assert.equal(s.recipe.rest,0);assert.notEqual(s.result().mixedColor,mixed.mixedColor);s.setMix([]);assert.equal(s.result().mixedColor,null);
});
test('named recipes persist all ratios and stage progress under a safe local key; load copies data',()=>{
 const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
 const s=new PreparationSession('iran');s.set('water',.82).setMix([{color:'#884466',weight:15},{color:'#88ccff',weight:85}]).stir().rest();
 const book=new PreparationRecipes(storage);assert(book.save('  Firuze deneyi  ','iran',s.recipe).ok);assert.equal(book.list()[0].name,'Firuze deneyi');
 const reload=new PreparationRecipes(storage),saved=reload.load('firuze deneyi');assert.equal(saved.theme,'iran');assert.equal(saved.recipe.water,.82);assert.equal(saved.recipe.mix[1].weight,85);assert.equal(saved.recipe.rest,1);
 const j=new PreparationSession('japon');j.loadRecipe(saved.recipe,saved.name);assert.equal(j.result().theme,'japon');assert.equal(j.recipe.name,'Firuze deneyi');assert.equal(j.recipe.mix[0].color,'#884466');
 saved.recipe.mix[0].weight=99;assert.equal(reload.load('Firuze deneyi').recipe.mix[0].weight,15);
 assert(reload.save('Firuze deneyi','osmanli',{...j.recipe,pigment:.4}).ok);assert.equal(reload.list().length,1);assert.equal(reload.load('Firuze deneyi').recipe.pigment,.4);
 assert(reload.remove('Firuze deneyi').ok);assert.equal(new PreparationRecipes(storage).list().length,0);
});
test('recipe rejection, storage failures and 30 entry cap do not delete prior recipes',()=>{
 const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},book=new PreparationRecipes(storage);
 assert(!book.save('  ','osmanli',{}).ok);for(let i=0;i<30;i++)assert(book.save('R '+i,'osmanli',prepDefaults()).ok);assert(!book.save('Extra','osmanli',{}).ok);assert.equal(book.list().length,30);
 const blocked=new PreparationRecipes({getItem:k=>memory.get(k),setItem(){throw Error('quota');}});assert(!blocked.remove('R 0').ok);assert.equal(blocked.list().length,30);
 assert.equal(new PreparationRecipes({getItem:()=>'{bad json'}).list().length,0);
});
test('material card uses app drop spread and growth expressions with actual selected product and physical profile',()=>{
 const effect={spread:.74,opacity:1,affinity:.35,softness:.02,grain:2.4,density:1.65},physics={fluidity:.8,eddy:.2,tension:.7,wave:.5},mixAmount=.5,radius=52,s=new PreparationSession('cin');
 s.set('water',.42).set('kitre',.77).set('od',.25).set('pigment',.92).setMix([{color:'#282828',weight:60},{color:'#ae2634',weight:40}]).stir().rest();
 const result=s.result(),card=materialTestCard(result,{effect,physics,mixAmount,radius}),p=applyPreparedPigment(effect,result),b=bathProperties(result.kitre,result.od),f=filmTraits(physics),flow=surfaceMotion(b,mixAmount,physics);
 assert.equal(card.radius,radius*b.spread*p.spread*f.spread);assert(Math.abs(card.growthMs-Math.max(450,Math.min(5000,3.2*(300+b.kitre*480)*p.density*f.growthTime)))<1e-8);assert.equal(card.color,result.mixedColor);assert.equal(card.opacity,p.opacity);assert.equal(card.mobility,flow.mobility);
 const compare=compareMaterials(s.recipe,'cin',{effect,physics,mixAmount,radius});assert(compare.prepared.radius<compare.raw.radius);assert(compare.prepared.growthMs>compare.raw.growthMs);assert.equal(compare.raw.quality,null);
});
test('palette contrast and vision simulations are bounded, expose low-contrast and hue pairs',()=>{
 assert.equal(contrastRatio('#000000','#ffffff'),21);assert.equal(contrastRatio('#aaaaaa','#aaaaaa'),1);assert.equal(contrastRatio('#bad','#000000'),null);
 assert.equal(simulateVision('#ABccDD','normal'),'#abccdd');assert.notEqual(simulateVision('#ff0000','deutan'),'#ff0000');assert(simulateVision('#ff0000','mono').match(/^#(..)\1\1$/));
 assert.equal(harmonyLabel('#ff0000','#00ffff'),'Tamamlayıcı');assert.equal(harmonyLabel('#ffffff','#111111'),'Nötr eşlik');
 const demo=analyzePalette(['#000000','#ffffff','#ff0000','#fe0101','#ffffff'],'deutan');assert.equal(demo.colors.length,4);assert.equal(demo.pairs.length,6);assert(demo.weak.some(x=>[x.a,x.b].includes('#ff0000')&&[x.a,x.b].includes('#fe0101')));
 assert(demo.recommendations.length>0);assert(demo.recommendations.every(x=>!x.weak));assert.equal(demo.mode,'deutan');
});

import {regionalPreparationMaterials} from './prep.js';
test('four new fictional preparation profiles have distinct material roles and actual pigment effects',()=>{
 const keys=['italya','meksika','afrika','amerika'];const ideal=[];
 for(const key of keys){const m=regionalPreparationMaterials(key),s=new PreparationSession(key);s.stir().stir().stir().rest().rest().rest();const p=s.result(),b=regionalBath(key);assert(m.fictional&&p.materials.fictional);assert.equal(p.quality,100);assert.equal(p.kitre,b.kitre);assert.equal(p.od,b.od);assert.equal(p.target.water,m.water);assert.equal(p.target.pigment,m.pigment);assert.deepEqual(p.pigment,m.traits);assert.equal(Object.keys(m.labels).length,4);const changed=applyPreparedPigment({spread:1,density:1,grain:1,opacity:1},p);assert.equal(changed.spread,m.traits.spread);assert.equal(changed.density,m.traits.density);ideal.push(p.pigment);const wrong=evaluatePreparation({water:.36,kitre:1,od:0,pigment:.1,stir:0,rest:0},key);assert(wrong.quality<70);assert.notEqual(wrong.pigment.spread,p.pigment.spread);}
 assert.equal(new Set(ideal.map(x=>JSON.stringify(x))).size,4);
 assert(ideal[0].opacity<1&&ideal[2].grain>1.4&&ideal[3].spread>ideal[1].spread);
 const copied=regionalPreparationMaterials('afrika');copied.traits.grain=99;assert.equal(regionalPreparationMaterials('afrika').traits.grain,1.53);
 assert.equal(regionalPreparationMaterials('osmanli').fictional,false);
});

import {preparationPurpose,OTTOMAN_PREP_PURPOSES} from './prep.js';
test('Ottoman purpose presets provide distinct nominal and fully prepared bath targets',()=>{
 const results={};for(const purpose of Object.keys(OTTOMAN_PREP_PURPOSES)){const s=new PreparationSession('osmanli');s.setPurpose(purpose);assert.equal(s.recipe.purpose,purpose);s.stir().stir().stir().rest().rest().rest();const p=s.result();assert.equal(p.quality,100);assert.equal(p.kitre,p.target.kitre);assert.equal(p.od,p.target.od);assert(p.readiness.ready);assert(Object.values(p.checks).every(c=>c.direction==='ok'));results[purpose]=p;}
 assert(results.fine.kitre>results.balanced.kitre);assert(results.fine.pigment.spread<results.balanced.pigment.spread);
 assert(results.broad.kitre<results.balanced.kitre);assert(results.broad.pigment.spread>results.balanced.pigment.spread);assert(results.broad.pigment.opacity<results.balanced.pigment.opacity);
 assert.equal(preparationPurpose('japon','broad').id,'balanced');
 assert.equal(preparationPurpose('osmanli','__proto__').id,'balanced');assert.equal(prepDefaults('osmanli','constructor').kitre,.65);
});
test('mixing and resting change actual Ottoman bath before target is reached',()=>{
 const s=new PreparationSession('osmanli'),fresh=s.result();assert.equal(fresh.nominal.kitre,.65);assert.equal(fresh.nominal.od,.50);assert(fresh.kitre<fresh.nominal.kitre&&fresh.od<fresh.nominal.od);assert(!fresh.readiness.ready);
 s.stir().stir().stir();const mixed=s.result();assert(mixed.kitre>fresh.kitre&&mixed.od>fresh.od);assert(!mixed.readiness.ready);assert(mixed.quality>fresh.quality);
 s.rest().rest().rest();const ready=s.result();assert.equal(ready.kitre,.65);assert.equal(ready.od,.50);assert(ready.readiness.ready);assert.equal(ready.quality,100);assert(ready.pigment.grain<mixed.pigment.grain);
 const card=materialTestCard(fresh,{radius:48}),done=materialTestCard(ready,{radius:48});assert.notEqual(card.growthMs,done.growthMs);assert.notEqual(card.radius,done.radius);
});
test('ingredient guide uses normalized target, and corrective actions preserve custom color recipe',()=>{
 const s=new PreparationSession('osmanli');s.setName('Lacivert deneyi').setMix([{color:'#010203',weight:60},{color:'#ad3012',weight:40}]).setPurpose('fine');
 assert.equal(s.recipe.name,'Lacivert deneyi');assert.equal(s.recipe.mix.length,2);assert.equal(s.recipe.stir,0);
 s.set('water',.4).set('od',.8);let p=s.result();assert.equal(p.checks.water.direction,'increase');assert.equal(p.checks.od.direction,'decrease');
 s.correct('water').correct('od');p=s.result();assert.equal(p.checks.water.direction,'ok');assert.equal(p.checks.od.direction,'ok');assert.equal(s.recipe.mix[0].weight,60);
 const clone=new PreparationSession('osmanli').loadRecipe(s.recipe);assert.equal(clone.recipe.purpose,'fine');assert.equal(normalizePrep({water:.65,kitre:.65,od:.5,pigment:.6},'osmanli').purpose,'balanced');
});
