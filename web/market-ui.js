import { MARKET,MARKET_CATEGORIES,marketStock,activeProduct,buyProduct,equipProduct,marketUnlock } from './shop.js';
function productArt(p){
 const base=['#998563','#7da99e','#cba96a'][p.tier], shine=['#d5c6a3','#c5e8d6','#f8d88c'][p.tier], dark=['#67543e','#446f68','#846238'][p.tier];
 let shape='';
 if(p.category==='brush')shape='<g transform="rotate(-16 94 47)"><path d="M20 43 Q16 47 20 51 L124 51 L124 43 Z" fill="'+base+'"/><path d="M25 45H119" stroke="'+shine+'" stroke-width="2"/><rect x="118" y="41" width="15" height="12" rx="2" fill="#bba97e"/><path d="M132 41 Q151 '+(p.tier===2?29:33)+' 166 '+(p.tier===2?20:34)+' Q176 47 166 '+(p.tier===2?74:60)+' Q153 55 132 53Z" fill="'+shine+'"/><path d="M134 44 L166 36 M134 47 L170 46 M134 50 L166 58" stroke="'+dark+'" stroke-width="1.4"/></g>';
 if(p.category==='brush'&&p.effect.shape==='fan')shape='<g transform="rotate(-16 94 47)"><rect x="18" y="43" width="115" height="8" rx="4" fill="'+base+'"/><rect x="118" y="40" width="16" height="14" rx="2" fill="#bba97e"/><path d="M134 40 Q151 22 175 14 Q183 47 175 80 Q151 64 134 54Z" fill="'+shine+'" stroke="'+dark+'"/><path d="M135 45 L175 20 M135 47 L179 47 M135 51 L175 74" stroke="'+dark+'" stroke-width="1.4"/></g>';
 if(p.category==='brush'&&p.effect.shape==='point')shape='<g transform="rotate(-16 94 47)"><rect x="15" y="43" width="122" height="8" rx="4" fill="'+base+'"/><path d="M132 42 Q155 39 180 47 Q155 55 132 52Z" fill="#4d3328" stroke="'+shine+'" stroke-width="1.5"/><path d="M137 46 L177 47" stroke="'+shine+'" stroke-width=".8"/></g>';
 if(p.category==='pigment')shape='<ellipse cx="96" cy="77" rx="46" ry="6" fill="#091313" opacity=".4"/><path d="M56 27 Q48 49 53 69 Q95 85 137 69 Q142 49 134 27" fill="'+base+'" stroke="'+shine+'" stroke-width="2"/><ellipse cx="95" cy="28" rx="40" ry="12" fill="#263b3a" stroke="'+shine+'" stroke-width="2"/><ellipse cx="95" cy="29" rx="34" ry="8" fill="'+['#6a484e','#197f78','#853c76'][p.tier]+'"/><path d="M75 44 Q62 54 70 61" fill="none" stroke="'+shine+'" stroke-width="3" opacity=".65"/><rect x="76" y="43" width="39" height="20" rx="4" fill="#eadbbb"/><path d="M84 50H107 M84 55H102" stroke="'+dark+'" stroke-width="2"/>';
 if(p.category==='needle')shape='<g transform="rotate(-15 94 47)"><rect x="19" y="41" width="91" height="13" rx="6.5" fill="'+base+'"/><path d="M25 44H100" stroke="'+shine+'" stroke-width="2"/><rect x="102" y="39" width="14" height="16" rx="3" fill="'+dark+'"/><path d="M116 47 L174 47" stroke="'+shine+'" stroke-width="'+(3-p.tier*.7)+'" stroke-linecap="round"/><path d="M174 47 L180 46" stroke="#f0e9d7" stroke-width="1"/></g>';
 if(p.category==='comb'){const n=p.effect.teeth;shape='<rect x="35" y="24" width="120" height="18" rx="5" fill="'+base+'" stroke="'+shine+'" stroke-width="2"/>';for(let i=0;i<n;i++){const x=39+i*112/Math.max(1,n-1);shape+='<path d="M'+x+' 41 L'+(x+(i%2?p.effect.stagger*5:0))+' 70" stroke="'+shine+'" stroke-width="'+Math.max(1.2,p.effect.tip*10)+'"/>';}}
 if(p.category==='tray')shape='<path d="M31 30 L144 24 L173 54 L54 74Z" fill="'+dark+'" stroke="'+shine+'" stroke-width="4"/><path d="M42 32 L141 28 L161 52 L57 65Z" fill="#314e50"/><path d="M48 35 Q78 38 95 43T153 47 M61 57 Q98 46 118 53T155 53" stroke="#6eafad" fill="none" stroke-width="2"/><path d="M31 30 L31 38 L54 80 L173 59 L173 54" fill="none" stroke="'+base+'" stroke-width="4"/>';
 if(p.category==='paper')shape='<g transform="rotate(-9 95 48)"><path d="M49 19L135 19L144 71L54 75Z" fill="'+base+'" opacity=".55"/><path d="M45 14L132 14L140 67L50 71Z" fill="#f0ddad"/><path d="M48 17L130 17L135 63L53 66Z" fill="#f8f2df"/><path d="M59 31Q83 15 111 32T128 47Q102 29 83 43T63 55" stroke="'+base+'" stroke-width="2" fill="none" opacity=".8"/></g>';
 if(p.category==='tray'){const s=.56+.32*(p.effect.scale??1);shape='<g transform="translate(95 43) scale('+s+') translate(-95 -43)">'+shape+'</g>';}
 if(p.category==='paper'){shape=shape.replace('#f8f2df',p.effect.tone||'#f8f2df');}
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 190 86');svg.setAttribute('aria-hidden','true');svg.classList.add('market-art');svg.innerHTML='<ellipse cx="95" cy="73" rx="72" ry="5" fill="#071516" opacity=".25"/>'+shape;return svg;
}
export function mountMarket(state,onChange){
 const $=id=>document.getElementById(id);
 let filter='brush';
 const tiers=['Çırak','Kalfa','Usta'];
 function text(tag,value,cls){const el=document.createElement(tag);el.textContent=value;if(cls)el.className=cls;return el;}
 function render(){
  $('marketBalance').textContent=state.coins;
  $('marketTabs').replaceChildren();
  for(const category of MARKET_CATEGORIES){
   const tab=text('button',category.icon+' '+category.name,'market-tab'+(filter===category.id?' selected':''));
   tab.type='button';tab.setAttribute('aria-pressed',String(filter===category.id));tab.addEventListener('click',()=>{filter=category.id;render();});$('marketTabs').append(tab);
  }
  $('marketGrid').replaceChildren();
  for(const product of MARKET.filter(p=>p.category===filter)){
   const q=marketStock(state,product.id),selected=activeProduct(state,filter).id===product.id,
      card=document.createElement('article');card.className='market-card tier-'+product.tier;
   const hero=document.createElement('div');hero.className='market-hero';hero.append(productArt(product),text('span',tiers[product.tier],'market-tier'));card.append(hero);
   card.append(text('h3',product.name),text('p',product.detail,'market-detail'));
   const stock=product.price===0?'Sınırsız':q?(product.pack?q+' adet stokta':'Çantanda'):'Henüz yok';
   card.append(text('p',selected?'✓ Seçili · '+stock:stock,'market-stock'));if(!marketUnlock(state,product))card.append(text('p','🔒 Kalfa · 220 XP veya 3 sipariş','market-lock'));
   const actions=document.createElement('div');actions.className='market-action';
   if(product.price&&(product.pack||!q)){
    const buy=text('button',(q?'Stok ekle':'Satın al')+' · '+product.price+' puan','button primary');buy.type='button';buy.disabled=state.coins<product.price||!marketUnlock(state,product);buy.addEventListener('click',()=>{const result=buyProduct(state,product.id);if(result.ok){if(product.id==='tray-brass')state.trayLevel=1;if(product.id==='comb-fine')state.toolLevel=1;onChange(product);}render();$('marketFeedback').textContent=result.reason;});actions.append(buy);
   }
   if(q>0){
    const equip=text('button',selected?'Kullanılıyor':'Seç','button subtle');equip.type='button';equip.disabled=selected;equip.addEventListener('click',()=>{const result=equipProduct(state,product.id);if(result.ok)onChange(product);render();$('marketFeedback').textContent=result.reason;});actions.append(equip);
   }
   card.append(actions);$('marketGrid').append(card);
  }
 }
 function open(){filter='brush';$('marketFeedback').textContent='Başlangıç malzemeleri ücretsiz. Usta araçları 220 XP veya 3 siparişle açılır; mevcut çanta korunur.';render();$('marketDialog').showModal();}
 $('shopBtn').addEventListener('click',open);$('closeMarket').addEventListener('click',()=>$('marketDialog').close());
 return {open,render};
}
