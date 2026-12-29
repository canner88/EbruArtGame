import {PreparationSession,regionalPreparationMaterials,prepDefaults,evaluatePreparation,OTTOMAN_PREP_PURPOSES} from './prep.js';
import {PreparationRecipes} from './prep-recipes.js';
import {analyzePalette,isHex,blendPigments} from './prep-color.js';
import {materialTestCard} from './prep-testcard.js';
import {THEMES} from './themes.js';
const fields=[['water','Su / seyreltme',35],['kitre','Kıvamlandırıcı (kitre)',0],['od','Yüzey etkin bileşen (öd)',0],['pigment','Pigment yoğunluğu',0]];
const pct=v=>Math.round(v*100)+'%',dec=(v,d=2)=>Number(v).toFixed(d).replace('.',',');
const CSS=`
#prepDialog{width:min(790px,calc(100vw - 26px));max-height:91dvh;overflow:auto}
#prepDialog .prep-sub{color:var(--muted,#9cabb0);font-size:12px;line-height:1.5;margin:0 0 10px}
#prepDialog .prep-layout{display:grid;grid-template-columns:1.15fr .85fr;gap:14px}
#prepDialog .prep-group{border:1px solid rgba(180,196,204,.18);border-radius:12px;background:#17272d;padding:12px;min-width:0}
#prepDialog .prep-group h3{margin:0 0 12px;font-size:13px;font-weight:650}
#prepDialog .prep-field label{display:flex;justify-content:space-between;gap:8px;color:#cedde0;font-size:12px}
#prepDialog .prep-field input{width:100%;accent-color:#d8b579;margin:6px 0 3px}
#prepDialog .prep-field-guide{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;font-size:10px;color:#c0d1d2}
#prepDialog .prep-field-guide [data-state=ok]{color:#a9d8bb}#prepDialog .prep-field-guide [data-state=adjust]{color:#f1d1a2}
#prepDialog .prep-field-guide button{padding:3px 7px;min-height:25px;font-size:10px;flex:none}
#prepDialog .prep-purpose{padding:8px;border:1px solid #47616a;border-radius:8px;margin-bottom:9px}
#prepDialog .prep-purpose label{font-size:12px;color:#e3c798}
#prepDialog .prep-stages{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:8px 0}
#prepDialog .prep-stages span{padding:6px 4px;text-align:center;border:1px solid #627d8460;border-radius:8px;color:#c0d1d2;font-size:10px}
#prepDialog .prep-stages [data-done=true]{background:#244b47;color:#c5f2e0;border-color:#5c9a86}
#prepDialog .prep-test .prep-target-drop{background:none;border:1px dashed #e7efec;box-shadow:none;opacity:.85;z-index:1;pointer-events:none;transition:none}
#prepDialog .prep-test [data-prep=drop]{z-index:0}#prepDialog .prep-test small{z-index:2;background:#223c43c9;padding:3px 5px;border-radius:5px}
#prepDialog .prep-actions{display:flex;flex-wrap:wrap;gap:7px;margin:12px 0}
#prepDialog .prep-actions button{flex:1;min-width:100px}
#prepDialog .prep-progress{display:flex;align-items:center;justify-content:space-between;font-size:11px;gap:8px;margin:7px 0}
#prepDialog progress{width:53%;height:8px;accent-color:#d8b579}
#prepDialog .prep-score{font-size:24px;color:#e1c48a;font-weight:600}
#prepDialog .prep-target{font-size:11px;color:#b7c6c9;line-height:1.5}
#prepDialog .prep-status{font-size:12px;color:#ccc7b5;padding:8px 0;min-height:30px;line-height:1.35}
#prepDialog .prep-notes{padding-left:17px;margin:6px 0 12px;color:#c0d0d3;line-height:1.45;font-size:12px}
#prepDialog .prep-test{background:radial-gradient(ellipse at 50% 30%,#809ba3,#355c6a);height:130px;width:100%;border-radius:14px;border:1px solid #7593a0;display:grid;place-items:center;position:relative;overflow:hidden}
#prepDialog .prep-test span{border-radius:50%;width:8px;height:8px;background:#a62d3d;box-shadow:0 0 8px #a62d3d88;transition:width .45s,height .45s,opacity .3s;position:absolute}
#prepDialog .prep-test small{position:absolute;bottom:7px;left:8px;color:#e1eef1;font-size:10px}
#prepDialog .prep-footer{border-top:1px solid rgba(180,196,204,.18);margin-top:10px;padding-top:10px;display:flex;align-items:center;gap:8px;justify-content:flex-end;flex-wrap:wrap}
#prepDialog .prep-footer button{min-width:120px}
#prepDialog .prep-nav{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}
#prepDialog .prep-nav button{padding:7px 11px;min-height:34px;flex:1}
#prepDialog .prep-nav button[aria-pressed=true]{border-color:#d8b579;color:#f7d8a2;background:#3d3430}
#prepDialog [hidden]{display:none!important}
#prepDialog .prep-entry{display:flex;gap:7px;align-items:center;margin:9px 0}
#prepDialog .prep-entry input[type=color]{width:41px;height:34px;flex:none;padding:2px;border:1px solid #667c84;background:#253c44;border-radius:6px}
#prepDialog .prep-entry input[type=range]{min-width:45px;flex:1;accent-color:#d8b579}
#prepDialog .prep-entry output{min-width:50px;text-align:right;font-size:12px}
#prepDialog .prep-entry .button{padding:6px 8px}
#prepDialog .prep-mix-preview{display:flex;align-items:center;gap:8px;padding:9px 0}
#prepDialog .prep-color-sample{display:inline-block;width:52px;height:37px;border:1px solid #82949b;border-radius:8px;flex:none}
#prepDialog .prep-input{width:100%;padding:8px;border-radius:7px;border:1px solid #61737b;background:#16252b;color:#e8efef;font:inherit;font-size:12px}
#prepDialog .prep-card-head{display:flex;gap:8px;justify-content:center;align-items:center;margin:9px 0}
#prepDialog .prep-probe{width:44%;height:112px;position:relative;display:grid;place-items:center;background:radial-gradient(ellipse at 30% 10%,#abc5c8,#43747a);border:1px solid #617d85;border-radius:10px;overflow:hidden;text-align:center}
#prepDialog .prep-probe span{position:absolute;border-radius:50%;height:48px;width:48px;box-shadow:0 0 5px #1f2e32}
#prepDialog .prep-probe small{position:absolute;bottom:4px;font-size:10px;background:#16252bd5;padding:2px 7px;border-radius:6px;color:#e0ecee}
#prepDialog .prep-table{width:100%;border-collapse:collapse;text-align:right;font-size:12px;color:#d8e4e4}
#prepDialog .prep-table th:first-child,#prepDialog .prep-table td:first-child{text-align:left}
#prepDialog .prep-table th,#prepDialog .prep-table td{padding:5px;border-bottom:1px solid #54717a40}
#prepDialog .prep-table th{color:#e4c18a;font-weight:600}
#prepDialog .prep-color-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(115px,1fr));gap:7px;margin:9px 0}
#prepDialog .prep-color-card{border:1px solid #46616a;border-radius:8px;padding:6px;background:#20343b;font-size:11px;color:#d7e4e5;min-width:0}
#prepDialog .prep-color-card label{display:flex;align-items:center;gap:3px;margin:5px 0}
#prepDialog .prep-color-card label span{overflow-wrap:anywhere}
#prepDialog .prep-color-card .sample-pair{display:flex;border:1px solid #869ba1;height:24px;border-radius:5px;overflow:hidden}
#prepDialog .prep-color-card .sample-pair span{width:50%}
#prepDialog .prep-color-card button{width:100%;padding:4px 3px;font-size:10px}
#prepDialog .prep-pair-list{padding:0;list-style:none;margin:6px 0;display:grid;gap:5px}
#prepDialog .prep-pair-list li{padding:7px;border:1px solid #47616a;border-radius:6px;font-size:11px;line-height:1.35}
#prepDialog .prep-pair-list .warning{color:#efb3a0}
@media(max-width:640px){#prepDialog .prep-layout{grid-template-columns:1fr}}
`;
export function mountPreparation({container=document.querySelector('.header-right'),getTheme=()=> 'osmanli',getSessionKey=()=>getTheme(),getColor=()=>THEMES[getTheme()]?.palette?.[0]?.[1]??'#a62d3d',getPigment=()=>({}),getPhysics=()=>({}),getMix=()=>.3,getRadius=()=>48,getAppliedPrep=()=>null,onColorSelect=null,onApply=()=>{},storage}={}){
 if(typeof container==='string')container=document.querySelector(container);
 if(!container)throw new Error('Preparation UI container missing');
 const button=document.createElement('button');button.className='button subtle';button.type='button';button.id='prepBtn';button.textContent='Hazırlık';container.append(button);
 const style=document.createElement('style');style.textContent=CSS;document.head.append(style);
 const dialog=document.createElement('dialog');dialog.id='prepDialog';dialog.setAttribute('aria-labelledby','prepTitle');
 dialog.innerHTML=`<div class="dialog-head"><div><p class="eyebrow">MALZEME HAZIRLAMA</p><h2 id="prepTitle">Banyo &amp; boya</h2></div><button class="iconbutton" data-prep="close" aria-label="Hazırlığı kapat">×</button></div>
 <p class="prep-sub">Bu eğitim simülasyonundaki oranlar <strong>oyun ölçeğidir</strong>; gerçek kimyasal karışım reçetesi değildir. Renkler, su ve kullanılan boya türü gerçek oyun parametrelerini etkiler.</p>
 <nav class="prep-nav" aria-label="Hazırlık bölümleri"><button type="button" class="button subtle" data-prep-tab="bath" aria-pressed="true">Banyo</button><button type="button" class="button subtle" data-prep-tab="mix" aria-pressed="false">Karışım &amp; reçete</button><button type="button" class="button subtle" data-prep-tab="card" aria-pressed="false">Prova kartı</button><button type="button" class="button subtle" data-prep-tab="palette" aria-pressed="false">Renk danışmanı</button></nav>
 <div class="prep-layout" data-prep-panel="bath"><section class="prep-group"><h3>01 · Banyoyu hazırla</h3><div class="prep-purpose" data-prep="purposeWrap"><label for="prepPurpose">Hazırlık amacı</label><select class="prep-input" data-prep="purpose" id="prepPurpose"><option value="balanced">Dengeli battal</option><option value="fine">İnce damar</option><option value="broad">Geniş yayılım</option></select><p class="prep-target" data-prep="purposeDescription"></p></div><div data-prep="fields"></div><p class="prep-target" data-prep="target"></p><div class="prep-actions"><button class="button subtle" data-prep="stir" type="button">Karıştır</button><button class="button subtle" data-prep="rest" type="button">Dinlendir (+10 oyun dk.)</button></div><div class="prep-progress"><span data-prep="stirLabel"></span><progress data-prep="stirProgress" value="0" max="3" aria-label="Karıştırma"></progress></div><div class="prep-progress"><span data-prep="restLabel"></span><progress data-prep="restProgress" value="0" max="3" aria-label="Dinlendirme"></progress></div></section>
 <section class="prep-group"><h3>02 · Deneme damlası</h3><div class="prep-test" data-prep="preview"><span data-prep="drop"></span><span class="prep-target-drop" data-prep="targetDrop" hidden></span><small>Hesaplanan oyun provası · kesikli çizgi hedef</small></div><div class="prep-actions"><button class="button subtle" data-prep="test" type="button">Deneme damlası</button></div><div class="prep-score" data-prep="score" aria-live="polite"></div><p class="prep-target" data-prep="result"></p><p class="prep-target" data-prep="effective"></p><div class="prep-stages"><span data-prep="mixedStage">1 · Karıştır</span><span data-prep="restedStage">2 · Dinlendir</span><span data-prep="testedStage">3 · Test et</span></div><p data-prep="applied" class="prep-target"></p><div class="prep-actions"><button class="button subtle" data-prep="loadApplied" type="button">Son uygulananı yükle</button></div><ul class="prep-notes" data-prep="notes"></ul></section></div>
 <div class="prep-layout" data-prep-panel="mix" hidden><section class="prep-group"><h3>03 · Özel pigment karışımı</h3><p class="prep-target">Birden beşe renk bileşeni ve göreli payları. Optik yoğunluk yaklaşımıyla karışır; hepsi donanımlı tek boya türünün niteliğine bağlıdır. Ayrı sarf veya ücretsiz premium pigment üretmez.</p>
 <div data-prep="mixRows"></div><div class="prep-actions"><button class="button subtle" data-prep="addMix" type="button">+ Pigment ekle</button><button class="button subtle" data-prep="clearMix" type="button">Karışımı kapat</button></div><div class="prep-mix-preview"><span class="prep-color-sample" data-prep="mixSwatch"></span><b data-prep="mixHex"></b></div><p class="prep-target" data-prep="mixTraits"></p></section>
 <section class="prep-group"><h3>04 · Reçete defteri</h3><label for="prepRecipeName" class="prep-target">Reçete adı (aynı isim günceller)</label><input class="prep-input" data-prep="recipeName" id="prepRecipeName" maxlength="48" placeholder="Ör. Lapis ve mercan"><div class="prep-actions"><button class="button primary" data-prep="saveRecipe" type="button">Reçeteyi kaydet</button></div><label class="prep-target" for="prepRecipeList">Saklanan reçeteler (30'a kadar)</label><select class="prep-input" id="prepRecipeList" data-prep="recipeList"></select><div class="prep-actions"><button class="button subtle" data-prep="loadRecipe" type="button">Reçeteyi yükle</button><button class="button subtle" data-prep="removeRecipe" type="button">Seçili reçeteyi sil</button></div><p class="prep-target">Su, kıvam, öd, yoğunluk, karıştırma/dinlendirme ve çoklu renk oranı yerel kayıtla korunur. Başka atölyede yüklediğinde bölgesel hedef değişebilir; tekne ancak uygularsan değişir.</p></section></div>
 <section class="prep-group" data-prep-panel="card" hidden><h3>05 · Malzeme test kartı / Prova</h3><p class="prep-target">Aynı alet çapı, aynı seçili pigment ve canlı fizik ayarlarıyla iki koşul kıyaslanır. Hesap, damla yayılımı ve büyüme süresinde oyunun kullandığı formüllere dayanır; önizleme GPU yerine nitel görseldir. Sarf tüketmez, tekneye dokunmaz.</p><label class="prep-target">Sol koşul <select class="prep-input" data-prep="cardBaseline"><option value="regional">Bölgesel standart (hazırlıksız)</option><option value="applied">Son uygulanan hazırlık</option></select></label><div class="prep-card-head"><div class="prep-probe"><span data-prep="rawProbe"></span><small data-prep="rawName">Standart</small></div><div class="prep-probe"><span data-prep="preparedProbe"></span><small>Taslak</small></div></div><table class="prep-table"><thead><tr><th>Ölçü</th><th>Sol koşul</th><th>Hazırlık taslağı</th></tr></thead><tbody data-prep="cardRows"></tbody></table><p class="prep-target">Tam boya yükü; mesafe oyun pikseli bazında referans boyutu kullanır, gerçek cm değildir.</p></section>
 <section class="prep-group" data-prep-panel="palette" hidden><h3>06 · Palet uyumu ve renk görüşü</h3><p class="prep-target">Atölye paletinden karşılaştıracağın renkleri seç. Solda gerçek renk, sağda seçili görme önizlemesi. Kontrast oranı göreli parlaklığa; uzaklık Oklab ekran renk farkına dayanır. Bu sanatsal öneridir, tıbbi görüş testi veya erişilebilirlik garantisi değildir.</p><label class="prep-target">Görüş önizlemesi <select class="prep-input" data-prep="vision"><option value="normal">Normal</option><option value="protan">Protan (kırmızı algısı)</option><option value="deutan">Deutan (yeşil algısı)</option><option value="tritan">Tritan (mavi-sarı)</option><option value="mono">Gri tonlama</option></select></label><div class="prep-color-grid" data-prep="paletteColors"></div><p class="prep-target" data-prep="paletteSummary"></p><div class="prep-layout"><div><h3>Belirgin renk çiftleri</h3><ul class="prep-pair-list" data-prep="recommendations"></ul></div><div><h3>Karışabilecek çiftler</h3><ul class="prep-pair-list" data-prep="warnings"></ul></div></div></section>
 <p class="prep-status" data-prep="status" role="status"></p><div class="prep-footer"><button class="button subtle" data-prep="reset" type="button">Hedef oranlara dön</button><button class="button primary" data-prep="apply" type="button">Hazırlığı tekneye uygula</button></div>`;
 document.body.append(dialog);
 const el=k=>dialog.querySelector('[data-prep="'+k+'"]'),sessions=new Map(),inputs=new Map(),outputs=new Map(),labels=new Map(),guides=new Map(),correctButtons=new Map(),paletteSelection=new Map();
 let availableStorage=storage;try{if(availableStorage===undefined)availableStorage=globalThis.localStorage;}catch{}
 const book=new PreparationRecipes(availableStorage);
 const current=()=>{const t=getTheme(),key=String(getSessionKey());if(!sessions.has(key)){const s=new PreparationSession(t),applied=getAppliedPrep();if(applied?.theme===t&&applied.recipe)s.loadRecipe(applied.recipe,applied.name);sessions.set(key,s);}return sessions.get(key);};
 const themePalette=()=>THEMES[getTheme()]?.palette??THEMES.osmanli.palette;
 let tab='bath';
 for(const [k,label,min] of fields){const box=document.createElement('div');box.className='prep-field';const lab=document.createElement('label');lab.htmlFor='prep-'+k;const labelText=document.createTextNode(label);labels.set(k,labelText);lab.append(labelText);const out=document.createElement('output');out.id='prep-out-'+k;lab.append(out);const input=document.createElement('input');input.id='prep-'+k;input.type='range';input.min=String(min);input.max='100';input.step='1';inputs.set(k,input);outputs.set(k,out);input.addEventListener('input',()=>{current().set(k,Number(input.value)/100);paint('Oran değişti. Yeniden karıştırıp dinlendir.');});const guide=document.createElement('div');guide.className='prep-field-guide';const hint=document.createElement('span');hint.dataset.prepGuide=k;guides.set(k,hint);const correct=document.createElement('button');correct.className='button subtle';correct.type='button';correct.textContent='Hedefe getir';correct.dataset.prepCorrect=k;correctButtons.set(k,correct);correct.setAttribute('aria-label',label+' hedefe getir');correct.addEventListener('click',()=>{current().correct(k);paint('Seçili bileşen hedefe getirildi; yeniden karıştır ve dinlendir.');});guide.append(hint,correct);box.append(lab,input,guide);el('fields').append(box);}
 function paint(status='',rebuild=true){
   const s=current(),result=s.result(),materials=regionalPreparationMaterials(s.theme);
   el('purposeWrap').hidden=s.theme!=='osmanli';el('purpose').value=s.recipe.purpose;el('purposeDescription').textContent=result.purpose.description;
   for(const [k,input] of inputs){input.value=String(Math.round(s.recipe[k]*100));outputs.get(k).value=pct(s.recipe[k]);labels.get(k).textContent=materials.labels[k];const c=result.checks[k],hint=guides.get(k),b=correctButtons.get(k);hint.textContent=(c.direction==='ok'?'✓ Uygun':c.direction==='increase'?'↑ Biraz artır':'↓ Biraz azalt')+' · hedef '+pct(c.target);hint.dataset.state=c.direction==='ok'?'ok':'adjust';b.disabled=Math.abs(c.delta)<.005;b.setAttribute('aria-label',materials.labels[k]+' hedefe getir');}
   el('target').textContent=materials.name+(materials.fictional?' · Özgün oyun kurgusu, gerçek reçete değil. ':' · Bölgesel oyun hedefi: ')+'Su '+pct(result.target.water)+' · etkili kıvam '+pct(result.target.kitre)+' · yüzey etkinliği '+pct(result.target.od)+' · pigment '+pct(result.target.pigment)+'.';
   el('stirLabel').textContent='Karıştırma: '+Math.min(3,s.recipe.stir)+'/3';el('stirProgress').value=Math.min(3,s.recipe.stir);
   el('restLabel').textContent='Oyun süresi: '+s.recipe.rest*10+'/30 dk.';el('restProgress').value=s.recipe.rest;
   el('rest').disabled=s.recipe.stir<3||s.recipe.rest===3;el('stir').disabled=s.recipe.stir>=3;
   el('score').textContent=result.quality+'/100 '+(s.tested?'test uyumu':'taslak uyumu');
   el('effective').textContent='Şimdi uygulanırsa: kıvam '+pct(result.kitre)+' · yüzey etkinliği '+pct(result.od)+(result.readiness.ready?' · hazır banyo':' · tam hazırlanınca '+pct(result.nominal.kitre)+' / '+pct(result.nominal.od))+'.';
   for(const [key,done] of [['mixedStage',s.recipe.stir>=3],['restedStage',s.recipe.rest>=3],['testedStage',s.tested]]){el(key).dataset.done=String(done);el(key).setAttribute('aria-label',el(key).textContent+(done?' tamamlandı':' bekliyor'));}
   const applied=getAppliedPrep();el('loadApplied').disabled=!(applied?.theme===s.theme&&applied.recipe);el('applied').textContent=el('loadApplied').disabled?'Tekneye uygulanmış bir hazırlık yok.':'Teknedeki son hazırlık: '+(applied.purpose?.name??'Özel hazırlık')+' · '+applied.quality+'/100. Bu pencere ayrı taslaktır.';
   const drop=el('drop'),targetDrop=el('targetDrop');targetDrop.hidden=!s.tested;
   if(s.tested){const p=getPigment()??{},opts={effect:p.effect??p,physics:getPhysics(),mixAmount:getMix(),radius:getRadius(),color:getColor(),theme:s.theme},probe=materialTestCard(result,opts),target=materialTestCard(evaluatePreparation({...prepDefaults(s.theme,s.recipe.purpose),stir:3,rest:3,mix:s.recipe.mix},s.theme),opts),scale=Math.min(68/probe.referenceRadius,105/Math.max(1,probe.radius,target.radius));const size=c=>Math.max(3,c.radius*scale)+'px';
    drop.style.width=drop.style.height=size(probe);targetDrop.style.width=targetDrop.style.height=size(target);drop.style.transitionDuration=Math.min(1.5,probe.growthMs/1000)+'s';drop.style.background=probe.color;drop.style.opacity=String(probe.opacity);drop.style.border=Math.min(5,probe.grain*1.1)+'px dotted #ffffff55';drop.style.filter='blur('+Math.min(2,probe.softness*1.2)+'px)';
    el('result').textContent='Damla '+dec(probe.radius,1)+' oyun px (hedef '+dec(target.radius,1)+') · büyüme '+Math.round(probe.growthMs)+' ms · opaklık '+pct(probe.opacity)+'.';
   }else{drop.style.width=drop.style.height='8px';drop.style.opacity='0';el('result').textContent='Deneme damlası, seçili boya ve akış ayarlarıyla sonucu hedef banyo ile karşılaştırır.';}
   el('notes').replaceChildren();for(const note of result.notes.slice(0,s.tested?12:3)){const li=document.createElement('li');li.textContent=note;el('notes').append(li);}
   if(tab==='mix')paintMix(rebuild,result);if(tab==='card')paintCard();if(tab==='palette')paintPalette();
   el('status').textContent=status||'Yeterince karıştırıp dinlendirmezsen tekne yine hazırlanır ama pigment kalitesi düşer. Hazırlık ancak uygula ile çalışma teknesine geçer.';
 }
 function setTab(id){tab=id;for(const p of dialog.querySelectorAll('[data-prep-panel]'))p.hidden=p.dataset.prepPanel!==id;for(const b of dialog.querySelectorAll('[data-prep-tab]'))b.setAttribute('aria-pressed',String(b.dataset.prepTab===id));paint();}
 function paintMix(rebuild,result){
   const s=current(),components=s.recipe.mix,wrap=el('mixRows');
   if(rebuild){wrap.replaceChildren();components.forEach((c,index)=>{
      const row=document.createElement('div');row.className='prep-entry';row.dataset.mixIndex=String(index);
      const picker=document.createElement('input');picker.type='color';picker.value=c.color;picker.setAttribute('aria-label','Pigment '+(index+1)+' rengi');picker.dataset.mixColor=String(index);
      const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.value=String(c.weight);slider.setAttribute('aria-label','Pigment '+(index+1)+' göreli payı');slider.dataset.mixRatio=String(index);
      const out=document.createElement('output');out.dataset.mixPercent=String(index);
      const remove=document.createElement('button');remove.className='button subtle';remove.type='button';remove.textContent='−';remove.setAttribute('aria-label','Pigment '+(index+1)+' kaldır');remove.onclick=()=>{s.setMix(s.recipe.mix.filter((_,i)=>i!==index));paint('Pigment çıkarıldı. Yeniden karıştır ve dinlendir.');};
      const update=()=>{const next=s.recipe.mix.map((v,i)=>i===index?{color:picker.value,weight:Number(slider.value)}:v);s.setMix(next);paint('Karışım değişti; tekrar karıştırıp dinlendir.',false);};picker.addEventListener('input',update);slider.addEventListener('input',update);row.append(picker,slider,out,remove);wrap.append(row);
   });}
   const total=components.reduce((n,c)=>n+c.weight,0);
   for(const o of wrap.querySelectorAll('[data-mix-percent]')){const c=components[Number(o.dataset.mixPercent)];o.value=c&&total?pct(c.weight/total):'0%';}
   const mix=result.mix;el('mixHex').textContent=mix?mix.color.toUpperCase():'Karışım yok';
   el('mixSwatch').style.background=mix?.color||'#263940';el('mixTraits').textContent=mix?'Oyun bileşimi: yayılım ×'+dec(mix.traits.spread)+' · yoğunluk ×'+dec(mix.traits.density)+' · doku ×'+dec(mix.traits.grain)+'.':'Renk bileşeni ekle. Karışım seçilmezse mevcut renk korunur.';
   el('addMix').disabled=components.length>=5;el('clearMix').disabled=components.length===0;
   if(document.activeElement!==el('recipeName'))el('recipeName').value=s.recipe.name;
   if(rebuild)paintBook();
 }
 function paintBook(selected=el('recipeList').value){
   const list=el('recipeList');list.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent='Bir reçete seç';list.append(empty);
   for(const r of book.list()){const o=document.createElement('option');o.value=r.name;o.textContent=r.name+' · '+(THEMES[r.theme]?.name??r.theme);list.append(o);}
   if([...list.options].some(o=>o.value===selected))list.value=selected;
   el('loadRecipe').disabled=!list.value;el('removeRecipe').disabled=!list.value;
 }
 function paintCard(){
   const s=current(),p=getPigment()??{},opts={effect:p.effect??p,physics:getPhysics(),mixAmount:getMix(),radius:getRadius(),color:getColor(),theme:getTheme()},baseline=el('cardBaseline').value==='applied'?getAppliedPrep():null;
   const raw=materialTestCard(baseline,opts),ref=materialTestCard(s.result(),opts);el('rawName').textContent=baseline?'Son hazırlık':'Standart';
   for(const [key,card] of [['rawProbe',raw],['preparedProbe',ref]]){const spot=el(key);spot.style.width=spot.style.height=Math.max(15,Math.min(100,69*card.radius/card.referenceRadius))+'px';spot.style.background=card.color;spot.style.opacity=String(card.opacity);spot.style.border=Math.max(1,Math.min(5,card.grain*1.25))+'px dotted #ffffff45';spot.style.filter='blur('+Math.min(3,card.softness*2)+'px)';}
   const tbody=el('cardRows');tbody.replaceChildren();
   const measures=[['Damla yarıçapı',v=>dec(v.radius,1)+' px'],['Büyüme süresi',v=>Math.round(v.growthMs)+' ms'],['Etkili kıvam',v=>pct(v.kitre)],['Yüzey etkinliği',v=>pct(v.od)],['Opaklık',v=>pct(v.opacity)],['Pigment yoğunluğu',v=>dec(v.density)],['Renk komşuluğu itişi',v=>dec(v.affinity)],['Kenar yumuşaklığı',v=>dec(v.softness)],['Doku tanesi',v=>dec(v.grain)],['Akış hareketliliği',v=>dec(v.mobility)],['Akış sönümü',v=>dec(v.damping)],['Hazırlık uyumu',v=>v.quality===null?'—':v.quality+'/100']];
   for(const [name,fn] of measures){const tr=document.createElement('tr');for(const value of [name,fn(raw),fn(ref)]){const td=document.createElement('td');td.textContent=value;tr.append(td);}tbody.append(tr);}
 }
 function paintPalette(){
   const key=String(getSessionKey()),mode=el('vision').value,colors=themePalette().map(([name,color])=>({name,color}));
   const mixed=current().result().mixedColor,actual=getColor();
   if(isHex(actual))colors.unshift({name:'Seçili renk',color:actual});if(isHex(mixed))colors.unshift({name:'Karışım',color:mixed});
   const all=analyzePalette(colors,mode).colors;
   if(!paletteSelection.has(key))paletteSelection.set(key,new Map());
   const selected=paletteSelection.get(key),wrap=el('paletteColors');wrap.replaceChildren();
   for(const c of all){
     if(!selected.has(c.color))selected.set(c.color,true);
     const item=document.createElement('div');item.className='prep-color-card';
     const pair=document.createElement('div');pair.className='sample-pair';for(const value of [c.color,c.preview]){const sw=document.createElement('span');sw.style.background=value;sw.title=value;pair.append(sw);}
     const lab=document.createElement('label'),check=document.createElement('input'),name=document.createElement('span');check.type='checkbox';check.checked=selected.get(c.color);check.setAttribute('aria-label',c.name+' karşılaştır');name.textContent=c.name;check.addEventListener('change',()=>{selected.set(c.color,check.checked);paintPalette();});lab.append(check,name);item.append(pair,lab);
     if(typeof onColorSelect==='function'){const choose=document.createElement('button');choose.className='button subtle';choose.type='button';choose.textContent='Boyayı seç';choose.addEventListener('click',()=>{onColorSelect(c.color,c.name);paint('Çizim rengi seçildi: '+c.name+'.');});item.append(choose);}
     wrap.append(item);
   }
   const result=analyzePalette(all.filter(c=>selected.get(c.color)),mode);el('paletteSummary').textContent=result.colors.length+' renk · '+result.pairs.length+' çift · '+result.weak.length+' düşük ayrım uyarısı.';
   const renderPairs=(key,rows,warning)=>{const box=el(key);box.replaceChildren();if(!rows.length){const li=document.createElement('li');li.textContent=warning?'Belirgin düşük ayrım yok.':'En az iki farklı renk seç.';box.append(li);}
     for(const p of rows){const li=document.createElement('li');if(warning)li.className='warning';li.textContent=p.names.join(' + ')+' · '+p.harmony+' · kontrast '+dec(p.contrast,1)+':1 · renk farkı '+dec(p.delta,2);box.append(li);}};
   renderPairs('recommendations',result.recommendations,false);renderPairs('warnings',result.weak.slice(0,5),true);
 }
 function open(){setTab('bath');if(!dialog.open)dialog.showModal();}
 for(const b of dialog.querySelectorAll('[data-prep-tab]'))b.addEventListener('click',()=>setTab(b.dataset.prepTab));
 button.addEventListener('click',open);el('close').addEventListener('click',()=>dialog.close());
 el('stir').addEventListener('click',()=>{current().stir();paint('Bir tur karıştırıldı. Topaklar azalıyor.');});
 el('rest').addEventListener('click',()=>{current().rest();paint('10 oyun dakikası geçti. Banyo sakinleşti.');});
 el('test').addEventListener('click',()=>{current().test();paint('Deneme damlası sonucu ölçüldü. Oranları değiştirebilir veya uygulayabilirsin.');});
 el('purpose').addEventListener('change',()=>{current().setPurpose(el('purpose').value);paint('Hazırlık hedefi seçildi. Renk karışımı korunuyor; banyoyu yeniden hazırla.');});
 el('loadApplied').addEventListener('click',()=>{const s=current(),applied=getAppliedPrep();if(applied?.theme===s.theme&&applied.recipe){s.loadRecipe(applied.recipe,applied.name);paint('Son uygulanan hazırlık taslağa alındı; tekne değiştirilmedi.');}});
 el('reset').addEventListener('click',()=>{const s=current();s.setPurpose(s.recipe.purpose);paint('Hedef oranlara dönüldü; özel renk karışımı korundu. Karıştır ve dinlendir.');});
 el('addMix').addEventListener('click',()=>{const s=current();if(s.recipe.mix.length>=5)return;const available=themePalette().map(p=>p[1]);const color=available.find(c=>!s.recipe.mix.some(p=>p.color===c))??available[0];s.setMix([...s.recipe.mix,{color,weight:50}]);paint('Pigment bileşeni eklendi.');});
 el('clearMix').addEventListener('click',()=>{current().setMix([]);paint('Özel karışım kapatıldı; mevcut oyun rengi korunur.');});
 el('recipeName').addEventListener('input',()=>current().setName(el('recipeName').value));
 el('recipeList').addEventListener('change',()=>paintBook());
 el('saveRecipe').addEventListener('click',()=>{const s=current();s.setName(el('recipeName').value);const r=book.save(s.recipe.name,getTheme(),s.recipe);paint(r.message);if(r.ok)paintBook(r.recipe.name);});
 el('loadRecipe').addEventListener('click',()=>{const r=book.load(el('recipeList').value);if(r){current().loadRecipe(r.recipe,r.name);paint('Reçete taslağa yüklendi; geçerli atölye hedefi ile değerlendirilir.');paintBook(r.name);}});
 el('removeRecipe').addEventListener('click',()=>{const value=el('recipeList').value;if(!value)return;const r=book.remove(value);paint(r.message);paintBook('');});
 el('cardBaseline').addEventListener('change',paintCard);el('vision').addEventListener('change',paintPalette);
 el('apply').addEventListener('click',()=>{const applied=onApply(current().result());if(applied!==false)dialog.close();else paint('Hazırlık uygulanamadı; lütfen tekne durumunu kontrol et.');});
 return {open,refresh:()=>paint(),button,dialog,current,book,setTab};
}
