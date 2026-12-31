// Ebru R7 preparation. Only UI and explicit settings transport; actual
// pigment spreading/transfer is supplied by Blood + the host paper renderer.
const PREP_R7_PALETTES=[
 ['#153f50','#2b8884','#b94738','#cda05a','#46644b','#f2e3bf'],
 ['#173c46','#177c80','#9fc4b2','#f2d6a0','#b94c3f','#ece6ca'],
 ['#24344a','#484372','#8f5768','#d89d72','#86a7a6','#f0dfbc']
];
const PREP_R7_PIGMENTS=[
 ['Gülbahar · kırmızı toprak','#b94738'],['Sarı toprak · altın tonu','#cda05a'],
 ['Lacivert · derin mavi','#24344a'],['Çivit esintisi · turkuaz','#2b8884'],
 ['Yeşil · zeytin tonu','#46644b'],['Krem · açık ton','#f2e3bf'],
 ['İs esintisi · koyu ton','#303438']
];
const PREP_R7_PAPERS=[
 ['Âherli kâğıt','Düzgün yüzey · düşük yatay yayılma','#f7ecd2'],
 ['Pamuklu sanat kâğıdı','Yumuşak lif · orta yayılma','#f9f5e8'],
 ['El yapımı lifli kâğıt','Belirgin lif · daha geniş yayılma','#f1e5cc'],
 ['İnce pirinç kâğıdı','İnce doku · ölçülü yayılma','#f7f3de'],
 ['Keten dokulu kâğıt','Yönlü lif · dokulu yayılma','#f1ebdb']
];
const PREP_R7_PROFILES={
 thin:[64,30],balanced:[50,50],rich:[40,75]
};
const PREP_R7_BATH_STAGES=[
 ['Suyu ölç','Temiz suyu son hacme göre ölç.'],
 ['Kitreyi ıslat','Kitrenin şişmesi için bekleme adımını başlat. Gerçekte süreç saatler alabilir.'],
 ['Karıştır','Yumuşayan kitreyi homojen kıvama getir; gerekirse su ilave edilir.'],
 ['Dinlendir','Kabarcıkların ve tortunun azalmasına zaman ver. Bu ekranda süre hızlandırılmıştır.'],
 ['Süz','İnce bir bezden geçirerek kalan parçaları ayır.'],
 ['Tekneye al','Hazırlık tamamlandı; dijital kıvam ayarı atölyeye aktarılabilir.']
];
const PREP_R7_PAINT_STAGES=[
 ['Rengi seç','İki örnek pigmenti ve karışım oranını belirle.'],
 ['Ez ve birleştir','Pigmenti düz yüzeyde işleme adımını canlandır.'],
 ['Ayır ve karıştır','Örnek boyayı homojenleştir.'],
 ['Öd ayarını tamamla','Yayılma ve yoğunluk değerlerini onayla.']
];
const prepR7Clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const prepR7Int=(n,fallback=50)=>Number.isInteger(n)&&n>=0&&n<=100?n:fallback;
const prepR7Hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)?x.toLowerCase():null;
const prepR7Clone=x=>typeof structuredClone==='function'?structuredClone(x):JSON.parse(JSON.stringify(x));
// MEB textbook nominal reference: 60–80 g kitre diluted to 8 L.
// 3.5–14 g/L is an explicit *digital training range*, not a rheology law.
export function prepR7Bath(volume,grams){
  if(!Number.isFinite(volume)||volume<.5||volume>12||!Number.isFinite(grams)||grams<=0||grams>180)return {valid:false,ratio:null,kitre:null};
  const ratio=grams/volume,valid=ratio>=3.5-1e-6&&ratio<=14+1e-6;
  return {valid,ratio,kitre:Math.round(prepR7Clamp((ratio-3.5)/10.5,0,1)*100)};
}
// Attenuation-inspired RGB interpolation. Deliberately a screen-color
// mixing proxy, not spectral pigment chemistry or a measured paint formula.
export function prepR7Mix(a,b,percent){
  a=prepR7Hex(a);b=prepR7Hex(b);
  if(!a||!b||!Number.isFinite(percent)||percent<0||percent>100)throw Error('Geçersiz pigment karışımı.');
  if(percent===0||a===b)return a;if(percent===100)return b;
  const t=percent/100;let hex='#';
  for(let j=1;j<=5;j+=2){
    const x=parseInt(a.slice(j,j+2),16),y=parseInt(b.slice(j,j+2),16);
    const channel=Math.round(Math.exp((1-t)*Math.log(x+1)+t*Math.log(y+1))-1);
    hex+=prepR7Clamp(channel,0,255).toString(16).padStart(2,'0');
  }
  return hex;
}
export function prepR7Settings(draft){
  const bath=prepR7Bath(draft.volume,draft.grams);
  if(!bath.valid||![draft.od,draft.density].every(n=>Number.isInteger(n)&&n>=0&&n<=100)||!Number.isInteger(draft.paper)||draft.paper<0||draft.paper>=PREP_R7_PAPERS.length||![draft.mirror,draft.absorb,draft.observed].every(x=>typeof x==='boolean'))throw Error('Hazırlık ayarları geçersiz.');
  return {kitre:bath.kitre,od:draft.od,density:draft.density,customColor:prepR7Mix(draft.a,draft.b,draft.mix),customActive:true,paper:draft.paper,paperMirror:draft.mirror,paperAbsorb:draft.absorb,observedTiming:draft.observed};
}
function prepR7Initial(recipe){
  const s=recipe?.settings||{},k=prepR7Int(s.kitre);
  const color=(s.customActive&&prepR7Hex(s.customColor))||PREP_R7_PALETTES[s.theme]?.[s.colorIndex]||PREP_R7_PALETTES[0][0];
  return {volume:8,grams:Math.round((3.5+10.5*k/100)*80)/10,a:color,b:PREP_R7_PIGMENTS[5][1],mix:0,od:prepR7Int(s.od),density:prepR7Int(s.density),paper:Number.isInteger(s.paper)&&s.paper>=0&&s.paper<5?s.paper:0,mirror:s.paperMirror===true,absorb:s.paperAbsorb===true,observed:s.observedTiming===true};
}
let PREP_R7_MOUNT_ID=0;
const PREP_R7_CSS=`
.r7prep{--p-ink:#f5e9d4;--p-muted:#b8b4a5;--p-gold:#d7bc87;--p-bg:#202823;color:var(--p-ink);font:14px/1.48 system-ui,sans-serif;min-width:0}
.r7prep *{box-sizing:border-box}.r7prep h2,.r7prep h3,.r7prep p{margin:0}.r7prep h2{font:600 clamp(23px,4vw,30px)/1.2 Georgia,serif}.r7prep h3{font:600 18px/1.2 Georgia,serif}
.r7prep button,.r7prep input,.r7prep select{font:inherit;color:inherit;min-width:0;max-width:100%}
.r7prep button{cursor:pointer;background:#2d3830;border:1px solid #566458;border-radius:7px;padding:9px 13px;min-height:43px;transition:background .15s,border-color .15s}
.r7prep button:hover:not(:disabled){background:#415346;border-color:#c6b181}.r7prep button:disabled{opacity:.42;cursor:not-allowed}.r7prep button:focus-visible,.r7prep input:focus-visible,.r7prep select:focus-visible{outline:2px solid #efd09a;outline-offset:2px}
.r7prep button.r7-primary{background:#cdb482;color:#17221b;font-weight:650;border-color:#eed6ab}.r7prep button.r7-primary:hover:not(:disabled){background:#ead0a1}
.r7prep .r7-head,.r7prep .r7-footer{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.r7prep .r7-head{padding-bottom:14px;border-bottom:1px solid #536055}#r7Dialog .r7prep .r7-head{display:none}.r7prep .r7-eyebrow{display:block;font-size:10px;letter-spacing:.19em;text-transform:uppercase;color:var(--p-gold);font-weight:750;margin-bottom:5px}
.r7prep .r7-muted{color:var(--p-muted);font-size:12px}.r7prep .r7-note{font-size:12px;color:#d2c4a3;max-width:60ch}
.r7prep .r7-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:11px 0}
.r7prep .r7-tabs button{text-align:left;padding:9px 11px}.r7prep .r7-tabs button span{display:block;font-size:10px;color:var(--p-muted)}.r7prep .r7-tabs button[aria-selected=true]{background:#39483c;border-color:var(--p-gold);color:#ffdf9e}
.r7prep .r7-tabs button[data-ready=true] span{color:#9ed3ac}
.r7prep .r7-panel{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:15px;padding:14px;background:linear-gradient(145deg,#263129,#202720);border:1px solid #49594d;border-radius:12px}
.r7prep .r7-panel[hidden]{display:none!important}.r7prep .r7-field{display:flex;flex-direction:column;gap:6px;min-width:0;font-size:12px;color:var(--p-muted)}
.r7prep .r7-field input[type=number],.r7prep .r7-field select{width:100%;min-height:42px;border-radius:6px;background:#161f19;border:1px solid #637364;padding:8px;color:var(--p-ink)}
.r7prep .r7-field input[type=range]{width:100%;accent-color:#d5b982;min-height:30px;margin:0}
.r7prep .r7-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.r7prep .r7-stack{display:flex;flex-direction:column;gap:11px;min-width:0}
.r7prep .r7-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.r7prep .r7-row button{padding:6px 10px;min-height:38px;font-size:12px}.r7prep .r7-row button[aria-pressed=true]{background:#405345;border-color:#dfc48b;color:#ffe1a2}.r7prep .r7-slider{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;row-gap:3px}.r7prep .r7-slider span{text-align:right;font-variant-numeric:tabular-nums}.r7prep .r7-slider input{grid-column:1/-1}
.r7prep .r7-metric{border:1px solid #59675b;border-radius:9px;background:#19231c;padding:11px}.r7prep .r7-metric strong{font-size:20px;color:var(--p-gold);font-variant-numeric:tabular-nums}
.r7prep .r7-meter{height:6px;background:#101711;border-radius:20px;overflow:hidden;margin-top:9px}.r7prep .r7-meter span{display:block;height:100%;width:0;background:linear-gradient(90deg,#789d83,#e0b775);transition:width .3s}
.r7prep .r7-stage{background:#19201b;border:1px solid #506253;border-radius:10px;padding:13px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-start;gap:10px;min-width:0}
.r7prep .r7-stage-steps{display:grid;gap:5px;margin:0;padding:0;list-style:none;font-size:12px;color:#a3a99b}
.r7prep .r7-stage-steps li{display:flex;align-items:center;gap:8px}.r7prep .r7-stage-steps b{width:19px;height:19px;display:grid;place-items:center;border:1px solid #627164;color:#b8b4a5;border-radius:50%;font-size:10px;flex:none}
.r7prep .r7-stage-steps li[data-done=true]{color:#d9e7d2}.r7prep .r7-stage-steps li[data-done=true] b{border-color:#8ec09a;background:#3b5541;color:#d4f3d6}
.r7prep .r7-vessel{height:140px;position:relative;display:grid;place-items:center;overflow:hidden;border-radius:11px;background:radial-gradient(ellipse at 50% 70%,#50604c,#1c2820 70%)}
.r7prep .r7-bowl{width:80%;height:90px;border:4px solid #c2afa0;border-radius:9% 9% 35% 35%/15% 15% 50% 50%;box-shadow:inset 0 0 12px #0c100d,0 12px 20px #0b100c80;overflow:hidden;position:relative;transform:perspective(210px) rotateX(-8deg);background:#756e5c}
.r7prep .r7-liquid{position:absolute;bottom:0;left:0;right:0;height:40%;background:linear-gradient(175deg,#dbd7b685,#9ba48dcc 40%,#64735b);border-top:1px solid #f1e4be;transition:height .5s,background .5s}
.r7prep .r7-liquid:before{content:'';position:absolute;left:0;right:0;top:-3px;height:8px;border-radius:50%;background:#d4d7b0b0}
.r7prep .r7-vessel[data-bath-stage='1'] .r7-liquid,.r7prep .r7-vessel[data-bath-stage='2'] .r7-liquid{background:radial-gradient(circle,#dce6c9 0 2px,transparent 3px) 0 0/18px 12px,linear-gradient(#bdc3a3,#6b7960)}
.r7prep .r7-vessel[data-bath-stage='2'] .r7-liquid{animation:r7prep-mix 1.7s ease-in-out infinite alternate}
.r7prep .r7-vessel[data-bath-stage='3'] .r7-liquid,.r7prep .r7-vessel[data-bath-stage='4'] .r7-liquid,.r7prep .r7-vessel[data-bath-stage='5'] .r7-liquid{background:linear-gradient(175deg,#c5c8a7b0,#a4a88bbb 40%,#67755b)}
@keyframes r7prep-mix{0%{transform:skewY(3deg)}100%{transform:skewY(-3deg)}}
.r7prep .r7-pigment-pick{display:grid;grid-template-columns:minmax(0,1fr) 39px;gap:4px}.r7prep input[type=color]{height:42px;width:39px;padding:3px;border:1px solid #677566;background:#18211b;border-radius:6px}
.r7prep .r7-colorpan{display:flex;align-items:center;justify-content:space-around;gap:12px;min-height:137px;border-radius:11px;background:radial-gradient(ellipse at center,#7a7464,#4f4a40 65%,#242a24);box-shadow:inset 0 0 18px #0b130b}
.r7prep .r7-paint-disc{height:clamp(42px,8vw,62px);width:clamp(42px,8vw,62px);border-radius:50%;box-shadow:inset -8px -7px 9px #16191388,0 2px 10px #171913a0;position:relative;border:1px solid #dac6a754}
.r7prep .r7-paint-disc:after{content:'';position:absolute;left:21%;top:15%;width:45%;height:22%;border-radius:50%;transform:rotate(-32deg);background:#fff2d92e;filter:blur(3px)}
.r7prep .r7-paint-disc.r7-mixed{width:clamp(60px,12vw,88px);height:clamp(60px,12vw,88px);border:3px solid #c2af85aa}
.r7prep .r7-paper-list{display:grid;gap:6px}
.r7prep .r7-paper-choice{display:flex;align-items:center;gap:8px;min-height:45px;text-align:left;padding:6px 8px}.r7prep .r7-paper-choice[aria-pressed=true]{border-color:#e0c590;background:#405345}.r7prep .r7-paper-choice small{display:block;color:#d0ccbb;font-size:10px}
.r7prep .r7-paper-swatch{display:block;flex:0 0 34px;height:30px;border:1px solid #baaa86;box-shadow:2px 3px 4px #0005;background:var(--paper-color);background-image:repeating-linear-gradient(25deg,transparent 0 3px,#8c765909 3px 4px);transform:rotate(-2deg)}
.r7prep .r7-check{display:flex;align-items:center;gap:7px;color:#d9d5c5;font-size:12px}.r7prep input[type=checkbox]{accent-color:#cdb482;width:17px;height:17px;flex:none}
.r7prep .r7-paper-view{background:radial-gradient(ellipse at center,#7e8071,#3d4c40);border:8px ridge #96836b;border-radius:8px;min-height:180px;display:grid;place-items:center;position:relative;isolation:isolate;overflow:hidden;padding:12px}
.r7prep .r7-paper-view canvas{max-width:100%;max-height:300px;width:auto;height:auto;object-fit:contain;display:block;transform-origin:left bottom;visibility:hidden;transition:opacity .5s,transform .5s;opacity:0;box-shadow:0 5px 10px #14191480}
.r7prep .r7-paper-view .r7-sheet{position:absolute;inset:11%;background:var(--paper-color,#f7ecd2);box-shadow:0 8px 18px #080c0880;transform:rotate(-7deg);opacity:0;transition:opacity .4s,transform .6s;pointer-events:none;border:1px solid #cabd9b}
.r7prep .r7-paper-view[data-paper-stage='1'] .r7-sheet{opacity:.78;transform:translate(23%,-18%) rotate(-18deg)}
.r7prep .r7-paper-view[data-paper-stage='2'] .r7-sheet{opacity:1;transform:rotate(-3deg)}
.r7prep .r7-paper-view[data-paper-stage='3'] .r7-sheet{opacity:.96;transform:rotate(0)}
.r7prep .r7-paper-view[data-paper-stage='4'] canvas,.r7prep .r7-paper-view[data-paper-stage='5'] canvas{visibility:visible;opacity:1;transform:rotate(-1deg)}
.r7prep .r7-paper-view[data-paper-stage='4'] canvas{animation:r7prep-peel .65s ease-out}
.r7prep .r7-paper-view[data-paper-stage='5'] canvas{transform:rotate(0);box-shadow:0 3px 6px #14191460}
@keyframes r7prep-peel{from{clip-path:inset(0 100% 0 0);transform:rotate(-8deg)}to{clip-path:inset(0 0 0 0);transform:rotate(-1deg)}}
.r7prep .r7-footer{border-top:1px solid #526054;margin-top:13px;padding:10px 0;position:sticky;bottom:0;z-index:2;background:#252d25;box-shadow:0 -10px 14px #20282055}
.r7prep .r7-footer strong{color:#a3d7b0}.r7prep .r7-status{color:#c5d8ba;min-width:0;max-width:100%;font-size:12px;overflow-wrap:anywhere}.r7prep .r7-status[data-error=true]{color:#ffb6a4}.r7prep .r7-summary{font-size:12px;color:#d9caa7}
.r7prep .r7-source{font-size:11px;margin:11px 0 0;color:#b2b8a6}.r7prep .r7-source a{color:#dfc48b;text-decoration:underline}
@media(max-width:640px){.r7prep .r7-panel{grid-template-columns:minmax(0,1fr);padding:11px}.r7prep .r7-tabs button{padding:8px 5px;font-size:12px;min-height:47px}.r7prep .r7-tabs button span{font-size:9px}.r7prep .r7-footer .r7-primary{width:100%}.r7prep .r7-vessel{height:112px}.r7prep .r7-colorpan{min-height:100px}.r7prep .r7-source{overflow-wrap:anywhere}}
@media(prefers-reduced-motion:reduce){.r7prep *{animation:none!important;transition:none!important}}
`;

export function mountPrepR7(host,container){
  if(!host||typeof host.snapshot!=='function'||typeof host.applySettings!=='function'||typeof host.previewPaper!=='function'||!container?.querySelector)throw Error('Hazırlık atölyesi bağlanamadı.');
  const d=container.ownerDocument,el=d.createElement('section');el.className='r7prep';
  const style=d.createElement('style');style.textContent=PREP_R7_CSS;el.append(style);
  const body=d.createElement('div');body.innerHTML=`
    <header class="r7-head"><div><span class="r7-eyebrow">Ebru atlası · malzeme atölyesi</span><h2>Malzeme hazırlama</h2><p class="r7-muted">Dijital hazırlık → çizim → kâğıda aktarım</p></div><button type="button" data-r7="close">Kapat</button></header>
    <nav class="r7-tabs" role="tablist" aria-label="Hazırlık bölümleri">
      <button type="button" role="tab" aria-selected="true" data-r7-tab="0">01 · Tekne<span>Hazırlanıyor</span></button>
      <button type="button" role="tab" aria-selected="false" data-r7-tab="1">02 · Pigment<span>Hazırlanıyor</span></button>
      <button type="button" role="tab" aria-selected="false" data-r7-tab="2">03 · Kâğıt<span>Seçildi</span></button>
    </nav>
    <section class="r7-panel" role="tabpanel" data-r7-panel="0"><div class="r7-stack">
      <h3>Kitreli su</h3><p class="r7-note">Son su hacmini ve kitre miktarını belirle. Referans olarak MEB'in eğitim örneğindeki 8 L / 60–80 g aralığı kullanılır.</p>
      <div class="r7-grid"><label class="r7-field">Son hacim · litre<input data-r7="volume" type="number" min=".5" max="12" step=".5" inputmode="decimal"></label><label class="r7-field">Kitre · gram<input data-r7="grams" type="number" min=".1" max="180" step=".1" inputmode="decimal"></label></div>
      <div class="r7-row" aria-label="Referans ölçüler"><button data-r7-bath-preset="60" type="button">8 L / 60 g</button><button data-r7-bath-preset="70" type="button">8 L / 70 g</button><button data-r7-bath-preset="80" type="button">8 L / 80 g</button></div>
      <div class="r7-metric"><span class="r7-muted">Dijital kıvam</span><br><strong data-r7="consistency"></strong><span data-r7="ratio" class="r7-muted"></span><div class="r7-meter" aria-hidden="true"><span data-r7="bathMeter"></span></div></div>
      <p data-r7="bathWarning" class="r7-note"></p><p class="r7-muted">3,5–14 g/L dijital ayar aralığıdır; gerçek viskozite ölçümü değildir. Islatma, bekleme ve süzme burada eğitim için hızlandırılır.</p>
    </div><div class="r7-stage">
      <div class="r7-vessel" data-r7="vessel" data-bath-stage="0" aria-hidden="true"><div class="r7-bowl"><div class="r7-liquid" data-r7="liquid"></div></div></div>
      <ol data-r7="bathSteps" class="r7-stage-steps"></ol><p data-r7="bathText" class="r7-muted"></p>
      <button data-r7="bathNext" type="button" class="r7-primary">Suyu ölç</button>
    </div></section>
    <section class="r7-panel" role="tabpanel" data-r7-panel="1" hidden><div class="r7-stack">
      <h3>Pigment karışımı</h3><p class="r7-note">Örnek tonları seç veya kendi RGB renklerini belirle. Renk hesabı görsel bir karışım yaklaşımıdır.</p>
      <div class="r7-grid"><div class="r7-field">Ana renk<div class="r7-pigment-pick"><select data-r7="pickA" aria-label="Ana pigment"></select><input data-r7="colorA" type="color" aria-label="Ana renk RGB"></div></div><div class="r7-field">İkinci renk<div class="r7-pigment-pick"><select data-r7="pickB" aria-label="İkinci pigment"></select><input data-r7="colorB" type="color" aria-label="İkinci renk RGB"></div></div></div>
      <label class="r7-field r7-slider">İkinci renk oranı <span data-r7="mixValue"></span><input data-r7="mix" type="range" min="0" max="100" step="1"></label>
      <div class="r7-row"><button type="button" data-r7-profile="thin">İnce</button><button type="button" data-r7-profile="balanced">Dengeli</button><button type="button" data-r7-profile="rich">Yoğun</button></div>
      <label class="r7-field r7-slider">Öd · göreli yayılma <span data-r7="odValue"></span><input data-r7="od" type="range" min="0" max="100" step="1"></label>
      <label class="r7-field r7-slider">Pigment yoğunluğu <span data-r7="densityValue"></span><input data-r7="density" type="range" min="0" max="100" step="1"></label>
      <label class="r7-check"><input data-r7="observed" type="checkbox">Gözleme dayalı R6 yayılma modu</label>
      <p class="r7-note" data-r7="metrics">Daha fazla öd yayılmayı artırır; yüksek kıvam ve yoğunluk modelde yayılmayı sınırlar.</p>
    </div><div class="r7-stage">
      <div class="r7-colorpan" aria-hidden="true"><span class="r7-paint-disc" data-r7="discA"></span><span class="r7-paint-disc" data-r7="discB"></span><span class="r7-paint-disc r7-mixed" data-r7="discMix"></span></div>
      <div class="r7-metric"><span class="r7-muted">Karışımın RGB değeri</span><br><strong data-r7="mixColor"></strong></div>
      <ol data-r7="paintSteps" class="r7-stage-steps"></ol><p data-r7="paintText" class="r7-muted"></p>
      <button data-r7="paintNext" type="button" class="r7-primary">Pigmenti ez</button>
    </div></section>
    <section class="r7-panel" role="tabpanel" data-r7-panel="2" hidden><div class="r7-stack">
      <h3>Kâğıt ve aktarım</h3><p class="r7-note">Bir kâğıt seç. Bu ayar sonraki gerçek Blood baskı çıktısında kullanılır.</p>
      <div class="r7-paper-list" data-r7="paperList"></div>
      <label class="r7-check"><input data-r7="absorb" type="checkbox">Göreli lif emilimi yaklaşımı</label>
      <label class="r7-check"><input data-r7="mirror" type="checkbox">Baskıyı aynala</label>
      <p class="r7-muted">Emilim ve dokular örnek modele aittir; kâğıtların fiziksel emilim verileri ölçülmemiştir.</p>
    </div><div class="r7-stage">
      <h3>Ser · beklet · kaldır · kurut</h3>
      <div class="r7-paper-view" data-r7="paperView" data-paper-stage="0"><canvas data-r7="paperCanvas" aria-label="Gerçek pigment baskısı"></canvas><div class="r7-sheet" aria-hidden="true"></div></div>
      <p class="r7-muted" data-r7="paperStatus">Mevcut ebrudan gerçek baskı önizlemesi hazırla.</p>
      <button data-r7="paperNext" type="button" class="r7-primary">Baskıyı hazırla</button>
      <button data-r7="paperReset" type="button" hidden>Aktarımı yeniden başlat</button>
      <p class="r7-note">Sunum aşamaları eğitseldir; gerçek kuruma veya kâğıdın sudan soyulma fiziği değildir. Açılan desen gerçek baskı pikselleridir.</p>
    </div></section>
    <footer class="r7-footer"><div><strong data-r7="readyLabel">Hazırlık bekliyor</strong><p data-r7="summary" class="r7-summary"></p><p class="r7-status" data-r7="status" role="status" aria-live="polite"></p></div><div class="r7-row"><button type="button" data-r7="reset">Mevcut ayarları al</button><button type="button" data-r7="apply" class="r7-primary" disabled>Çizime uygula</button></div></footer>
    <p class="r7-source">Eğitim referansı: <a href="https://ogmmateryal.eba.gov.tr/kitap/guzel-sanatlar-lisesi/gorsel-sanatlar/ebru-12/files/basic-html/page25.html" target="_blank" rel="noopener noreferrer">MEB Ebru 12, s.25</a> · <a href="https://antalya.ktb.gov.tr/TR-67394/ebru.html" target="_blank" rel="noopener noreferrer">Kültür ve Turizm Bakanlığı</a>. Buradaki ayarlar gerçek malzeme reçetesi yerine simülasyon parametreleridir.</p>`;
  el.append(body);container.replaceChildren(el);
  const $=name=>el.querySelector('[data-r7="'+name+'"]');
  const uid='r7prep-'+(++PREP_R7_MOUNT_ID);
  for(let i=0;i<3;i++){const b=el.querySelector('[data-r7-tab="'+i+'"]'),panel=el.querySelector('[data-r7-panel="'+i+'"]');b.id=uid+'-tab-'+i;panel.id=uid+'-panel-'+i;b.setAttribute('aria-controls',panel.id);panel.setAttribute('aria-labelledby',b.id);b.tabIndex=i===0?0:-1}
  let draft=prepR7Initial(host.snapshot()),bathStage=0,paintStage=0,paperStage=0,paperRecipe=null,tab=0,serial=0,disposed=false,busy=false,applying=false,appliedSignature='';
  function status(text,error=false){$('status').textContent=text;$('status').dataset.error=String(error)}
  function selectTab(n){
    if(disposed||applying)return;
    tab=n;el.querySelectorAll('[data-r7-tab]').forEach(b=>{const selected=+b.dataset.r7Tab===tab;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1});
    el.querySelectorAll('[data-r7-panel]').forEach(p=>p.hidden=+p.dataset.r7Panel!==tab);
    render();
  }
  function renderSteps(target,steps,stage){
    const list=$(target);list.replaceChildren();
    steps.forEach(([heading],i)=>{
      const li=d.createElement('li'),b=d.createElement('b'),span=d.createElement('span');li.dataset.done=String(i<stage);b.textContent=i<stage?'✓':String(i+1);span.textContent=heading;li.append(b,span);list.append(li);
    });
  }
  function currentPatch(){try{return prepR7Settings(draft)}catch{return null}}
  function cancelPaper(){
    serial++;busy=false;paperStage=0;paperRecipe=null;
    const canvas=$('paperCanvas');canvas.width=1;canvas.height=1;
  }
  function render(){
    if(disposed)return;
    const bath=prepR7Bath(draft.volume,draft.grams),patch=currentPatch(),ready=bathStage===PREP_R7_BATH_STAGES.length&&paintStage===PREP_R7_PAINT_STAGES.length&&!!patch;
    const mixed=prepR7Mix(draft.a,draft.b,draft.mix);
    $('consistency').textContent=bath.valid?bath.kitre+' / 100':'—';
    $('ratio').textContent=bath.ratio===null?'':' · '+bath.ratio.toFixed(2).replace('.',',')+' g/L';
    $('bathMeter').style.width=(bath.valid?bath.kitre:0)+'%';
    $('bathWarning').textContent=bath.valid?'Kıvam aralığı uygun. Bu oran yalnızca modele dönüştürülür.':'Son hacim ve kitreyi 3,5–14 g/L dijital aralığına getir.';
    $('vessel').dataset.bathStage=String(Math.min(bathStage,5));
    $('liquid').style.height=prepR7Clamp(18+(Number.isFinite(draft.volume)?draft.volume:0)/12*70,18,88)+'%';
    renderSteps('bathSteps',PREP_R7_BATH_STAGES,bathStage);
    $('bathText').textContent=bathStage<PREP_R7_BATH_STAGES.length?PREP_R7_BATH_STAGES[bathStage][1]:'Tekne hazır; kıvam ayarını değiştirmediğin sürece tamamlandı.';
    $('bathNext').textContent=bathStage===PREP_R7_BATH_STAGES.length?'Tekne hazır ✓':PREP_R7_BATH_STAGES[bathStage][0];
    $('bathNext').disabled=applying||!bath.valid||bathStage===PREP_R7_BATH_STAGES.length;
    $('mixValue').textContent=draft.mix+'%';$('odValue').textContent=draft.od+' / 100';$('densityValue').textContent=draft.density+' / 100';
    $('discA').style.backgroundColor=draft.a;$('discB').style.backgroundColor=draft.b;$('discMix').style.backgroundColor=mixed;$('mixColor').textContent=mixed.toUpperCase();
    renderSteps('paintSteps',PREP_R7_PAINT_STAGES,paintStage);
    $('paintText').textContent=paintStage<PREP_R7_PAINT_STAGES.length?PREP_R7_PAINT_STAGES[paintStage][1]:'Pigment hazır; renk ve malzeme değerleri uygulanabilir.';
    $('paintNext').textContent=paintStage===PREP_R7_PAINT_STAGES.length?'Pigment hazır ✓':PREP_R7_PAINT_STAGES[paintStage][0];
    $('paintNext').disabled=applying||paintStage===PREP_R7_PAINT_STAGES.length;
    if(patch&&typeof host.predictDrop==='function'){
      try{const m=host.predictDrop(patch);if(Number.isFinite(m?.radiusFactor)&&Number.isFinite(m?.seconds))$('metrics').textContent='Blood modeli: göreli damla yarıçapı ×'+m.radiusFactor.toFixed(2)+' · örnek yayılma '+m.seconds.toFixed(2)+' sn. Fiziksel ölçüm değildir.'}catch{}
    }
    el.querySelectorAll('[data-r7-profile]').forEach(b=>{const p=PREP_R7_PROFILES[b.dataset.r7Profile];b.setAttribute('aria-pressed',String(draft.od===p[0]&&draft.density===p[1]));b.disabled=applying});
    el.querySelectorAll('[data-r7-paper]').forEach(b=>{b.setAttribute('aria-pressed',String(+b.dataset.r7Paper===draft.paper));b.disabled=applying});
    $('paperView').style.setProperty('--paper-color',PREP_R7_PAPERS[draft.paper][2]);
    $('paperView').dataset.paperStage=String(paperStage);
    $('paperNext').textContent=busy?'Blood baskısı hesaplanıyor…':['Baskıyı hazırla','Kâğıdı ser','Yüzeyde beklet','Köşeden kaldır','Kurumaya al','Aktarım tamamlandı ✓'][paperStage];
    $('paperNext').disabled=busy||applying||paperStage===5;
    $('paperReset').hidden=paperStage===0&&!busy;$('paperReset').disabled=applying;
    if(!busy)$('paperStatus').textContent=['Mevcut ebrudan gerçek baskı önizlemesi hazırla.','Önizleme hesaplandı. Kâğıdı köşeden yerleştir.','Kâğıt yüzeye bırakıldı; temas adımını tamamla.','Temas süresi burada eğitim için hızlandırılmıştır.','Kâğıt kaldırıldı; gerçek Blood baskısı açığa çıktı.','Baskı hazır. Kuruma sadece sunum adımıdır.'][paperStage];
    const sig=patch?JSON.stringify(patch):'';
    $('apply').disabled=!ready||applying||busy||appliedSignature===sig;
    $('readyLabel').textContent=ready?(sig===appliedSignature?'Atölyeye uygulandı ✓':'Malzemeler hazır ✓'):'Tekne ve pigment hazırlığı bekliyor';
    $('summary').textContent=(bath.valid?'Kıvam '+bath.kitre:'Kıvam —')+' · Öd '+draft.od+' · Yoğunluk '+draft.density+' · '+mixed.toUpperCase()+' · '+PREP_R7_PAPERS[draft.paper][0];
    [bathStage===PREP_R7_BATH_STAGES.length,paintStage===PREP_R7_PAINT_STAGES.length,true].forEach((v,i)=>{
      const b=el.querySelector('[data-r7-tab="'+i+'"]');b.dataset.ready=String(v);b.querySelector('span').textContent=v?'Hazır ✓':'Hazırlanıyor';
    });
    el.querySelectorAll('input,select,[data-r7-bath-preset]').forEach(x=>x.disabled=applying);
    $('reset').disabled=applying;$('close').disabled=applying;
  }
  function sync(){
    for(const [key,value] of Object.entries({volume:draft.volume,grams:draft.grams,colorA:draft.a,colorB:draft.b,mix:draft.mix,od:draft.od,density:draft.density}))$(key).value=Number.isFinite(value)||typeof value==='string'?value:'';
    $('pickA').value=PREP_R7_PIGMENTS.some(x=>x[1]===draft.a)?draft.a:'custom';$('pickB').value=PREP_R7_PIGMENTS.some(x=>x[1]===draft.b)?draft.b:'custom';
    for(const [key,value] of [['observed',draft.observed],['mirror',draft.mirror],['absorb',draft.absorb]])$(key).checked=value;
    render();
  }
  function changed(area){
    appliedSignature='';if(area==='bath')bathStage=0;if(area==='paint')paintStage=0;if(area==='paper')cancelPaper();
    status('Taslak değişti. Mevcut eser korunuyor.');render();
  }
  for(const id of ['pickA','pickB']){
    const select=$(id),custom=d.createElement('option');custom.value='custom';custom.textContent='Özel RGB';select.append(custom);
    for(const [name,hex] of PREP_R7_PIGMENTS){const o=d.createElement('option');o.value=hex;o.textContent=name;select.append(o)}
    select.addEventListener('change',()=>{if(select.value==='custom')return;const key=id==='pickA'?'a':'b';draft[key]=select.value;$(id==='pickA'?'colorA':'colorB').value=select.value;changed('paint')});
  }
  for(let i=0;i<PREP_R7_PAPERS.length;i++){
    const b=d.createElement('button'),sw=d.createElement('span'),text=d.createElement('span'),small=d.createElement('small');
    b.type='button';b.className='r7-paper-choice';b.dataset.r7Paper=String(i);sw.className='r7-paper-swatch';sw.style.setProperty('--paper-color',PREP_R7_PAPERS[i][2]);text.textContent=PREP_R7_PAPERS[i][0];small.textContent=PREP_R7_PAPERS[i][1];text.append(small);b.append(sw,text);$('paperList').append(b);
    b.addEventListener('click',()=>{if(draft.paper!==i){draft.paper=i;changed('paper')}});
  }
  el.querySelectorAll('[data-r7-tab]').forEach(b=>{b.addEventListener('click',()=>selectTab(+b.dataset.r7Tab));b.addEventListener('keydown',e=>{const i=+b.dataset.r7Tab,n=e.key==='ArrowRight'?(i+1)%3:e.key==='ArrowLeft'?(i+2)%3:e.key==='Home'?0:e.key==='End'?2:-1;if(n<0||applying)return;e.preventDefault();selectTab(n);el.querySelector('[data-r7-tab="'+n+'"]').focus()})});
  for(const id of ['volume','grams'])$(id).addEventListener('input',()=>{draft[id]=$(id).valueAsNumber;changed('bath')});
  el.querySelectorAll('[data-r7-bath-preset]').forEach(b=>b.addEventListener('click',()=>{draft.volume=8;draft.grams=+b.dataset.r7BathPreset;changed('bath');sync()}));
  for(const [id,key] of [['colorA','a'],['colorB','b']])$(id).addEventListener('input',()=>{draft[key]=$(id).value;$(id==='colorA'?'pickA':'pickB').value=PREP_R7_PIGMENTS.some(x=>x[1]===draft[key])?draft[key]:'custom';changed('paint')});
  for(const id of ['mix','od','density'])$(id).addEventListener('input',()=>{draft[id]=+$(id).value;changed('paint')});
  el.querySelectorAll('[data-r7-profile]').forEach(b=>b.addEventListener('click',()=>{[draft.od,draft.density]=PREP_R7_PROFILES[b.dataset.r7Profile];changed('paint');sync()}));
  for(const id of ['observed','absorb','mirror'])$(id).addEventListener('change',()=>{draft[id]=$(id).checked;changed(id==='observed'?'paint':'paper')});
  $('bathNext').addEventListener('click',()=>{if(applying||!prepR7Bath(draft.volume,draft.grams).valid)return;bathStage=Math.min(PREP_R7_BATH_STAGES.length,bathStage+1);render()});
  $('paintNext').addEventListener('click',()=>{if(applying)return;paintStage=Math.min(PREP_R7_PAINT_STAGES.length,paintStage+1);render()});
  $('paperReset').addEventListener('click',()=>{cancelPaper();render()});
  $('paperNext').addEventListener('click',async()=>{
    if(disposed||busy||applying)return;
    if(paperStage){
      if(paperStage===5)return;
      paperStage=Math.min(5,paperStage+1);render();
      // Only actual successfully copied print data and all five completed
      // presentation steps can count as the optional manual print exercise.
      // The host must independently verify exact current recipe and stage.
      if(paperStage===5&&paperRecipe&&typeof host.completePaper==='function'){
        const mine=serial;
        try{const ok=await host.completePaper(prepR7Clone(paperRecipe));if(ok===true&&!disposed&&mine===serial)status('Aktarım alıştırması tamamlandı.')}
        catch(e){if(!disposed&&mine===serial&&e?.name!=='AbortError')status('Baskı hazır; alıştırma kaydı doğrulanamadı.',true)}
      }
      return
    }
    let recipe,mode;
    try{recipe=prepR7Clone(host.snapshot());if(!recipe?.actions?.length){status('Önce bir ebru oluştur; malzeme ayarlarını yine de uygulayabilirsin.',true);return}mode=[draft.paper,draft.absorb,draft.mirror]}catch(e){status(e?.message||'Eser alınamadı.',true);return}
    const mine=++serial;busy=true;render();$('paperStatus').textContent='Mevcut eserden gerçek baskı pikselleri hesaplanıyor…';status('Baskı hazırlığı başladı.');
    try{
      const result=await host.previewPaper(recipe,...mode);
      if(disposed||mine!==serial)return;
      if(!result||!Number.isInteger(result.width)||!Number.isInteger(result.height)||result.width<1||result.height<1||result.width>2048||result.height>2048)throw Error('Baskı verisi geçersiz.');
      const canvas=$('paperCanvas');canvas.width=result.width;canvas.height=result.height;const ctx=canvas.getContext('2d');
      if(result.pixels||result.data){const data=result.pixels||result.data;if(data.length!==result.width*result.height*4)throw Error('Baskı boyutu uyumsuz.');ctx.putImageData(new ImageData(new Uint8ClampedArray(data),result.width,result.height),0,0)}
      else ctx.drawImage(result,0,0);
      paperRecipe=recipe;paperStage=1;status('Gerçek baskı hazır. Aktarım adımlarını izleyebilirsin.');
    }catch(e){if(!disposed&&mine===serial)status(e?.message||'Baskı hazırlanamadı.',true)}
    finally{if(!disposed&&mine===serial){busy=false;render()}}
  });
  $('apply').addEventListener('click',async()=>{
    if(disposed||busy||applying||bathStage!==PREP_R7_BATH_STAGES.length||paintStage!==PREP_R7_PAINT_STAGES.length)return;
    const patch=currentPatch();if(!patch)return;
    const sig=JSON.stringify(patch);if(sig===appliedSignature)return;
    applying=true;render();status('Atölye ayarları doğrulanıyor…');
    try{const ok=await host.applySettings({...patch});if(ok===false)throw Error('Atölye ayarları uygulanamadı.');if(!disposed){appliedSignature=sig;status('Yeni damlalar ve seçilen kâğıt bu ayarları kullanacak. Eski desen değişmedi.')}}
    catch(e){if(!disposed)status(e?.message||'Ayarlar uygulanamadı.',true)}
    finally{if(!disposed){applying=false;render()}}
  });
  function refresh(){if(disposed||applying)return false;draft=prepR7Initial(host.snapshot());bathStage=paintStage=0;appliedSignature='';cancelPaper();sync();status('Mevcut atölye ayarları taslağa alındı.');return true}
  $('reset').addEventListener('click',()=>{try{refresh()}catch(e){status(e?.message||'Ayarlar alınamadı.',true)}});
  function cancel(){if(disposed)return;cancelPaper();render()}
  $('close').addEventListener('click',()=>{cancel();host.close?.()});
  sync();
  return {cancel,refresh,canClose:()=>!applying,destroy(){if(disposed)return;disposed=true;serial++;busy=false;el.remove()}};
}
