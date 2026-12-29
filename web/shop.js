// Original in-game market; all prices are fictional workshop points.
export const MARKET_CATEGORIES=[
 {id:'brush',name:'Fırçalar',icon:'✦'},{id:'pigment',name:'Boyalar',icon:'●'},
 {id:'needle',name:'Biz ve uçlar',icon:'⌁'},{id:'comb',name:'Taraklar',icon:'╫'},{id:'tray',name:'Tekneler',icon:'▱'},{id:'paper',name:'Kâğıtlar',icon:'▧'}
];
export const MARKET=[
 {id:'brush-basic',category:'brush',name:'Çırak fırçası',tier:0,price:0,icon:'✦',detail:'7 damla · doğal geniş dağılım',effect:{drops:7,scatter:1.7,jitter:1,shape:'round',size:1}},
 {id:'brush-rose',category:'brush',name:'Gül Dalı & At Kılı',tier:1,price:48,icon:'✦',detail:'9 damla · daha düzenli serpme',effect:{drops:9,scatter:1.38,jitter:.72,shape:'round',size:.92}},
 {id:'brush-master',category:'brush',name:'İpek Yolu Usta Fırçası',tier:2,price:112,icon:'✦',detail:'12 ince damla · hassas serpme',effect:{drops:12,scatter:1.18,jitter:.42,shape:'round',size:.7}},
 {id:'brush-fan',category:'brush',name:'Yelpaze Fırçası',tier:1,price:65,icon:'✦',detail:'16 ince damla · yatay yelpaze dağılımı',effect:{drops:16,scatter:2.2,jitter:.52,shape:'fan',size:.62}},
 {id:'brush-sumi',category:'brush',name:'Sumi İnce Uç Fırçası',tier:2,price:98,icon:'✦',detail:'3 yoğun damla · dar uç, kontrollü iz',effect:{drops:3,scatter:.42,jitter:.22,shape:'point',size:1.45}},
 {id:'pigment-basic',category:'pigment',name:'Atölye boyası',tier:0,price:0,icon:'●',detail:'Standart yayılma · ücretsiz pratik',effect:{spread:1,opacity:1,affinity:1,softness:.15,grain:1,density:1}},
 {id:'pigment-mineral',category:'pigment',name:'Özenle öğütülmüş pigment',tier:1,price:28,pack:40,icon:'●',detail:'40 uygulama · %8 geniş yayılma',effect:{spread:1.08,opacity:.96,affinity:.65,softness:.07,grain:1.6,density:1.12}},
 {id:'pigment-master',category:'pigment',name:'Mücevher Pigmentleri',tier:2,price:57,pack:70,icon:'●',detail:'70 uygulama · %16 geniş yayılma',effect:{spread:1.16,opacity:.98,affinity:.8,softness:.10,grain:.55,density:.95}},
 {id:'pigment-wash',category:'pigment',name:'Şeffaf Mürekkep',tier:1,price:34,pack:45,icon:'●',detail:'45 uygulama · şeffaf, geniş ve kolay iç içe karışır',effect:{spread:1.38,opacity:.60,affinity:1.55,softness:.85,grain:.35,density:.68}},
 {id:'pigment-earth',category:'pigment',name:'Yoğun Toprak Pigmenti',tier:2,price:48,pack:35,icon:'●',detail:'35 uygulama · yoğun, granüllü, ağır ve dar yayılım',effect:{spread:.74,opacity:1,affinity:.35,softness:.02,grain:2.4,density:1.65}},
 {id:'needle-basic',category:'needle',name:'Çubuk biz',tier:0,price:0,icon:'⌁',detail:'Standart iz genişliği',effect:{tip:1}},
 {id:'needle-steel',category:'needle',name:'Çelik Hatip Biz',tier:1,price:36,icon:'⌁',detail:'%25 daha dar temas izi',effect:{tip:.75}},
 {id:'needle-fine',category:'needle',name:'Kuyumcu İğnesi',tier:2,price:82,icon:'⌁',detail:'%45 daha dar temas izi',effect:{tip:.55}},
 {id:'needle-wide',category:'needle',name:'Geniş ahşap biz',tier:1,price:42,icon:'✦',detail:'Geniş temas, yumuşak ve kalın iz',effect:{tip:1.55}},
 {id:'needle-micro',category:'needle',name:'Mikro metal biz',tier:2,price:96,icon:'✦',detail:'Çok ince detay, kontrollü keskin iz',effect:{tip:.33}},
 {id:'comb-basic',category:'comb',name:'Çırak Tarağı',tier:0,price:0,icon:'╫',detail:'7 diş · dengeli klasik tarama',effect:{teeth:7,spacing:.39,tip:.17,drag:1,stagger:0}},
 {id:'comb-fine',category:'comb',name:'Usta İnce Tarak',tier:1,price:75,icon:'╫',detail:'19 ince diş · sık, hassas tarama',effect:{teeth:19,spacing:.18,tip:.075,drag:.86,stagger:0}},
 {id:'comb-wide',category:'comb',name:'Geniş Gelgit Tarağı',tier:1,price:58,icon:'╫',detail:'5 kalın diş · derin ve geniş dalga',effect:{teeth:5,spacing:.78,tip:.28,drag:1.25,stagger:0}},
 {id:'comb-double',category:'comb',name:'Çift Sıra Tarak',tier:2,price:124,icon:'╫',detail:'15 şaşırtmalı diş · örgü desen',effect:{teeth:15,spacing:.23,tip:.11,drag:1.15,stagger:.26}},
 {id:'comb-wave',category:'comb',name:'Kavisli Arabesk Tarak',tier:2,price:145,icon:'╫',detail:'11 diş · kavisli, ritmik çekiş',effect:{teeth:11,spacing:.39,tip:.14,drag:1.10,stagger:.45}},
 {id:'comb-crescent',category:'comb',name:'Hilal Tarağı',tier:1,price:85,icon:'☾',detail:'9 diş · kıvrımlı hilal izi',effect:{teeth:9,spacing:.48,tip:.15,drag:1.06,stagger:0,curve:.75}},
 {id:'comb-scallop',category:'comb',name:'Sümbül Dalga Tarağı',tier:2,price:120,icon:'✿',detail:'13 diş · dalgalı çiçek ritmi',effect:{teeth:13,spacing:.28,tip:.12,drag:.96,stagger:0,wave:.46}},
 {id:'comb-spaced',category:'comb',name:'Dörtlü Geniş Desen Tarağı',tier:1,price:55,icon:'╫',detail:'4 geniş diş · kalın paralel damar',effect:{teeth:4,spacing:1.18,tip:.33,drag:1.3,stagger:0}},
 {id:'tray-basic',category:'tray',name:'Çırak teknesi',tier:0,price:0,icon:'▱',detail:'45 × 30 cm · orta boy, standart dalga',effect:{wave:1,rim:null,scale:1,cm:[45,30]}},
 {id:'tray-brass',category:'tray',name:'Pirinç Atölye Teknesi',tier:1,price:95,icon:'▱',detail:'54 × 36 cm · geniş tekne, pirinç çerçeve',effect:{wave:.83,rim:'#efd197',scale:1.2,cm:[54,36]}},
 {id:'tray-silver',category:'tray',name:'Gümüş Usta Teknesi',tier:2,price:180,icon:'▱',detail:'60 × 40 cm · en geniş, daha sönük dalga',effect:{wave:.66,rim:'#c8d4d7',scale:4/3,cm:[60,40]}},
 {id:'tray-pocket',category:'tray',name:'Mini Deneme Teknesi',tier:1,price:32,icon:'▱',detail:'30 × 20 cm · küçük alanda güçlü tepki',effect:{wave:1.18,rim:'#bd8d69',scale:2/3,cm:[30,20]}},
 {id:'tray-compact',category:'tray',name:'Seyahat Teknesi',tier:1,price:58,icon:'▱',detail:'36 × 24 cm · kompakt, canlı dalga',effect:{wave:1.09,rim:'#9db5b4',scale:.8,cm:[36,24]}},
 {id:'paper-basic',category:'paper',name:'Çırak kâğıdı',tier:0,price:0,icon:'▧',detail:'Standart renk tutma · ücretsiz pratik',effect:{retention:.94,tone:'#f4eddf',fiber:.7,bleed:.03}},
 {id:'paper-cotton',category:'paper',name:'Pamuk Lifli Kâğıt',tier:1,price:24,pack:6,icon:'▧',detail:'6 yaprak · daha canlı aktarım',effect:{retention:.98,tone:'#f7f1e6',fiber:1.25,bleed:.055}},
 {id:'paper-washi',category:'paper',name:'El Yapımı Usta Kâğıdı',tier:2,price:54,pack:10,icon:'▧',detail:'10 yaprak · tam renk tutma',effect:{retention:1,tone:'#f8f4ec',fiber:.4,bleed:0}},
 {id:'paper-kraft',category:'paper',name:'Doğal Lifli Kraft',tier:1,price:18,pack:8,icon:'▧',detail:'8 yaprak · sıcak ton, kaba lif ve düşük tutma',effect:{retention:.85,tone:'#d7b889',fiber:1.9,bleed:.085}},
 {id:'paper-satin',category:'paper',name:'İpek Dokulu Saten Kâğıt',tier:2,price:62,pack:8,icon:'▧',detail:'8 yaprak · düzgün yüzey, yüksek kontrast, az yayılma',effect:{retention:.995,tone:'#fff9ed',fiber:.16,bleed:.012}}
];
const products=Object.assign(Object.create(null),Object.fromEntries(MARKET.map(p=>[p.id,p])));
const basic=category=>products[category+'-basic'];
export const productById=id=>products[id]||null;
export function normalizeMarket(raw={},legacyTray=false,legacyTool=false){
 const inventory={},equipped={};
 for(const p of MARKET){
   if(!p.price)continue;
   const q=Number(raw?.inventory?.[p.id]);inventory[p.id]=Number.isFinite(q)?Math.max(0,Math.min(99999,Math.floor(q))):0;
   if(!p.pack)inventory[p.id]=Math.min(1,inventory[p.id]);
 }
 if(legacyTray)inventory['tray-brass']=1;if(legacyTool)inventory['comb-fine']=1;
 for(const c of MARKET_CATEGORIES){const id=raw?.equipped?.[c.id],p=products[id];equipped[c.id]=p?.category===c.id&&(!p.price||inventory[id]>0)?id:c.id+'-basic';}
 if(legacyTray&&!raw?.equipped?.tray)equipped.tray='tray-brass';if(legacyTool&&!raw?.equipped?.comb)equipped.comb='comb-fine';
 return {inventory,equipped};
}
export function marketStock(state,id){const p=products[id];return !p?0:p.price?(state.market.inventory[id]||0):Infinity;}
export function activeProduct(state,category){
 const p=products[state.market.equipped[category]];
 return p?.category===category&&marketStock(state,p.id)>0?p:basic(category);
}
export function marketUnlock(state,p){if(!p||p.tier<2||marketStock(state,p.id)>0)return true;return (Number(state.mastery?.xp)||0)>=220||(Number(state.completed)||0)>=3;}
export function buyProduct(state,id){
 const p=products[id];if(!p||p.price===0)return {ok:false,reason:'Bu başlangıç malzemesi zaten ücretsiz.'};
 const current=marketStock(state,id);
 if(!marketUnlock(state,p))return {ok:false,reason:'Usta malzemesi: Kalfa rütbesi (220 XP) veya 3 sipariş ile açılır.'};
 if(!p.pack&&current)return {ok:false,reason:'Bu ürün çantanda zaten var.'};
 if(!Number.isFinite(state.coins)||state.coins<p.price)return {ok:false,reason:'Yeterli atölye puanın yok.'};
 if(current+(p.pack||1)>99999)return {ok:false,reason:'Stok sınırına ulaştın.'};
 state.coins-=p.price;state.market.inventory[id]=current+(p.pack||1);state.market.equipped[p.category]=id;
 return {ok:true,reason:p.name+' alındı ve seçildi.'};
}
export function equipProduct(state,id){const p=products[id];if(!p||marketStock(state,id)<=0)return {ok:false,reason:'Önce ürünü satın al.'};state.market.equipped[p.category]=id;return {ok:true,reason:p.name+' seçildi.'};}
export function consumeProduct(state,category){
 const p=activeProduct(state,category);
 if(p?.pack){state.market.inventory[p.id]--;if(state.market.inventory[p.id]===0)state.market.equipped[category]=basic(category).id;}
 return p;
}
export function printPixels(pixels,paper,width=0){
 const out=new Uint8ClampedArray(pixels);
 const r=paper.effect.retention, tone=paper.effect.tone.match(/[0-9a-f]{2}/gi).map(s=>parseInt(s,16));
 const structured=width>0&&pixels.length>=width*4,bleed=paper.effect.bleed??0,fiber=paper.effect.fiber??0;
 for(let i=0;i<out.length;i+=4){const n=i/4,x=structured?n%width:0,y=structured?Math.floor(n/width):0;const tex=structured?(Math.sin(x*.55+y*.09)+Math.cos(y*1.23+x*.035))*.75*fiber:0;for(let c=0;c<3;c++){let ink=pixels[i+c];if(structured&&bleed>0&&x>0&&x<width-1&&i>=width*4&&i+width*4<pixels.length)ink=ink*(1-bleed)+(pixels[i-4+c]+pixels[i+4+c]+pixels[i-width*4+c]+pixels[i+width*4+c])*.25*bleed;out[i+c]=Math.round(ink*r+tone[c]*(1-r)+tex);}}
 return out;
}
