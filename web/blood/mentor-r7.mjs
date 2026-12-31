// Akıllı Usta R7 — deterministic, offline coaching from real Blood
// operation recipes. No language model, network, simulated art grading,
// or mutation of the main artwork except an explicitly confirmed
// transactional host.apply call.
const MENTOR_R7_STRIDE=8, MENTOR_R7_LIMIT=512;
// R8: one recipe planner for both automatic painting and lesson previews.
// Blood owns the plan, material scaling, deformation and pigment raster.
// The final two wind records exactly reproduce R7's simultaneous impulses.
export function materialR8Breeze(base,aspect,elapsed=1.5){
 if(!(base instanceof Float32Array)||base.length%MENTOR_R7_STRIDE||base.length>MENTOR_R7_LIMIT*MENTOR_R7_STRIDE)throw Error('Geçersiz rüzgâr reçetesi.');
 if(!Number.isFinite(aspect)||aspect<.5||aspect>2||!Number.isFinite(elapsed)||elapsed<0||elapsed>1.5)throw Error('Geçersiz rüzgâr ayarı.');
 if(base.length/MENTOR_R7_STRIDE+2>MENTOR_R7_LIMIT)return base.slice();
 const result=new Float32Array(base.length+2*MENTOR_R7_STRIDE);
 result.set(base);result.set([6,aspect*.3533333333,.38,.29,1,.14,.05,elapsed,6,aspect*.64,.61,.28,1,-.11,-.045,elapsed],base.length);
 return result;
}
export function materialR8Plan(core,mode,style,theme,seed,aspect,settings={}){
 if(!['art','smart','classic'].includes(mode)||!Number.isInteger(style)||style<0||style>10||!Number.isInteger(theme)||theme<0||theme>2||!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isFinite(aspect)||aspect<.5||aspect>2)throw Error('Geçersiz desen ayarı.');
 const material=['kitre','od','density'].map(key=>{
  const n=settings[key]??50;
  if(!Number.isInteger(n)||n<0||n>100)throw Error('Geçersiz malzeme ayarı: '+key);
  return n/100;
 });
 const planner=mode==='art'&&typeof core.planArt==='function'?core.planArt:mode!=='classic'&&typeof core.planSmart==='function'?core.planSmart:core.plan;
 const radius=settings.observedTiming===true&&typeof core.observedMaterialRadius==='function'?core.observedMaterialRadius:core.materialRadius;
 const base=Float32Array.from(planner(style,theme,seed,aspect));
 if(!base.length||base.length%MENTOR_R7_STRIDE||base.length/MENTOR_R7_STRIDE>MENTOR_R7_LIMIT)throw Error('Geçersiz gerçek Blood planı.');
 for(let i=0;i<base.length;i+=MENTOR_R7_STRIDE)if(base[i]===0)base[i+3]=radius(base[i+3],...material);
 if(!base.every(Number.isFinite))throw Error('Geçersiz malzeme sonucu.');
 const breezeApplied=settings.breeze===true&&base.length/MENTOR_R7_STRIDE+2<=MENTOR_R7_LIMIT;
 return {base,actions:breezeApplied?materialR8Breeze(base,aspect):base.slice(),breezeApplied};
}
const MENTOR_R7_STYLE_NAMES=['Battal','Gelgit','Taraklı','Hatip esintisi','Şal esintisi','Kabuk esintisi','Karşılıklı buket esintisi','Kuş kanadı esintisi','Lale esintisi','Karanfil esintisi','Sümbül esintisi'];
const MENTOR_R7_THEME_NAMES=['Osmanlı — mercan ve zümrüt','Mavi çini','Akşam — mürdüm ve bakır'];
const MENTOR_R7_MODE_NAMES={art:'Sanatkâr (R6)',smart:'Akıllı (R5)',classic:'Klasik (R4)'};
const MENTOR_R7_KINDS=['Damla','Yatay tarak','Dikey tarak','Girdap','Biz çekiş','Yerel tarak','Canlı akış','Hassas yatay tarak','Hassas dikey tarak','Yatay kıvrım','Dikey kıvrım','Renksiz halka','Yassı fırça','Çözücülü akış'];
const MENTOR_R7_GUIDES=[
 ['Serbest battal','Renkleri önce iri, sonra daha küçük damlalarla katmanla. Battal için tarak veya biz çekişi zorunlu değildir.'],
 ['Gelgit','Zemini damlalarla kur. Geçiş yönünü değiştirirken renk sınırlarını izle.'],
 ['Taraklı','Dengeli bir damla zemini oluştur; paralel tarak izleriyle ritim oluştur.'],
 ['Katmanlı hatip','Uyumlu kontrast renkleri iç içe damlat; merkezden dışa veya dıştan merkeze kısa, kontrollü biz çekişlerini izle.'],
 ['Akıcı şal','Sakin bir paletle zemini kur. Uzun ve yumuşak tarak geçişleriyle ritim oluştur, kıvrımları gereksiz yere sıkıştırma.'],
 ['Kabuk','İnce tarak dizileri ardından düzenli kıvrım hareketleriyle kabuk etkisini gözlemle.'],
 ['Buket','Karşılıklı tarak yönleri arasında pigment boşluklarını değerlendir.'],
 ['Kuş kanadı','Ardışık tarak yönlerinin kanat benzeri kanalları nasıl oluşturduğunu izle.'],
 ['Lale','Kontrastlı taç yaprakları için iç içe pigment damlaları ve yukarı doğru ince biz çekişleri. Yeşil sap ve yapraklar da gerçek damla/çekiş dizisidir.'],
 ['Karanfil','İç içe pigmentle çiçeğin göbeğini kur; üst kenarında kısa rüzgâr değirmeni gibi biz çekişleriyle taç yaprak ritmini izle.'],
 ['Sümbül','Küçük pigment kümeleri ve ince biz çekişleriyle çiçek sıralarını, sonra yeşil sap ve yaprağı izle.'],
];
const mentorR7Hex=c=>'#'+(c>>>0).toString(16).padStart(6,'0');
function mentorR7Cat(kind){
 if(kind===0)return 'pigment';
 if([1,2,5,7,8].includes(kind))return 'comb';
 if(kind===4)return 'needle';
 if([3,9,10].includes(kind))return 'curve';
 if([6,13].includes(kind))return 'air';
 if(kind===11)return 'ring';
 if(kind===12)return 'brush';
 return 'other';
}
const MENTOR_R7_CAT_NAMES={pigment:'damla',comb:'tarak izi',needle:'biz çekişi',curve:'kıvrım/girdap',air:'akış',ring:'renksiz halka',brush:'yassı fırça',other:'diğer'};
function mentorR7Array(actions){
 if(!(Array.isArray(actions)||(ArrayBuffer.isView(actions)&&Number.isInteger(actions.length)))||actions.length%MENTOR_R7_STRIDE||actions.length>MENTOR_R7_LIMIT*MENTOR_R7_STRIDE)throw Error('Reçete işlem sayısı geçersiz.');
 const a=Float32Array.from(actions);
 for(let i=0;i<a.length;i+=MENTOR_R7_STRIDE){
  if(!Number.isInteger(actions[i])||a[i]!==actions[i]||a[i]<0||a[i]>13||!a.subarray(i,i+8).every(Number.isFinite))throw Error('Geçersiz işlem verisi.');
  if(a[i]===0&&(!Number.isInteger(actions[i+4])||a[i+4]!==actions[i+4]||a[i+4]<0||a[i+4]>0xffffff))throw Error('Geçersiz pigment değeri.');
 }
 return a;
}
export function mentorR7Analyse(actions){
 const a=mentorR7Array(actions),counts=Array(14).fill(0),categories={pigment:0,comb:0,needle:0,curve:0,air:0,ring:0,brush:0,other:0},pigments=new Map();
 for(let i=0;i<a.length;i+=8){
  const k=a[i];counts[k]++;categories[mentorR7Cat(k)]++;
  if(k===0)pigments.set(a[i+4],(pigments.get(a[i+4])||0)+1);
 }
 const colors=[...pigments].map(([color,count])=>({color,count,hex:mentorR7Hex(color)})).sort((x,y)=>y.count-x.count||x.color-y.color);
 return {total:a.length/8,remaining:MENTOR_R7_LIMIT-a.length/8,counts,categories,colors,lastKind:a.length?a[a.length-8]:null};
}
function mentorR7Op(actions,index){
 const a=actions,i=index*8,k=a[i],cat=mentorR7Cat(k);
 if(k===0){
  const hex=mentorR7Hex(a[i+4]),size=a[i+3];
  return {kind:k,title:'Biz · damla',text:`Pigment ${hex}, ${size<.03?'küçük':size<.08?'orta':'geniş'} damla. Reçetedeki merkez: x ${a[i+1].toFixed(2)}, y ${a[i+2].toFixed(2)} (tekne yüksekliği biriminde).`,color:a[i+4]};
 }
 if(k===4)return {kind:k,title:'Biz · çekiş',text:'Pigment sınırı üzerinde kısa, kontrollü çekiş. Bu bir gerçek yerel biz işlemi.'};
 if(cat==='comb')return {kind:k,title:'Tarak',text:k===5?'Yerel tarak ile pigment sınırını izle.':'Bu otomatik yüzey taraması; elde karşılığı tarakla düzenli izlerdir. Tam otomatik eğriyi elde birebir kopyalama zorunlu değil.'};
 if(cat==='curve')return {kind:k,title:'Kıvrım · biz/tarak',text:'Yumuşak akış yönünü izle. Bu matematiksel otomatik dönüşümü manuel biz veya tarak hareketiyle yaklaşık çalışabilirsin.'};
 if(cat==='air')return {kind:k,title:'Üfleme',text:'Kontrollü akış ile mevcut pigmentleri hareket ettir; yeni renk eklenmez.'};
 if(cat==='ring')return {kind:k,title:'Halka',text:'Renksiz bir alan aç; mevcut pigmenti çevreye doğru iter.'};
 if(cat==='brush')return {kind:k,title:'Yassı fırça',text:'Geniş ve yumuşak bir çekiş ile pigment sınırını yönlendir.'};
 return {kind:k,title:MENTOR_R7_KINDS[k]||'İşlem',text:'Önizlemede bu işlemin etkisini gözlemle.'};
}
function mentorR7RunEnds(a){
 const ends=[];let start=0,last=a.length?mentorR7Cat(a[0]):'';
 for(let i=1;i<a.length/8;i++){
  const cat=mentorR7Cat(a[i*8]);
  if(cat!==last){ends.push({start,end:i,cat:last});start=i;last=cat}
 }
 if(a.length)ends.push({start,end:a.length/8,cat:last});
 return ends;
}
function mentorR7StepTitle(c,idx,start){
 if(c.pigment&&!c.comb&&!c.needle&&!c.curve&&!c.air&&!c.ring&&!c.brush)return idx===0?'Zemini damlalarla kur':'Pigment katmanını zenginleştir';
 if(c.pigment&&c.needle)return 'Pigment motifini biz ile şekillendir';
 if(c.needle&&c.pigment===0&&c.comb===0)return 'Biz çekişlerini tamamla';
 if(c.comb&&c.curve)return 'Tarak ve kıvrım ritmini oluştur';
 if(c.comb&&c.needle)return 'Tarak izini ve ince biz çekişini izle';
 if(c.comb)return 'Tarak geçişlerini izle';
 if(c.curve)return 'Akışkan kıvrımları izle';
 if(c.air)return 'Akış hareketini gözlemle';
 if(c.ring)return 'Renksiz alanı oluştur';
 if(c.brush)return 'Fırça geçişini tamamla';
 return 'Bu hareket dizisini gözlemle';
}
function mentorR7Summary(c){
 return Object.entries(c).filter(([,n])=>n>0).map(([k,n])=>`${n} ${MENTOR_R7_CAT_NAMES[k]}`).join(' · ');
}
export function mentorR7Steps(actions,style=0){
 const a=mentorR7Array(actions),total=a.length/8;if(!total)return [];
 const groups=mentorR7RunEnds(a),marks=new Set();
 const initial=groups[0].cat==='pigment'?groups[0].end:0;
 if(initial>0){
  if(initial>=30)marks.add(Math.floor(initial*.57));
  marks.add(initial);
 }
 // The next complete continuous shaping sequence after ground. If it
 // leads into focal motif drops, end the background stage exactly there.
 let firstLaterDrop=groups.find(g=>g.cat==='pigment'&&g.start>=initial&&g.start>0)?.start;
 if(firstLaterDrop>initial)marks.add(firstLaterDrop);
 const tailStart=Math.max(0,...marks),remaining=total-tailStart;
 const tail=groups.filter(g=>g.end>tailStart);
 const slots=Math.max(1,8-marks.size);
 if(tail.length<=slots){for(const g of tail)marks.add(g.end)}
 else {
  // Divide long interleaved motif sequences at actual category-run ends.
  // Never fabricate or reorder actions, and never skip an operation.
  const n=Math.min(5,slots);
  for(let k=1;k<n;k++){
   const target=tailStart+k*remaining/n;
   let chosen=tail.reduce((best,g)=>Math.abs(g.end-target)<Math.abs(best.end-target)?g:best,tail[0]);
   if(chosen.end>tailStart&&chosen.end<total)marks.add(chosen.end);
  }
 }
 marks.add(total);
 const ordered=[...marks].filter(x=>x>0&&x<=total).sort((a,b)=>a-b);
 const steps=[];let start=0;
 for(const end of ordered){
  if(end===start)continue;
  const stats=mentorR7Analyse(a.subarray(start*8,end*8)),op=mentorR7Op(a,start);
  const summary=mentorR7Summary(stats.categories);
  const instruction=op.text+(stats.categories.pigment&&stats.categories.needle?' Bu bölümde damla ve biz işlemleri dönüşümlü ilerler.':'');
  steps.push({index:steps.length,start,end,count:end-start,title:mentorR7StepTitle(stats.categories,steps.length,start),summary,firstTool:op.title,instruction,pigments:stats.colors.slice(0,6),categories:stats.categories});
  start=end;
 }
 return steps;
}
function mentorR7ExactPrefix(cur,target){
 if(cur.length>target.length)return false;
 for(let i=0;i<cur.length;i++)if(Math.fround(cur[i])!==Math.fround(target[i]))return false;
 return true;
}
export function mentorR7Recommend(snapshot,targetActions,style=0,aspect=1.5){
 const cur=mentorR7Array(snapshot?.actions??[]),target=mentorR7Array(targetActions??[]);
 const stats=mentorR7Analyse(cur),planStats=mentorR7Analyse(target);
 const present=new Set(stats.colors.map(x=>x.color));
 const unused=planStats.colors.find(x=>!present.has(x.color));
 const suggestColor=unused||planStats.colors[0]||stats.colors[0]||null;
 const exact=Math.abs((snapshot?.aspect??aspect)-aspect)<1e-6&&mentorR7ExactPrefix(cur,target);
 let title,text,match='Bu çalışma hedef örnekten farklı. Öneri yalnızca kayıtlı işlem dizisine dayanır; görsel kalite puanı verilmez.';
 if(exact&&cur.length&&cur.length===target.length){
  title='Reçete örneği tamamlandı';text='Kayıtlı işlemler hedef reçeteyle birebir aynı. Kâğıda al veya galerine kaydet. Bu, estetik kalite değerlendirmesi değildir.';match='Hedef işlem dizisi birebir aynı.';
 } else if(stats.remaining<24){
  title='Çalışmanı koru';text=`Yalnızca ${stats.remaining} yeni işlem alanı kaldı. Galeriye kaydet, kâğıda al veya geri al ile alan aç.`;
 } else if(exact&&target.length>cur.length) {
  const op=mentorR7Op(target,cur.length/8);
  title=op.title;text=op.text;match=cur.length?`Hedef reçetenin ilk ${stats.total} işlemi birebir eşleşiyor. Sıradaki gerçek işlem öneriliyor.`:'Boş çalışma; öneri hedef reçetenin ilk gerçek işlemi.';
  return {title,text,match,exact,stats,color:op.color??null};
 } else if(!stats.categories.pigment){
  title='Biz · pigment damlası';text='Önce görünür pigment ekle. Şekillendirme işlemleri tek başına yeni boya oluşturmaz.';
 } else if(style===0){
  title='Battal · renk ve damla boyu';text=unused?`Yeni bir uyumlu renk dene: ${unused.hex}. İri damlaların arasında daha küçük damlalar bırak.`:'Damlaların boylarını çeşitlendir. Battal deseninde tarak zorunlu değildir; istersen kâğıda al.';
 } else if(style===3||style>=8) {
  if(!stats.categories.needle){
   title='Biz · ince çekiş';text='İç içe kontrast pigmentlerle motif merkezini oluştur, ardından kenardan merkeze kısa bir biz çekişi dene.';
  }else {
   title='Motif ritmini dene';text=style===3?'Farklı boyda bir iç içe daire ekle ve biz ile kontrollü şekillendir.':'Bir sonraki çiçeğin merkezini farklı boyda kur; yeşil pigment ile ince sap ve yaprak çekişlerini dene.';
  }
 } else if(!stats.categories.comb){
  title='Tarak · düzenli geçiş';text='Pigmentlerin arasından kısa, düzenli ve aynı yönlü bir tarak geçişi dene. Hedefteki otomatik tarak eğrileri manuel geçişin yaklaşık benzetimidir.';
 } else if(!stats.categories.curve){
  title='Tarak/biz · yumuşak kıvrım';text='Mevcut izleri sıkıştırmadan yönü hafifçe değiştir. Önizlemedeki otomatik kıvrım geçişini örnek al.';
 } else {
  title='Ritmi koru';text='Tek yönlü hareketi tekrarlamadan kompozisyonunu gözden geçir. Yeni katman eklemek zorunda değilsin; kâğıda alarak sonucu değerlendirebilirsin.';
 }
 if(exact&&target.length>cur.length)match=`Hedef reçetenin ilk ${stats.total} işlemi birebir eşleşiyor.`;
 return {title,text,match,exact,stats,color:suggestColor?.color??null};
}
function mentorR7BoundInt(v,min,max,defaultValue){const n=String(v).trim()===''?NaN:Number(v);return Number.isInteger(n)&&n>=min&&n<=max?n:defaultValue}
function mentorR7Aspect(v){const n=Number(v);return Number.isFinite(n)&&n>=.5&&n<=2?n:1.5}
function mentorR7MakeRecipe(snapshot,plan,style,theme,seed,mode,aspect,count=plan.length/8){
 const settings=snapshot&&typeof snapshot.settings==='object'&&snapshot.settings?{...snapshot.settings}:{};
 return {format:'Ebru-Blood-Recipe',version:2,aspect,actions:Array.from(plan.subarray(0,count*8)),settings:{...settings,style,theme,seed,planMode:mode,smartPlan:mode!=='classic'}};
}
function mentorR7Block(parent,tag,text,cl){
 const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cl)x.className=cl;parent.append(x);return x;
}
function mentorR7CanvasInto(dest,result){
 let width,height;
 if(result instanceof HTMLCanvasElement){
  width=result.width;height=result.height;
  if(!(width>0&&height>0&&width<=2048&&height<=2048))throw Error('Önizleme ölçüsü desteklenmiyor.');
  if(dest===result)return;dest.width=width;dest.height=height;dest.getContext('2d').drawImage(result,0,0);return;
 }
 if(result instanceof ImageData){width=result.width;height=result.height;result={width,height,pixels:result.data}}
 if(result&&Number.isInteger(result.width)&&Number.isInteger(result.height)&&result.pixels){
  width=result.width;height=result.height;
  if(!(width>0&&height>0&&width<=2048&&height<=2048&&result.pixels.length===width*height*4))throw Error('Önizleme ölçüsü geçersiz.');
  dest.width=width;dest.height=height;dest.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(result.pixels),width,height),0,0);return;
 }
 throw Error('Blood önizlemesi alınamadı.');
}
function mentorR7MakeSwatches(el,colors){
 el.replaceChildren();
 if(!colors.length){mentorR7Block(el,'small','Bu adımda yeni pigment yok.');return}
 for(const p of colors){
  const x=mentorR7Block(el,'span',undefined,'r7m-swatch'),ink=mentorR7Block(x,'i');
  ink.style.backgroundColor=p.hex;ink.setAttribute('aria-hidden','true');
  const t=mentorR7Block(x,'span',p.hex);t.title=p.count?p.count+' damla işlemi':'Önerilen pigment';x.title=t.title;
 }
}
export function mountMentorR7(host,container){
 if(!container?.replaceChildren||typeof host?.plan!=='function'||typeof host?.preview!=='function'||typeof host?.snapshot!=='function')throw Error('Akıllı Usta için Blood atölye bağlantısı gerekli.');
 const dialog=container.closest?.('dialog'),css=document.createElement('style');
 css.textContent=`
 .r7m-root{--m-bg:#1a211d;--m-card:#232c25;--m-border:#4f5949;--m-gold:#d9bd87;--m-muted:#b4c0af;color:var(--paper,#f1e8d7);min-width:0;font:14px/1.45 system-ui,sans-serif}
 .r7m-root *{min-width:0;box-sizing:border-box}
 .r7m-top{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;padding-bottom:11px;border-bottom:1px solid var(--m-border);margin-bottom:12px}
 .r7m-top h3{margin:0;font:22px Georgia,serif;color:var(--m-gold)}.r7m-root p{margin:7px 0}.r7m-root small,.r7m-muted{color:var(--m-muted);font-size:12px}
 .r7m-mark{display:inline-block;border:1px solid #75856e;border-radius:99px;padding:3px 8px;font-size:10px;color:#cfdeb7;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap}
 .r7m-controls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:10px}
 .r7m-controls label{display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:650;color:var(--m-muted)}
 .r7m-root select,.r7m-root input,.r7m-root button{font:inherit;color:inherit;border:1px solid var(--m-border);background:#1c251e;border-radius:7px;padding:8px 10px}
 .r7m-root button{cursor:pointer;transition:background .15s;white-space:normal;max-width:100%}
 .r7m-root button:hover:not(:disabled){background:#344636}
 .r7m-root button:focus-visible,.r7m-root select:focus-visible,.r7m-root input:focus-visible{outline:2px solid #d9bd87;outline-offset:2px}
 .r7m-root button:disabled{opacity:.55;cursor:not-allowed}
 .r7m-root .r7m-primary{background:#d5b77c;color:#1e281b;border-color:#d5b77c;font-weight:700}.r7m-root .r7m-primary:hover:not(:disabled){background:#eed49d}
 .r7m-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}
 .r7m-grid{display:grid;grid-template-columns:minmax(250px,.95fr) minmax(0,1.35fr);gap:12px;align-items:start}
 .r7m-card{background:var(--m-card);border:1px solid var(--m-border);border-radius:10px;padding:13px;min-width:0}
 .r7m-card h4{margin:0 0 8px;font:18px Georgia,serif;color:var(--m-gold)}
 .r7m-list{display:grid;gap:6px;margin:8px 0;padding:0;list-style:none;max-height:248px;overflow:auto;scrollbar-width:thin}
 .r7m-root .r7m-step{display:grid;grid-template-columns:25px minmax(0,1fr);text-align:left;width:100%;gap:8px;padding:7px;font-size:12px;align-items:center;background:#212c23}
 .r7m-step[aria-current=step]{border-color:#d9bd87;background:#3a4130}
 .r7m-num{display:grid;place-items:center;height:24px;width:24px;background:#141d16;border:1px solid #697b68;border-radius:50%;color:#e6d49d;font-weight:700}
 .r7m-step strong,.r7m-step small{display:block}
 .r7m-canvasbox{display:flex;justify-content:center;align-items:center;background:#161e19;border:1px solid #50604d;border-radius:8px;padding:8px;min-height:180px;overflow:hidden}
 .r7m-canvasbox canvas{width:auto;max-width:100%;height:auto;max-height:360px;display:block;border:1px solid #76694c;border-radius:4px}
 .r7m-current{margin-top:12px;padding-top:11px;border-top:1px solid var(--m-border)}
 .r7m-current strong{color:#e2ca9a}
 .r7m-swatchlist{display:flex;flex-wrap:wrap;gap:7px;margin:7px 0}
 .r7m-swatch{border:1px solid #697b68;border-radius:6px;display:inline-flex;align-items:center;gap:5px;padding:3px 6px;background:#202a21;font:11px/1.4 ui-monospace,monospace}
 .r7m-swatch i{display:inline-block;width:18px;height:18px;border-radius:4px;border:1px solid #a5af9b}
 .r7m-status{font-size:12px;min-height:17px;color:#d5e4c4}
 .r7m-confirm{border:1px solid #d0ad71;border-radius:7px;padding:10px;margin:8px 0;background:#353627}
 .r7m-confirm[hidden]{display:none}
 .r7m-note{font-size:11px;color:#c4bdad;line-height:1.5;margin-top:8px}
 @media(max-width:700px){.r7m-grid{grid-template-columns:minmax(0,1fr)}.r7m-grid>section:nth-child(2){order:-1}.r7m-controls{grid-template-columns:repeat(2,minmax(0,1fr))}.r7m-list{max-height:210px}.r7m-card{padding:10px}.r7m-canvasbox canvas{max-height:235px}}
 @media(max-width:350px){.r7m-controls{grid-template-columns:minmax(0,1fr)}.r7m-top{flex-wrap:wrap}}
 `;
 const root=document.createElement('div');root.className='r7m-root';
 root.innerHTML=`
 <div class="r7m-top"><div><h3>Ders rehberi</h3><small>Adım adım ebru · gerçek Blood reçetesi</small></div><span class="r7m-mark">Çevrimdışı rehber</span></div>
 <div class="r7m-controls">
  <label>Desen<select data-r7m="style"></select></label>
  <label>Renk koleksiyonu<select data-r7m="theme"></select></label>
  <label>Tohum<input data-r7m="seed" type="number" min="0" max="4294967295" step="1" inputmode="numeric"></label>
  <label>Planlayıcı<select data-r7m="mode"></select></label>
 </div>
 <div class="r7m-row"><button data-r7m="prepare" class="r7m-primary">Dersi hazırla</button><button data-r7m="random">Başka örnek</button><button data-r7m="close">Kapat</button><span data-r7m="aspect" class="r7m-muted"></span></div>
 <p data-r7m="material" class="r7m-muted" aria-live="polite"></p>
 <p data-r7m="status" class="r7m-status" role="status" aria-live="polite"></p>
 <div class="r7m-grid">
  <section class="r7m-card"><h4 data-r7m="lessonTitle">Ders planı</h4><p data-r7m="guide" class="r7m-muted"></p>
   <ol data-r7m="steps" class="r7m-list" aria-label="Gerçek işlem adımları"></ol>
   <div data-r7m="current" class="r7m-current"><div class="r7m-row"><strong>Mevcut çalışma</strong><button data-r7m="refresh" type="button">Yenile</button></div><p data-r7m="stats"></p><small data-r7m="kinds"></small>
    <h4 style="font-size:16px;margin:8px 0 2px">Sıradaki öneri</h4><strong data-r7m="adviceTitle"></strong><p data-r7m="adviceText"></p><div class="r7m-swatchlist" data-r7m="adviceColor"></div><small data-r7m="match"></small>
   </div>
  </section>
  <section class="r7m-card"><h4 data-r7m="previewTitle">İşlem önizlemesi</h4>
   <div class="r7m-canvasbox"><canvas data-r7m="canvas" width="300" height="200" aria-label="Blood tarafından hesaplanan ders adımı önizlemesi"></canvas></div>
   <div class="r7m-row"><button data-r7m="prev">‹ Önceki</button><button data-r7m="next">Sonraki ›</button><strong data-r7m="progress"></strong></div>
   <p data-r7m="operationSummary" class="r7m-muted"></p><strong data-r7m="tool"></strong><p data-r7m="instruction"></p>
   <div class="r7m-swatchlist" data-r7m="palette"></div>
   <div class="r7m-row"><button class="r7m-primary" data-r7m="apply">Bu adımı çalışma alanına al</button></div>
   <div class="r7m-confirm" data-r7m="confirmation" hidden><p data-r7m="confirmationText"></p><div class="r7m-row"><button data-r7m="confirm" class="r7m-primary">Evet, adımı yükle</button><button data-r7m="cancel">Vazgeç</button></div></div>
   <p class="r7m-note">Önizleme, hedef reçetenin seçilen adımına kadar olan gerçek işlemlerinden hesaplanır; mevcut desenin üzerine yazılmaz. Otomatik hareketlerin manuel karşılığı yaklaşık olabilir. Usta, kurallı öneri verir; yapay zekâ sohbeti veya görsel sanat puanlaması değildir.</p>
  </section>
 </div>`;
 container.replaceChildren(css,root);
 const el=key=>root.querySelector(`[data-r7m="${key}"]`);
 for(const [i,name] of MENTOR_R7_STYLE_NAMES.entries()){const o=document.createElement('option');o.value=String(i);o.textContent=name;el('style').append(o)}
 for(const [i,name] of MENTOR_R7_THEME_NAMES.entries()){const o=document.createElement('option');o.value=String(i);o.textContent=name;el('theme').append(o)}
 for(const [value,name] of Object.entries(MENTOR_R7_MODE_NAMES)){const o=document.createElement('option');o.value=value;o.textContent=name;el('mode').append(o)}
 let disposed=false,applying=false,preparing=false,previewing=false,generation=0,previewVersion=0,previewReady=false,selection=0,target=null,plan=new Float32Array(0),steps=[],snapshot=null,confirmedSnapshot=null;
 const status=text=>{if(!disposed)el('status').textContent=text};
 const hideConfirm=()=>{confirmedSnapshot=null;el('confirmation').hidden=true;el('confirm').disabled=false;el('cancel').disabled=false};
 function controls(){
  if(disposed)return;
  const busy=applying||preparing;
  for(const name of ['style','theme','seed','mode','prepare','random','refresh'])el(name).disabled=busy;
  el('prev').disabled=busy||previewing||selection<=0||!steps.length;
  el('next').disabled=busy||previewing||selection>=steps.length-1||!steps.length;
  el('apply').disabled=busy||previewing||!previewReady||!target||!steps.length||typeof host.apply!=='function';
  el('close').disabled=applying;
  el('confirm').disabled=busy||previewing||!previewReady||!target;
  el('cancel').disabled=applying;
  root.querySelectorAll('.r7m-step').forEach(btn=>btn.disabled=busy||previewing);
 }
 function safeSnapshot(){
  const s=host.snapshot();
  if(!s||typeof s!=='object')throw Error('Mevcut çalışma okunamadı.');
  const a=mentorR7Array(s.actions??[]);
  return {format:'Ebru-Blood-Recipe',version:2,aspect:mentorR7Aspect(s.aspect),actions:Array.from(a),settings:s.settings&&typeof s.settings==='object'?{...s.settings}:{}};
 }
 function current(){
  try{
   snapshot=safeSnapshot();
   const style=target?.settings.style??mentorR7BoundInt(el('style').value,0,10,0);
   const r=mentorR7Recommend(snapshot,plan,style,target?.aspect??snapshot.aspect);
   const n=r.stats;
   el('stats').textContent=`${n.total}/512 işlem · ${n.colors.length} pigment rengi · ${n.remaining} boş işlem alanı`;
   el('kinds').textContent=(n.total?mentorR7Summary(n.categories)+' · Son işlem: '+MENTOR_R7_KINDS[n.lastKind]:'Henüz işlem yok.')+' · Serpme de ayrı damla dizisi olarak kaydedilir.';
   el('adviceTitle').textContent=r.title;el('adviceText').textContent=r.text;el('match').textContent=r.match;
   mentorR7MakeSwatches(el('adviceColor'),r.color===null?[]:[{color:r.color,hex:mentorR7Hex(r.color),count:r.stats.colors.find(x=>x.color===r.color)?.count||0}]);
  }catch(e){
   el('stats').textContent='Mevcut çalışma okunamadı.';el('kinds').textContent='';el('adviceTitle').textContent='Veri yok';el('adviceText').textContent='Atölye hazır olduğunda yeniden dene.';el('match').textContent='';el('adviceColor').replaceChildren();
  }
 }
 function list(){
  const box=el('steps');box.replaceChildren();
  for(const [i,step] of steps.entries()){
   const li=mentorR7Block(box,'li'),b=mentorR7Block(li,'button',undefined,'r7m-step'),num=mentorR7Block(b,'span',String(i+1),'r7m-num'),label=mentorR7Block(b,'span');
   b.type='button';b.dataset.step=String(i);if(i===selection)b.setAttribute('aria-current','step');
   mentorR7Block(label,'strong',step.title);mentorR7Block(label,'small',`${step.count} işlem · ${step.start+1}–${step.end}`);
   b.onclick=()=>void showStep(i);
  }
 }
 function updateSelected(){
  root.querySelectorAll('.r7m-step').forEach((b,i)=>{if(i===selection)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 }
 function clearCanvas(){
  const canvas=el('canvas'),ctx=canvas.getContext('2d');
  canvas.width=300;canvas.height=200;ctx.fillStyle='#eee4cc';ctx.fillRect(0,0,300,200);
 }
 async function showStep(index){
  if(disposed||preparing||applying||!target||index<0||index>=steps.length)return;
  selection=index;const step=steps[index],mine=++previewVersion,ver=generation;
  previewReady=false;previewing=true;hideConfirm();updateSelected();
  el('previewTitle').textContent=`Adım ${index+1}: ${step.title}`;
  el('progress').textContent=`${index+1}/${steps.length} · ${step.end}/${plan.length/8} işlem`;
  el('operationSummary').textContent=step.summary;el('tool').textContent=step.firstTool;el('instruction').textContent=step.instruction;
  mentorR7MakeSwatches(el('palette'),step.pigments);
  status('Blood önizlemesi hesaplanıyor…');controls();
  try{
   const result=await Promise.resolve(host.preview(target,step.end));
   if(disposed||mine!==previewVersion||ver!==generation)return;
   mentorR7CanvasInto(el('canvas'),result);previewReady=true;status(`Adım hazır · ${step.end} gerçek işlem hesaplandı.`);
  }catch(err){
   if(disposed||mine!==previewVersion||ver!==generation)return;
   clearCanvas();status('Blood önizlemesi alınamadı. Dersi yeniden hazırla.');
  }finally{if(!disposed&&mine===previewVersion&&ver===generation){previewing=false;controls()}}
 }
 async function prepare(){
  if(disposed||applying||preparing)return;
  let style=mentorR7BoundInt(el('style').value,0,10,0),theme=mentorR7BoundInt(el('theme').value,0,2,0),seed=mentorR7BoundInt(el('seed').value,0,4294967295,-1),mode=el('mode').value;
  if(seed<0||!MENTOR_R7_MODE_NAMES[mode]){status('0–4294967295 arasında bir tam sayı tohum gir.');return}
  const ver=++generation;previewVersion++;preparing=true;previewing=false;previewReady=false;hideConfirm();controls();status('Gerçek Blood reçetesi hazırlanıyor…');
  try{
   const base=safeSnapshot(),aspect=base.aspect;const a=mentorR7Array(await Promise.resolve(host.plan(mode,style,theme,seed,aspect,base.settings)));
   if(disposed||ver!==generation)return;
   if(!a.length)throw Error('Boş hedef reçete.');
   plan=a;target=mentorR7MakeRecipe(base,a,style,theme,seed,mode,aspect);steps=mentorR7Steps(a,style);selection=0;
   el('aspect').textContent=`Mevcut tekne oranı: ${aspect.toFixed(3)}`;
   const ms=base.settings,wind=ms.breeze===true?(a.length>=16&&a[a.length-16]===6&&a[a.length-8]===6&&a[a.length-9]===1.5&&a[a.length-1]===1.5?'doğal esinti dahil':'esinti için işlem alanı yok'):'esinti kapalı';
   el('material').textContent=`Ortak malzeme planı: Kitre ${ms.kitre??50} · Öd ${ms.od??50} · Pigment ${ms.density??50} · ${wind}. ${ms.observedTiming===true?'Gözlem modeli hedef damla boyuna uygulanır; otomatik ders hızlandırılmıştır (32 sn bekletmez).':'Standart hedef damla boyu; otomatik ders hızlandırılmıştır.'}`;
   const g=MENTOR_R7_GUIDES[style];el('lessonTitle').textContent=g[0]+' · '+MENTOR_R7_STYLE_NAMES[style];el('guide').textContent=g[1];
   list();current();status('Ders hazır. İlk adım hesaplanıyor.');
  }catch(e){if(!disposed&&ver===generation){target=null;plan=new Float32Array(0);steps=[];list();clearCanvas();current();status('Ders hazırlanamadı. Geçerli bir tohum ve desen seçerek yeniden dene.')}}finally{
   if(!disposed&&ver===generation){preparing=false;controls();if(target&&steps.length)void showStep(0)}
  }
 }
 function dirty(){
  if(disposed||applying||preparing)return;
  generation++;previewVersion++;previewing=false;previewReady=false;target=null;plan=new Float32Array(0);steps=[];hideConfirm();list();clearCanvas();el('material').textContent='Malzeme ve esinti, yeni ders hazırlanırken mevcut atölye ayarlarından alınır.';el('progress').textContent='';el('operationSummary').textContent='';el('tool').textContent='';el('instruction').textContent='';el('palette').replaceChildren();current();status('Seçimler değişti. Yeni gerçek reçete için “Dersi hazırla”ya bas.');controls();
 }
 function requestApply(){
  if(disposed||applying||preparing||previewing||!previewReady||!target||!steps.length||typeof host.apply!=='function')return;
  const step=steps[selection];
  try{
   const snap=safeSnapshot();
   if(Math.abs(snap.aspect-target.aspect)>1e-6){status('Tekne biçimi değişti. Dersi yeniden hazırla; çalışma korunuyor.');return}
   el('confirmationText').textContent=`Mevcut ${snap.actions.length/8} işlemlik çalışma yerine hedef dersin ilk ${step.end} gerçek işlemi yüklenecek. İşlem bir atölye aktarımıdır; bunu istemiyorsan Vazgeç.`;
   confirmedSnapshot=JSON.stringify(snap);el('confirmation').hidden=false;el('confirm').focus();
  }catch(e){status('Mevcut çalışma doğrulanamadı. Aktarım yapılmadı.')}
 }
 async function apply(){
  if(disposed||applying||preparing||previewing||!previewReady||el('confirmation').hidden||!target||typeof host.apply!=='function')return;
  const ver=generation,mine=previewVersion,step=steps[selection],recipe=mentorR7MakeRecipe(target,plan,target.settings.style,target.settings.theme,target.settings.seed,target.settings.planMode,target.aspect,step.end);
  try{
   const snap=safeSnapshot();if(Math.abs(snap.aspect-target.aspect)>1e-6||JSON.stringify(snap)!==confirmedSnapshot){hideConfirm();status('Çalışma veya tekne değişti. Aktarım yapılmadı; yeniden onayla.');return}
   applying=true;controls();status('Atölye aktarımı doğrulanıyor…');
   const ok=await Promise.resolve(host.apply(recipe));
   if(disposed||ver!==generation||mine!==previewVersion)return;
   if(ok!==true){status('Atölye aktarımı onaylanmadı. Mevcut çalışma durumunu kontrol et.');return}
   hideConfirm();current();status(`Dersin ${step.end} işlemi çalışma alanına aktarıldı.`);
  }catch(err){if(!disposed){status('Atölye aktarımı tamamlanamadı. Mevcut çalışma durumunu kontrol et.')}}finally{if(!disposed){applying=false;controls()}}
 }
 function cleanup(){
  if(disposed)return;
  disposed=true;generation++;previewVersion++;
  if(dialog){dialog.removeEventListener('close',cleanup);dialog.removeEventListener('cancel',onCancel)}
  // Only remove the elements owned by this very mount instance.
  root.remove();css.remove();
 }
 function onCancel(event){if(applying)event.preventDefault()}
 function close(){
  if(disposed||applying)return;
  cleanup();if(typeof host.close==='function')host.close();else if(dialog?.open)dialog.close();
 }
 if(dialog){dialog.addEventListener('close',cleanup);dialog.addEventListener('cancel',onCancel)}
 for(const key of ['style','theme','seed','mode'])el(key).addEventListener('change',dirty);
 el('prepare').onclick=()=>void prepare();
 el('random').onclick=()=>{const seed=mentorR7BoundInt(el('seed').value,0,4294967295,0);el('seed').value=String((seed+1)>>>0);dirty();void prepare()};
 el('prev').onclick=()=>void showStep(selection-1);
 el('next').onclick=()=>void showStep(selection+1);
 el('refresh').onclick=()=>current();
 el('apply').onclick=requestApply;
 el('confirm').onclick=()=>void apply();
 el('cancel').onclick=()=>{hideConfirm();status('Aktarım iptal edildi; mevcut çalışma değiştirilmedi.');el('apply').focus()};
 el('close').onclick=close;
 try{
  snapshot=safeSnapshot();const s=snapshot.settings;
  el('style').value=String(mentorR7BoundInt(s.style,0,10,3));el('theme').value=String(mentorR7BoundInt(s.theme,0,2,0));el('seed').value=String(mentorR7BoundInt(s.seed,0,4294967295,1428));el('mode').value=MENTOR_R7_MODE_NAMES[s.planMode]?s.planMode:(s.smartPlan===false?'classic':'art');
 }catch(e){el('style').value='3';el('theme').value='0';el('seed').value='1428';el('mode').value='art'}
 clearCanvas();current();controls();void prepare();
 return cleanup;
}
