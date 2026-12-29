// Independent, read-only / isolated-run physics comparison lab.
// All values are simulation controls, not material chemistry or video measurements.
const controls={
 kitre:{label:'Kıvam',min:0,max:1,step:.01},od:{label:'Yayılma / öd',min:0,max:1,step:.01},mix:{label:'Karışım',min:0,max:1,step:.01},
 fluidity:{label:'Akışkanlık / atalet',min:0,max:1,step:.01},eddy:{label:'Girdap',min:0,max:1,step:.01},tension:{label:'Yüzey gerilimi',min:0,max:1,step:.01},wave:{label:'Dalga',min:0,max:1,step:.01},soap:{label:'Dağıtıcı etkisi',min:0,max:1,step:.01},
 dropRadius:{label:'Mantıksal damla yarıçapı',min:5,max:180,step:1,unit:'px'},steps:{label:'Fizik adımı',min:1,max:300,step:1,unit:'adım'},force:{label:'Yönlü kuvvet',min:0,max:180,step:1,unit:'model'},sectors:{label:'Ritim sektörü',min:2,max:8,step:2,unit:'adet'}
};
export const LAB_CONTROLS=Object.freeze(controls);
const base={kitre:.55,od:.5,mix:.3,fluidity:.5,eddy:.5,tension:.5,wave:.5,soap:.65,dropRadius:48,steps:120,force:60,sectors:6};
const make=(id,title,procedure,watch,params,refs)=>Object.freeze({id,title,procedure,watch,params:Object.freeze({...base,...params}),refs});
export const LAB_SCENARIOS=Object.freeze([
 make('soap-dispersion','Dağıtıcı ve boya sınırı','Aynı büyüklükte farklı iki pigment alanı ve ortada tek renksiz dağıtıcı dokunuş. Önce/sonra yayılma alanı, pigment-film kütle vekili, yer değiştiren renk ve basınç ölçümleri.','Mayu örneğinde deterjanlı müdahaleye verilen yerel yanıtı görsel olarak gözle. Video konsantrasyonu, viskozite ve piksel ölçüsü kalibre edilmemiştir.',{kitre:.06,mix:.12,soap:.72,dropRadius:50,steps:100,force:35},['mayu']),
 make('tiger-eye','Kaplan gözü / halka yapısı','Tek merkezli iki katman ve tiger-eye halka etkisi; seçili tohumu ve yarıçapı A/B arasında aynı tut. Gözlenen halka, yayılma ve kütle vekili sayıları.', 'Halka konturu ve iç/dış doku ilişkisine bak. Tarihsel malzeme reçetesi veya kaynakla bire bir görünüm eşleşmesi iddiası yoktur.',{kitre:.62,mix:.21,soap:.35,dropRadius:64,steps:90,force:22},['tigerEye','garip']),
 make('radial-growth','Tek damla yayılımı','Aynı rengi ve merkez noktasını kullanarak başlangıç/final yarıçap, alan ve çevre renk farkı ölç. Kıvam, gerilim, yayılma ve damla çapını değiştir.', 'Dairesel büyüme sırasında pigmentin yüzeyi nasıl yerinden ittiğini gözle; referans videosundan metre, zaman veya gram dönüşümü çıkarılmaz.',{kitre:.48,od:.66,mix:.20,dropRadius:46,steps:100,force:20},['garip','mayu']),
 make('pressure-flow','Yönlü çekiş ve basınç','Aynı başlangıç rengiyle kontrollü yönlü kuvvet uygula; projeksiyon öncesi/sonrası artık, akış RMS ve değişen piksel sayısı karşılaştırılır.', 'Garip Ay hareketlerinde çekişin yönü, kıvrım ve yüzeyin sönüşü niteliksel esindir; süre ve ölçek eşleşmesi ölçülmüş değildir.',{kitre:.43,mix:.38,fluidity:.61,eddy:.46,force:95,steps:120},['garip']),
 make('film-retention','Pigment filmi ve renk korunumu','Aynı pigment dağılımını sabit sayıda adım taşı. Film kütle vekili, renk farkı, değişen piksel ve basınç/akış sayılarını kaydet.', 'Kütle vekili gerçek gram veya film kalınlığı değildir. Referans anlatı yalnızca görsel fikir; sayıların tümü gerçek test çıktısından gelir.',{kitre:.55,mix:.15,fluidity:.52,steps:180,force:65},['garip','tigerEye'])
]);
export const LAB_SOURCE_URLS=Object.freeze({mayu:'https://www.youtube.com/watch?v=VfamHhme-Sc',garip:'https://www.youtube.com/watch?v=QpTvVEnfVcA',garipTechnique:'https://www.youtube.com/watch?v=vckH2SLCJjY',tigerEye:'https://www.youtube.com/watch?v=VPPYIYndna0'});
export const LAB_SOURCE_LABELS=Object.freeze({
 mayu:{name:'Mayu · sabun / bulaşık deterjanı örneği',anchors:[{seconds:298,label:'4:58 · bulaşık deterjanı etiketi'},{seconds:313,label:'5:13 · pigment içinde açılmalar'},{seconds:328,label:'5:28 · geniş açık zemin'}],note:'Kullanıcının işaretlediği zamanlar; otomatik video analizi yapılmaz.'},
 garip:{name:'Garip Ay · su üstünde hareket / anlatı estetiği',anchors:[{seconds:22,label:'0:22 · geniş fırça ve koyu zemin'},{seconds:73,label:'1:13 · halka',sourceKey:'garipTechnique'},{seconds:110,label:'1:50 · biz ile hareket',sourceKey:'garipTechnique'}],note:'Kullanıcının görsel esini; gerçek GPU metriklerine dönüştürülmemiştir.'},
 tigerEye:{name:'Tiger Eye / kaplan gözü örneği',anchors:[{seconds:159,label:'2:39 · iris ve halka dokusu'}],note:'Halka ve doku örneği; tam malzeme ve optik kalibrasyon bilinmiyor.'}
});
const lookup=id=>LAB_SCENARIOS.find(s=>s.id===id);
function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
const numeric=(value,fallback)=>typeof value==='number'&&Number.isFinite(value)?value:fallback;
export function buildLabRequest({scenarioId='soap-dispersion',seed=39,manual=false,params={},resolution='hd'}={}){
 const scenario=lookup(scenarioId)||LAB_SCENARIOS[0];const input=Number(seed),safeSeed=Number.isFinite(input)?clamp(Math.round(input),0,0xffffffff):39;
 const p={};for(const [id,c] of Object.entries(controls)){let v=manual?numeric(Number(params[id]),scenario.params[id]):scenario.params[id];v=clamp(v,c.min,c.max);if(c.step>=1)v=Math.round(v/c.step)*c.step;p[id]=v;}
 return {scenarioId:scenario.id,seed:safeSeed,manual:!!manual,params:p,resolution:['balanced','hd','ultra'].includes(resolution)?resolution:'hd'};
}
export function labVideoLink(url,seconds){
 try{const u=new URL(url);if(!['http:','https:'].includes(u.protocol))return null;
 if(seconds!=null&&Number.isFinite(seconds)&&(/(^|\.)youtube\.com$/i.test(u.hostname)||u.hostname==='youtu.be'))u.searchParams.set('t',Math.max(0,Math.floor(seconds))+'s');
 return u.href;}catch{return null;}
}
const labels={
 dropAreaPx:['Damla alanı','px²'],dropAreaBeforePx:['Damla alanı önce','px²'],dropAreaAfterPx:['Damla alanı sonra','px²'],dropRadiusPx:['Damla yarıçapı','px'],radiusBeforePx:['Yarıçap önce','px'],radiusAfterPx:['Yarıçap sonra','px'],
 pressureBefore:['Basınç artık önce','model'],pressureAfter:['Basınç artık sonra','model'],pressureRmsBefore:['Basınç RMS önce','model'],pressureRmsAfter:['Basınç RMS sonra','model'],pressureReductionPct:['Basınç artık azalması','%'],
 soapMassBefore:['Dağıtıcı öncesi film kütle vekili','model'],soapMassAfter:['Dağıtıcı sonrası film kütle vekili','model'],soapMassChangePct:['Dağıtıcı film kütle değişimi','%'],
 filmMassBefore:['Pigment-film önce','model'],filmMassAfter:['Pigment-film sonra','model'],filmMassChangePct:['Pigment-film değişimi','%'],
 changedPixels:['Değişen pigment pikseli','px'],totalPixels:['Toplam pigment pikseli','px'],changedAreaPct:['Değişen alan oranı','%'],flowRms:['Akış RMS','model'],elapsedMs:['Ölçüm süresi','ms'],steps:['Fizik adımı','adım'],ringContrast:['Halka kontrastı','model']
};
const safeText=(s,max=600)=>String(s??'').slice(0,max);
function flattenMetrics(source,prefix='',out={},depth=0){
 if(!source||typeof source!=='object'||depth>3)return out;
 for(const [key,value] of Object.entries(source)){if(Object.keys(out).length>=100)break;
  if(['__proto__','constructor','prototype'].includes(key))continue;const name=prefix?prefix+'.'+key:key;
  if(typeof value==='number'&&Number.isFinite(value))out[name]=value;
  else if(value&&typeof value==='object'&&!Array.isArray(value))flattenMetrics(value,name,out,depth+1);
 }return out;
}
function firstFinite(m,...keys){for(const k of keys)if(typeof m[k]==='number'&&Number.isFinite(m[k]))return m[k];return null;}
const derivation=(metrics,a,b,target,mult=100,reverse=false)=>{if(metrics[target]!==undefined)return;const x=firstFinite(metrics,...a),y=firstFinite(metrics,...b);if(x===null||y===null||Math.abs(x)<1e-12)return;metrics[target]=(reverse?x-y:y-x)/Math.abs(x)*mult;};
export function normalizeLabReport(raw,request=null,{kind='measured'}={}){
 if(!raw||typeof raw!=='object')throw new TypeError('Fizik laboratuvarı gerçek bir metrik nesnesi döndürmeli.');
 const metricSource=raw.metrics&&typeof raw.metrics==='object'?raw.metrics:Object.fromEntries(Object.entries(raw).filter(([k])=>!['source','label','resolution','size','request','previewUrl','notes','timestamp','date','seed','width','height'].includes(k)));
 const metrics=flattenMetrics(metricSource);
 derivation(metrics,['pressureBefore','pressureRmsBefore','pressure.before','pressure.rmsBefore'],['pressureAfter','pressureRmsAfter','pressure.after','pressure.rmsAfter'],'pressureReductionPct',100,true);
 derivation(metrics,['soapMassBefore','soap.massBefore'],['soapMassAfter','soap.massAfter'],'soapMassChangePct');
 derivation(metrics,['filmMassBefore','film.massBefore','massBefore'],['filmMassAfter','film.massAfter','massAfter'],'filmMassChangePct');
 const total=firstFinite(metrics,'totalPixels','dyePixels','pixels.total'),changed=firstFinite(metrics,'changedPixels','pixels.changed');if(total!==null&&total>0&&changed!==null&&metrics.changedAreaPct===undefined)metrics.changedAreaPct=changed/total*100;
 if(!Object.keys(metrics).length)throw Error('Bu kaynak sonlu sayısal metrik içermiyor; karşılaştırma yapılmadı.');
 const notes=Array.isArray(raw.notes)?raw.notes.map(n=>safeText(n)).slice(0,12):raw.notes?[safeText(raw.notes)]:[];
 const resolution=raw.resolution??raw.size??(Number.isFinite(raw.width)&&Number.isFinite(raw.height)?[raw.width,raw.height]:null)??request?.resolution??null;
 const resolutionSource=raw.resolution!=null||raw.size!=null||Number.isFinite(raw.width)&&Number.isFinite(raw.height)?'reported':'requested';
 let cleanResolution=null;
 if(typeof resolution==='string')cleanResolution=safeText(resolution,80);else if(Array.isArray(resolution))cleanResolution=resolution.filter(Number.isFinite).slice(0,2).join(' × ');else if(resolution&&typeof resolution==='object'){const w=resolution.width??resolution.w,h=resolution.height??resolution.h;if(Number.isFinite(w)&&Number.isFinite(h))cleanResolution=w+' × '+h;}
 const previewUrl=safeLabPreview(raw.previewUrl);
 return {previewUrl,resolutionSource,kind:kind==='saved'?'saved':'measured',source:safeText(raw.source??(kind==='saved'?'Kayıtlı salt okunur GPU tanısı':'İzole test callback'),160),request,metrics,notes,resolution:cleanResolution,label:safeText(raw.label??lookup(request?.scenarioId)?.title??'Kayıtlı tanı',150)};
}
export function safeLabPreview(value){return typeof value==='string'&&value.length<=8_000_000&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(value)?value:null;}
export function metricLabel(key){const name=key.match(/[^.]+$/)?.[0]||key;return labels[key]||labels[name]||[key,''];}
export function compareLabReports(a,b){
 if(!a||!b)return {comparable:false,notes:['A ve B için ayrı test veya kayıt seç.'],rows:[]};
 const notes=[];if(a.kind!==b.kind)notes.push('Ölçülmüş yeni koşu ve kayıtlı tanı aynı yöntem olmayabilir.');
 const qa=a.request,qb=b.request;if(!qa||!qb)notes.push('Kayıtlı tanının tam deney koşulları eksik; sayısal fark betimleyicidir.');
 else{if(qa.scenarioId!==qb.scenarioId)notes.push('Senaryolar farklı; değerler bire bir fizik eşleşmesi değildir.');if(qa.seed!==qb.seed)notes.push('Tohum farklı; deterministik A/B kontrolü değil.');}
 if(a.resolutionSource==='requested'||b.resolutionSource==='requested')notes.push('En az bir çözünürlük yalnız istenen değer; ölçülen gerçek boyut bildirilmemiş.');
 if(a.resolution&&b.resolution&&a.resolution!==b.resolution)notes.push('Çözünürlük farklı; ham alan/piksel ölçüleri doğrudan fiziksel büyüklük olarak kıyaslanamaz.');
 const rows=Array.from(new Set([...Object.keys(a.metrics),...Object.keys(b.metrics)])).sort().map(key=>{const av=a.metrics[key],bv=b.metrics[key],both=Number.isFinite(av)&&Number.isFinite(bv),delta=both?bv-av:null,pct=both&&Math.abs(av)>1e-12?delta/Math.abs(av)*100:null;return {key,label:metricLabel(key)[0],unit:metricLabel(key)[1],a:Number.isFinite(av)?av:null,b:Number.isFinite(bv)?bv:null,delta,percent:pct};});
 return {comparable:!notes.length,notes,rows};
}
function E(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!=null)el.textContent=txt;return el;}
function button(txt,cls='button subtle'){const x=E('button',cls,txt);x.type='button';return x;}
function F(n){if(!Number.isFinite(n))return '—';if(n!==0&&(Math.abs(n)<1e-6||Math.abs(n)>=1e10))return n.toExponential(5);return new Intl.NumberFormat('tr-TR',{maximumFractionDigits:7}).format(n);}
export function mountPhysicsLab({runScenario,getDiagnostics,sources={},availableScenarios,onStatus}={}){
 const allowed=new Set(availableScenarios??LAB_SCENARIOS.map(s=>s.id));let reports={A:null,B:null},busy=false,disposed=false;
 const d=E('dialog','physics-lab-dialog');d.id='physicsLabDialog';d.setAttribute('aria-labelledby','physicsLabTitle');
 const head=E('header','dialog-head'),titleWrap=E('div'),eyebrow=E('p','eyebrow','İZOLE FİZİK LABORATUVARI'),title=E('h2',null,'Tekne fiziği · A/B deney');title.id='physicsLabTitle';titleWrap.append(eyebrow,title);const close=button('×','iconbutton');close.setAttribute('aria-label','Laboratuvarı kapat');head.append(titleWrap,close);
 const explain=E('p','physics-lab-note','Bu laboratuvar canlı eseri değiştirmez. Yeni test yalnız izole ölçüm callback’iyle çalışır; kayıtlı tanı salt okunurdur. Video esini nitel, GPU sayıları ölçülmüş modele aittir; bire bir gerçek malzeme kalibrasyonu veya Unreal eşleşmesi değildir.');
 const controlsWrap=E('div','physics-lab-settings'),choose=E('select'),seed=E('input'),res=E('select'),manual=E('input');choose.id='physicsLabScenario';seed.id='physicsLabSeed';res.id='physicsLabResolution';manual.id='physicsLabManual';seed.type='number';seed.min='0';seed.max='4294967295';seed.step='1';seed.value='39';manual.type='checkbox';
 const pack=(text,input)=>{const l=E('label','physics-lab-field',text);l.append(input);return l;};
 for(const s of LAB_SCENARIOS){const o=E('option',null,s.title+(allowed.has(s.id)?'':' · destek yok'));o.value=s.id;o.disabled=!allowed.has(s.id);choose.append(o);}choose.value=LAB_SCENARIOS.find(s=>allowed.has(s.id))?.id??LAB_SCENARIOS[0].id;
 for(const [id,label] of [['balanced','Dengeli'],['hd','HD'],['ultra','Ultra']]){const o=E('option',null,label);o.value=id;res.append(o);}res.value='hd';
 controlsWrap.append(pack('Deney',choose),pack('Tohum',seed),pack('İstenen çözünürlük',res),pack('Özel / manuel ayarlar',manual));
 const procedure=E('section','physics-lab-procedure'),procTitle=E('h3'),procText=E('p'),watch=E('p','physics-lab-watch');procedure.append(procTitle,procText,watch);
 const fields=E('div','physics-lab-fields'),inputs={};
 for(const [id,v] of Object.entries(controls)){const l=E('label','physics-lab-field',v.label),output=E('output'),input=E('input');input.type='range';input.min=v.min;input.max=v.max;input.step=v.step;input.id='physicsLab-'+id;input.addEventListener('input',()=>output.textContent=String(input.value)+(v.unit?' '+v.unit:''));l.append(output,input);fields.append(l);inputs[id]={input,output,meta:v};}
 const sourcePanel=E('details','physics-lab-sources'),srcSummary=E('summary',null,'Görsel kaynak / zaman işaretleri'),srcBody=E('div');sourcePanel.append(srcSummary,srcBody);
 const actions=E('div','physics-lab-actions'),runA=button('Ölçümü A’ya kaydet','button primary'),runB=button('Ölçümü B’ye kaydet','button primary'),savedA=button('Kayıtlı tanı → A'),savedB=button('Kayıtlı tanı → B'),reset=button('A/B temizle');actions.append(runA,runB,savedA,savedB,reset);
 const status=E('p','physics-lab-status','Bir senaryo ve tohum seç. Sonra A ve B için ayrı koşular yap.');status.setAttribute('role','status');
 const results=E('section','physics-lab-results');
 d.append(head,explain,controlsWrap,procedure,fields,sourcePanel,actions,status,results);document.body.append(d);
 const style=E('style',null,`
 .physics-lab-dialog{width:min(860px,calc(100% - 18px));max-height:90vh;overflow:auto}
 .physics-lab-note,.physics-lab-procedure p,.physics-lab-status{font-size:12px;line-height:1.45}
 .physics-lab-settings{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:8px;margin:10px 0}
 .physics-lab-field{min-width:0;display:grid;gap:4px;font-size:11px}
 .physics-lab-field select,.physics-lab-field input{width:100%;min-width:0;box-sizing:border-box}
 .physics-lab-fields{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px 11px;margin:10px 0}
 .physics-lab-field output{color:var(--gold,#dfbc7a);font-size:11px}
 .physics-lab-procedure{background:#ffffff08;border:1px solid #ffffff1c;border-radius:7px;padding:10px}
 .physics-lab-procedure h3{font-size:14px;margin:0 0 3px}.physics-lab-watch{color:#d9c6a2}
 .physics-lab-actions{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.physics-lab-actions .button{font-size:11px;padding:7px}
 .physics-lab-sources{font-size:12px;margin:8px 0}.physics-lab-sources section{display:grid;gap:4px;margin:8px 0}
 .physics-lab-results{border-top:1px solid #ffffff22;padding-top:9px}
 .physics-lab-report-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .physics-lab-report{border:1px solid #ffffff24;background:#ffffff05;border-radius:6px;padding:9px;min-width:0;font-size:11px}
 .physics-lab-report h3{margin:2px 0 4px;font-size:14px}.physics-lab-report p{margin:4px 0;overflow-wrap:anywhere}
 .physics-lab-report img{display:block;width:100%;max-height:220px;object-fit:contain;border-radius:5px;background:#152729;margin:7px 0}.physics-lab-report pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:10px;max-height:240px;overflow:auto}
 .physics-lab-table-wrap{overflow:auto;margin:9px 0}.physics-lab-table-wrap table{width:100%;border-collapse:collapse;font-size:11px}.physics-lab-table-wrap th,.physics-lab-table-wrap td{padding:7px 5px;text-align:right;border-bottom:1px solid #ffffff1a;white-space:nowrap}.physics-lab-table-wrap th:first-child,.physics-lab-table-wrap td:first-child{text-align:left;white-space:normal}
 @media(max-width:660px){.physics-lab-settings,.physics-lab-fields{grid-template-columns:repeat(2,minmax(0,1fr))}.physics-lab-report-grid{grid-template-columns:1fr}}
 `);document.head.append(style);
 function current(){return buildLabRequest({scenarioId:choose.value,seed:seed.value,manual:manual.checked,resolution:res.value,params:Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,Number(v.input.value)]))});}
 function syncSource(s){srcBody.replaceChildren();for(const key of s.refs){const meta=LAB_SOURCE_LABELS[key],href=(typeof sources[key]==='string'?sources[key]:sources[key]?.url)||LAB_SOURCE_URLS[key];const box=E('section'),name=E('strong',null,meta.name);box.append(name,E('span',null,meta.note));if(meta.anchors.length){for(const a of meta.anchors){const alternate=a.sourceKey?(typeof sources[a.sourceKey]==='string'?sources[a.sourceKey]:sources[a.sourceKey]?.url)||LAB_SOURCE_URLS[a.sourceKey]:href;const link=labVideoLink(alternate,a.seconds);if(link){const el=E('a',null,a.label+' ↗');el.href=link;el.target='_blank';el.rel='noopener noreferrer';box.append(el);}else box.append(E('span',null,a.label+' · bağlantı eklenmedi'));}}else{const link=labVideoLink(href);if(link){const a=E('a',null,'Kaynağı aç ↗');a.href=link;a.target='_blank';a.rel='noopener noreferrer';box.append(a);}else box.append(E('span',null,'Kaynak bağlantısı eklenmedi; nitel gözlem notu gösteriliyor.'));}srcBody.append(box);}}
 function syncScenario(resetParams=true){const s=lookup(choose.value)||LAB_SCENARIOS[0];procTitle.textContent=s.title;procText.textContent=s.procedure;watch.textContent=s.watch;syncSource(s);for(const [k,v] of Object.entries(inputs)){if(resetParams)v.input.value=String(s.params[k]);v.input.disabled=!manual.checked||busy;v.output.textContent=String(v.input.value)+(v.meta.unit?' '+v.meta.unit:'');}}
 function syncDisabled(){choose.disabled=busy;seed.disabled=busy;res.disabled=busy;manual.disabled=busy;runA.disabled=runB.disabled=busy||typeof runScenario!=='function'||!allowed.has(choose.value);savedA.disabled=savedB.disabled=busy||typeof getDiagnostics!=='function';reset.disabled=busy;for(const v of Object.values(inputs))v.input.disabled=busy||!manual.checked;}
 function reportCard(slot){const r=reports[slot],box=E('article','physics-lab-report');box.append(E('h3',null,'Koşu '+slot));if(!r){box.append(E('p',null,'Henüz ölçüm yok.'));return box;}
  box.append(E('strong',null,r.label),E('p',null,(r.kind==='saved'?'Kayıtlı tanı · ':'Ölçülmüş model · ')+r.source),E('p',null,(r.resolutionSource==='reported'?'Bildirilen ölçüm boyutu: ':'İstenen, ölçülmemiş çözünürlük: ')+(r.resolution||'belirtilmedi')));
  if(r.previewUrl){const img=E('img');img.src=r.previewUrl;img.alt='İzole fizik testi '+slot+' pigment önizlemesi';box.append(img);}
  if(r.request)box.append(E('p',null,'Senaryo: '+r.request.scenarioId+' · Tohum: '+r.request.seed+' · '+(r.request.manual?'manuel':'hazır')+' · '+r.request.params.steps+' adım'));
  for(const n of r.notes)box.append(E('p','caption',n));const raw=E('details'),sum=E('summary',null,'Ham ölçüm ve tam deney parametreleri'),pre=E('pre',null,JSON.stringify({request:r.request,metrics:r.metrics,resolution:r.resolution,notes:r.notes,source:r.source},null,2));raw.append(sum,pre);box.append(raw);return box;
 }
 function redraw(){const grid=E('div','physics-lab-report-grid');grid.append(reportCard('A'),reportCard('B'));results.replaceChildren(grid);const cmp=compareLabReports(reports.A,reports.B);if(!reports.A||!reports.B)return;results.append(E('h3',null,'Ham fark · B − A'));for(const n of cmp.notes)results.append(E('p','physics-lab-note',n));if(cmp.comparable)results.append(E('p','physics-lab-note','Aynı senaryo/tohum ve bildirilen çözünürlük ile sayısal A/B. Bu fiziksel malzeme kalibrasyonu değildir.'));
  const wrap=E('div','physics-lab-table-wrap'),table=E('table'),thead=E('thead'),tr=E('tr');for(const x of ['Metrik','A','B','Fark','Fark %'])tr.append(E('th',null,x));thead.append(tr);table.append(thead);const body=E('tbody');for(const r of cmp.rows){const row=E('tr');row.append(E('td',null,r.label+(r.unit?' · '+r.unit:'')),E('td',null,F(r.a)),E('td',null,F(r.b)),E('td',null,F(r.delta)),E('td',null,F(r.percent)));body.append(row);}table.append(body);wrap.append(table);results.append(wrap);
 }
 async function load(slot,kind){if(busy||disposed)return null;const request=kind==='measured'?current():null;busy=true;syncDisabled();status.textContent=kind==='measured'?'İzole '+slot+' ölçümü çalışıyor…':'Kayıtlı tanı okunuyor…';onStatus?.(status.textContent);
  try{const raw=await (kind==='measured'?runScenario(request):getDiagnostics());if(disposed)return null;reports[slot]=normalizeLabReport(raw,request,{kind});status.textContent=slot+' kaydedildi · '+Object.keys(reports[slot].metrics).length+' sayısal metrik.';redraw();return reports[slot];}catch(error){status.textContent='Ölçüm kaydedilmedi: '+safeText(error?.message??error,200);return null;}finally{busy=false;if(!disposed)syncDisabled();}}
 choose.addEventListener('change',()=>{syncScenario(true);syncDisabled();});manual.addEventListener('change',()=>{syncScenario(!manual.checked);syncDisabled();});runA.addEventListener('click',()=>load('A','measured'));runB.addEventListener('click',()=>load('B','measured'));savedA.addEventListener('click',()=>load('A','saved'));savedB.addEventListener('click',()=>load('B','saved'));reset.addEventListener('click',()=>{reports={A:null,B:null};status.textContent='A/B ölçümleri temizlendi.';redraw();});close.addEventListener('click',()=>d.close());syncScenario();syncDisabled();redraw();
 return {dialog:d,open(){if(!disposed&&!d.open)d.showModal();return d;},close(){if(d.open)d.close();},run:(slot='A')=>load(slot==='B'?'B':'A','measured'),readSaved:(slot='A')=>load(slot==='B'?'B':'A','saved'),getReports:()=>({...reports}),getRequest:current,dispose(){disposed=true;d.remove();style.remove();}};
}
