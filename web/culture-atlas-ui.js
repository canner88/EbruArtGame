import DB from './culture-atlas.json';
import {MOTIFS,GUIDE_ROLE_COLORS} from './culture-motifs.js';
import {REGIONS,CATEGORIES,filterGlossary,compareGlossary} from './culture-glossary.js';
const keys=Object.keys(DB.profiles);
const NS='http://www.w3.org/2000/svg';
export function mountCultureAtlas(getTheme,guideOptions={}){
 const dialog=document.getElementById('cultureDialog'),tabs=document.getElementById('cultureTabs'),body=document.getElementById('cultureBody');
 let key=getTheme(),mode='region',selected=new Set(),query='',regionFilter='all',typeFilter='all';
 function el(tag,t,cls){const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n;}
 function button(text,cls='button subtle'){const b=el('button',text,cls);b.type='button';return b;}
 function source(id){const s=DB.sources[id];if(!s)return null;const a=el('a',s.title+' ↗');a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';return a;}
 function sourceList(ids){const d=el('div',null,'culture-source-links');for(const id of ids){const a=source(id);if(a)d.append(a);}return d;}
 function list(title,items,ordered=false){const card=el('section',null,'culture-card');card.append(el('h3',title));const ul=el(ordered?'ol':'ul');for(const item of items)ul.append(el('li',item));card.append(ul);return card;}
 function rows(title,items,artist=false){const card=el('section',null,'culture-card');card.append(el('h3',title));for(const [name,detail,src] of items){const p=el('p');p.append(el('strong',name),el('span',detail));if(artist&&DB.sources[src]){const a=source(src);p.append(a);}card.append(p);}return card;}
 // Local UI extension: atlas is an existing dialog; no game layout or global CSS changes.
 const nav=el('div',null,'culture-explorer-nav'),regionMode=button('Bölge ve teknik'),glossaryMode=button('Terim sözlüğü / karşılaştır');
 nav.append(regionMode,glossaryMode);tabs.before(nav);
 const style=el('style',`
 #cultureTabs[hidden]{display:none!important}.culture-explorer-nav{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 10px}
 .culture-explorer-nav .button[aria-pressed=true]{background:var(--gold,#dfbc7a);color:#1d292c;border-color:transparent;font-weight:700}
 .culture-templates{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:8px 0 18px}
 .culture-motif-card,.culture-glossary-card,.culture-compare-card{border:1px solid #ffffff24;background:#ffffff06;border-radius:8px;padding:12px;min-width:0}
 .culture-motif-card h4,.culture-glossary-card h4,.culture-compare-card h4{font-size:15px;margin:8px 0;color:var(--gold,#dfbc7a)}
 .culture-motif-card p,.culture-glossary-card p,.culture-compare-card p{font-size:12px;line-height:1.5;overflow-wrap:anywhere}
 .culture-motif-card svg{display:block;width:100%;background:#172729;aspect-ratio:1.5;border-radius:5px}
 .culture-motif-card .button{margin:8px 4px 5px 0}
 .culture-glossary-controls{display:grid;grid-template-columns:2fr 1fr 1fr;gap:9px;margin:8px 0}
 .culture-glossary-controls label{display:grid;gap:4px;font-size:12px}
 .culture-glossary-controls input,.culture-glossary-controls select{min-width:0;width:100%;padding:8px 9px;border:1px solid #ffffff2d;border-radius:5px;background:#18292b;color:#f1e8d5;font:inherit;box-sizing:border-box}
 .culture-glossary-grid,.culture-compare-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;margin:8px 0}
 .culture-compare-grid{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}
 .culture-source-links{display:grid;gap:4px;margin:7px 0;font-size:11px;line-height:1.3}
 .culture-source-links a{overflow-wrap:anywhere}
 .culture-glossary-label{color:var(--gold,#dfbc7a);font-size:11px}
 .culture-compare-choice{display:flex;align-items:center;gap:6px;font-size:12px;margin:9px 0 2px;cursor:pointer}
 .culture-compare-top{border:1px solid #dfbc7a55;border-radius:8px;padding:10px;margin:12px 0;min-width:0}
 .culture-compare-top h3{display:inline-block;margin:0 10px 0 0}
 .culture-guide-status{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0;font-size:12px}
 @media(max-width:660px){.culture-templates,.culture-glossary-grid,.culture-compare-grid,.culture-glossary-controls{grid-template-columns:1fr}}
 `);document.head.append(style);
 function svgPreview(m){const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 300 200');svg.setAttribute('role','img');svg.setAttribute('aria-label',m.title+' yerleşim kılavuzu');const rect=document.createElementNS(NS,'rect');rect.setAttribute('x','2');rect.setAttribute('y','2');rect.setAttribute('width','296');rect.setAttribute('height','196');rect.setAttribute('fill','none');rect.setAttribute('stroke','#f5d8a044');svg.append(rect);
  for(const p of m.paths){const a=document.createElementNS(NS,'polyline');a.setAttribute('points',p.points.map(q=>(q[0]*300).toFixed(2)+','+(q[1]*200).toFixed(2)).join(' '));a.setAttribute('fill','none');a.setAttribute('stroke',GUIDE_ROLE_COLORS[p.role]);a.setAttribute('stroke-width',p.role==='anchor'?'1.5':'1.25');if(p.role!=='anchor')a.setAttribute('stroke-dasharray','4 3');svg.append(a);}return svg;
 }
 function guidePanel(k){
  const panel=el('section',null,'culture-hero'),grid=el('div',null,'culture-templates'),intro=el('p','Özgün şemalar. Altın: yerleşim sınırı · turkuaz: çekiş hattı · açık artı: odak. Şeffaf kılavuz pigmenti, fizik motorunu, baskıyı ve puanı değiştirmez.');
  panel.append(el('h3','Kompozisyon / motif kılavuzları'),intro);
  const active=guideOptions.getActiveGuide?.(),status=el('div',null,'culture-guide-status');
  if(active){status.append(el('span','Etkin: '+(MOTIFS[active.key]?.find(m=>m.id===active.id)?.title||active.id)));const clear=button('Kılavuzu kaldır');clear.addEventListener('click',()=>{guideOptions.clearGuide?.();renderRegion(k);});status.append(clear);}else status.append(el('span','Kılavuz kapalı.'));panel.append(status);
  const can=typeof guideOptions.setGuide==='function'&&(guideOptions.canGuide?.()??true);
  for(const m of MOTIFS[k]||[]){const c=el('article',null,'culture-motif-card');c.append(svgPreview(m),el('h4',m.title),el('p',m.summary),el('p',m.instructions));const b=button(active?.key===k&&active.id===m.id?'Etkin kılavuz':'Teknede göster','button primary');b.disabled=!can||getTheme()!==k; b.addEventListener('click',()=>{if(getTheme()===k&&guideOptions.setGuide?.(k,m.id)!==false){dialog.close();}});c.append(b);if(getTheme()!==k)c.append(el('small','Önce oyun içinden '+REGIONS[k]+' atölyesini seç.','caption'));else if(!can)c.append(el('small','Kılavuz yalnız 3B su görünümünde kullanılabilir.','caption'));c.append(sourceList(m.sources));grid.append(c);}
  panel.append(grid);return panel;
 }
 function renderRegion(k){key=DB.profiles[k]?k:'osmanli';mode='region';navState();const p=DB.profiles[key];for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.region===key));body.replaceChildren();const hero=el('section',null,'culture-hero');hero.append(el('h3',p.title),el('p',p.tradition),el('p','Su / banyo: '+p.bath));body.append(hero,guidePanel(key));const grid=el('div',null,'culture-grid');grid.append(list('Malzeme',p.materials),rows('Alet ve el hareketi',p.tools),list('Desen dili',p.styles),rows('Sanatçılar ve eser referansı',p.artists,true),list('Yapım sırası',p.steps,true),list('İleri geliştirme fikirleri',p.planned));body.append(grid);
  const plan=el('section',null,'culture-hero');plan.append(el('h3','Atölye ve görev referansı'),el('p',p.environment),el('p',p.challenge));body.append(plan);
  const sources=el('section',null,'culture-card');sources.append(el('h3','Kaynaklar · '+DB.updated),sourceList(p.sources));body.append(sources);
 }
 function navState(){regionMode.setAttribute('aria-pressed',String(mode==='region'));glossaryMode.setAttribute('aria-pressed',String(mode==='glossary'));tabs.hidden=mode==='glossary';}
 function cardContent(c,cls='culture-glossary-card'){
  const n=el('article',null,cls);n.append(el('span',REGIONS[c.region]+' · '+CATEGORIES[c.type],'culture-glossary-label'),el('h4',c.term),el('p',c.meaning),el('p','Oyunda: '+c.use),el('p','Sınır: '+c.limit),sourceList(c.sources));return n;
 }
 function renderGlossary(){
  mode='glossary';navState();body.replaceChildren();
  const intro=el('section',null,'culture-hero');intro.append(el('h3','Malzeme, alet, teknik ve desen sözlüğü'),el('p','Altı kültürel bölgenin kaynaklı açıklamalarını arayın. En çok 3 kartı işaretleyip aynı anda anlamlarını, kullanımını, modelin sınırını ve kaynaklarını kıyaslayın.'));body.append(intro);
  const controls=el('div',null,'culture-glossary-controls'),q=el('input');q.type='search';q.id='cultureGlossarySearch';q.placeholder='Örn. kitre, washi, girdap, abrī';q.value=query;
  const wrap=(title,input)=>{const l=el('label',title);l.append(input);return l;};
  const r=el('select'),t=el('select');r.id='cultureGlossaryRegion';t.id='cultureGlossaryType';
  for(const [value,label] of [['all','Tüm bölgeler'],...Object.entries(REGIONS)]){const o=el('option',label);o.value=value;r.append(o);}r.value=regionFilter;
  for(const [value,label] of [['all','Tüm türler'],...Object.entries(CATEGORIES)]){const o=el('option',label);o.value=value;t.append(o);}t.value=typeFilter;
  controls.append(wrap('Ara',q),wrap('Bölge',r),wrap('Tür',t));body.append(controls);
  const comp=el('section',null,'culture-compare-top'),compTitle=el('h3','Karşılaştırma'),clear=button('Seçimi temizle'),compStatus=el('p','', 'caption'),compGrid=el('div',null,'culture-compare-grid');compStatus.setAttribute('aria-live','polite');comp.append(compTitle,clear,compStatus,compGrid);body.append(comp);
  const count=el('p','', 'caption');count.setAttribute('aria-live','polite');const results=el('div',null,'culture-glossary-grid');body.append(count,results);
  function renderCompare(){const cards=compareGlossary([...selected]);compGrid.replaceChildren(...cards.map(c=>cardContent(c,'culture-compare-card')));compStatus.textContent=cards.length===0?'Karşılaştırmak için kartlardan seçim yap.':cards.length===1?'1/3 kart seçildi; kıyaslamak için ikinciyi seç.':cards.length+'/3 kart yan yana karşılaştırılıyor.';clear.disabled=cards.length===0;}
  function redraw(){
   const cards=filterGlossary({query,region:regionFilter,type:typeFilter});results.replaceChildren();count.textContent=cards.length+' terim kartı · '+selected.size+' karşılaştırma seçimi';if(!cards.length)results.append(el('p','Bu filtreyle kart bulunmadı. Başka terim veya filtre dene.'));
   for(const c of cards){const n=cardContent(c),check=el('input'),label=el('label','', 'culture-compare-choice');check.type='checkbox';check.checked=selected.has(c.id);check.disabled=!check.checked&&selected.size>=3;check.addEventListener('change',()=>{if(check.checked){if(selected.size<3)selected.add(c.id);}else selected.delete(c.id);redraw();});label.append(check,el('span','Karşılaştırmaya ekle'));n.append(label);results.append(n);}
   renderCompare();
  }
  q.addEventListener('input',()=>{query=q.value;redraw();});r.addEventListener('change',()=>{regionFilter=r.value;redraw();});t.addEventListener('change',()=>{typeFilter=t.value;redraw();});clear.addEventListener('click',()=>{selected.clear();redraw();});redraw();
 }
 keys.forEach(k=>{const b=button(DB.profiles[k].title.split(' / ')[0]);b.dataset.region=k;b.addEventListener('click',()=>renderRegion(k));tabs.append(b);});
 regionMode.addEventListener('click',()=>renderRegion(key));glossaryMode.addEventListener('click',renderGlossary);
 document.getElementById('cultureBtn').addEventListener('click',()=>{renderRegion(getTheme());dialog.showModal();});document.getElementById('closeCulture').addEventListener('click',()=>dialog.close());
}
