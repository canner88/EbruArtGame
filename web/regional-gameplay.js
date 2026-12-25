// Actual culture-specific game actions. All input/ops use logical 960×640 coordinates.
// Simulation adaptations, not historical prescriptions or material chemistry.
const W=960,H=640,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),validColor=c=>/^#[0-9a-f]{6}$/i.test(c||'');
const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=W&&p.y>=0&&p.y<=H;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),center={x:W/2,y:H/2};
const dark=c=>{if(!validColor(c))return false;const n=parseInt(c.slice(1),16);return(.2126*(n>>16)+.7152*(n>>8&255)+.0722*(n&255))<122;};
const shade=(c,base,a)=>{const A=parseInt(c.slice(1),16),B=parseInt(base.slice(1),16);return '#'+[16,8,0].map(s=>Math.round((A>>s&255)*a+(B>>s&255)*(1-a)).toString(16).padStart(2,'0')).join('');};
const bath=(kitre,od,mix,fluidity,eddy,tension,wave)=>({kitre,od,mix,physics:{fluidity,eddy,tension,wave}});
const param=(label,initial,description)=>({label,initial,description});
const action=(id,title,tool,gesture,description,p)=>({id,title,tool,gesture,description,param:p});
export const REGIONAL_GAMEPLAY={
 osmanli:{id:'osmanli-hatip',name:'Hatip ve çiçek atölyesi',subtitle:'Aynı merkezde renk katmanları; bizle taç çekişi.',history:'Hatip ve çiçek ebrusu tekniğinden esin. Oyuncu kendi halka katmanlarını ve yapraklarını elle oluşturur.',bath:bath(.71,.46,.13,.29,.35,.76,.32),base:2,actions:[
 action('hatip','Hatip katmanı','drop','click','Aynı noktaya farklı renk seçip yeniden dokun. Her temas, daha küçük pigment halkasını fizik motoruna uygular.',param('Katman daralması',38,'Yüksek değer: sonraki halka daha küçük.')),
 action('petal','Taç ve yaprak çekişi','needle','drag','Katman merkezinden dört ayrı yöne ince biz hareketi yap; yön ve mesafe gerçek akışı değiştirir.',param('İnce uç etkisi',45,'Yüksek değer: daha belirgin ve geniş çekiş.'))],source:[['UNESCO – Ebru','https://ich.unesco.org/en/RL/ebru-turkish-art-of-marbling-00644'],['Sevim Sürücü – Karanfil demonstrasyonu','https://www.youtube.com/watch?v=_06t4Smlk48']]},
 iran:{id:'iran-abri',name:'Abrī bulut ve albüm bordürü',subtitle:'Sakin ton geçişi, geniş bulut ve çevrede damar.',history:'İran mermerli albüm bordürlerinden esin. Ortadaki yazı alanını koruma bir oyun kompozisyon kuralıdır; tarihî tek reçete iddiası yok.',bath:bath(.62,.39,.45,.43,.34,.61,.24),base:2,actions:[
 action('cloud','Bulut harekâtı','needle','drag','Pigmentleri geniş, yumuşak ve düşük kuvvetli akışla sürükle.',param('Bulut genişliği',64,'Yüksek değer: daha geniş ama nazik yüzey etkisi.')),
 action('border','Bordür damarı','needle','drag','Teknenin çevre bandında kal. İnce uzun akışlar merkez boşluğu için sınırlandırılır.',param('Damar genişliği',35,'Yüksek değer: çevre damarı biraz genişler.'))],source:[['Met – Marbled album folio','https://www.metmuseum.org/art/collection/search/827568'],['NIT – Abrī araştırması','https://www.nit-istanbul.org/projects/the-art-of-abri-paper-marbling-in-the-early-modern-islamic-world']]},
 cin:{id:'cin-murekkep',name:'Sisli dağ-su deney atölyesi',subtitle:'Sulandırılmış tonlar ve negatif boşluk koridoru.',history:'Mürekkep yıkama, dağ-su kompozisyonu ve suyla dokulama esini. Çin mürekkep resminin bütünü tarihî ebru değildir; bu sıvı üstü oyun uyarlamasıdır.',bath:bath(.24,.47,.62,.66,.44,.39,.38),base:2,actions:[
 action('inkwash','Tonlu mürekkep','spray','click','Yoğunluk ayarıyla aynı pigmentin farklı açık-koyu tonlarını yüzeye ekle. Alt yarıda koyu ve açık ada oluştur.',param('Sulandırma',45,'Yüksek değer: daha açık ve şeffaf pigment.')),
 action('negative-air','Sis akışı','needle','drag','Alt yarıda geniş yumuşak yönlendirme; üst yarı negatif boşluk için ayrılır.',param('Sis kuvveti',40,'Yüksek değer: daha geniş ve hızlı yumuşak akış.'))],source:[['Met – Ink wash kompozisyonu','https://www.metmuseum.org/art/collection/search/40087'],['Hong Kong Museum of Art – Ink Explorations','https://hk.art.museum/artportal/artist/donations/WT13_Catalogue_Ink-Explorations-2014.pdf#page=8']]},
 japon:{id:'japon-sumi',name:'Suminagashi halka atölyesi',subtitle:'Mürekkep ve renksiz model halkası, hafif esinti.',history:'Suminagashi iki fırçayla sıra sıra mürekkep ve dağıtıcı temasından esin. Dağıtıcı burada pigmenti iten açık bazlı oyun modelidir; kimyasal deney değildir.',bath:bath(.06,.35,.12,.78,.20,.68,.19),base:2,actions:[
 action('sumi','Sumi halkası','drop','click','Koyu pigmenti ilk merkeze ve takip eden halkaya sırayla bırak.',param('Halka çapı',50,'Yüksek değer: daha geniş mürekkep halkası.')),
 action('dispersant-ring','Renksiz halka','dispersant','click','Aynı merkezde mürekkebi iten yüzey modelini uygula; boya tüketilmez.',param('Renksiz halka çapı',52,'Yüksek değer: daha geniş itme alanı.')),
 action('air','Nazik yelpaze esintisi','needle','drag','Suya boya eklemeden hafif, geniş hava benzeri akış uygula.',param('Esinti',28,'Yüksek değer: daha geniş ve güçlü akış.'))],source:[['Carle Museum – Paper marbling / alternating ink and soap','https://carlemuseum.org/museum-at-home/making-art/paper-marbling-adults'],['JAANUS – Suminagashi','https://projects.mcah.columbia.edu/jaanus/node/934']]},
 hint:{id:'hint-reserve',name:'Deccan rezerv ve damar atölyesi',subtitle:'Seçilen figür alanı, çift damar taraması, baskıda rezerv.',history:'Deccan mermerli kitap/figür sanatında seçilmiş alanların korunmasından esin. Rezerv oyunda kâğıt aktarımı üzerine uygulanan özgün yaprak benzeri kesit modelidir; gerçek kesme kimyası değildir.',bath:bath(.58,.60,.34,.49,.57,.54,.51),base:2,actions:[
 action('reserve','Rezerv maske yerleştir','drop','click','Tekne üzerinde rezervin merkezini seç. Baskı sırasında bu alan kağıt tonu ile korunur; suyun pigmenti silinmez.',param('Rezerv çapı',50,'Yüksek değer: daha geniş korunan yaprak alanı.')),
 action('vein','Çift mineral damar','comb','drag','Bir hareketten farklı kalınlıklardaki iki-üç dar komşu damar akışı üret.',param('Damar aralığı',56,'Yüksek değer: paralel damarlar daha ayrık.'))],source:[['Met – Marbled horse','https://www.metmuseum.org/art/collection/search/450538'],['Met – Marbled Elephant','https://www.metmuseum.org/art/collection/search/825641'],['Met – Art of Marbled Paper','https://www.metmuseum.org/ko/perspectives/marbled-paper']]},
 arabic:{id:'arabic-rosette',name:'Özgün arabesk rozet atölyesi',subtitle:'Aynalı pigment ve ışınsal hareket tekrarları.',history:'Arap geometrik bezeme dili ve çağdaş anlatı ebrusundan esinlenen özgün oyun sentezi. Bağımsız tarihî Arap ebru geleneği veya otomatik hat yazısı iddiası yok.',bath:bath(.52,.57,.38,.55,.67,.46,.48),base:2,actions:[
 action('mirror','Aynalı pigment','drop','click','Seçtiğin pigment, karşı simetrik noktaya ikinci gerçek temas olarak uygulanır; bir boya birimi tüketir.',param('Ayna uzaklığı',60,'Yüksek değer: karşılıklı lekelerin çapı daha geniş.')),
 action('rosette','Işınsal rozet hareketi','needle','drag','Merkeze yakın bir biz çekişini 4, 6 veya 8 dönel kolda gerçek akışa çoğalt.',{label:'Simetri sektörü',initial:6,description:'4, 6 veya 8 sektörden birini seç.',options:[4,6,8]})],source:[['Met – Art of Marbled Paper','https://www.metmuseum.org/ko/perspectives/marbled-paper'],['Met – Geometric Patterns in Islamic Art','https://www.metmuseum.org/de/essays/geometric-patterns-in-islamic-art'],['Garip Ay – Rumi Stories (çağdaş esin)','https://www.youtube.com/watch?v=IeWE-pPbUFM']]}
,
 italya:{id:'italya-cam',name:'Venedik cam ve cilt düşü',subtitle:'Işık geçiren renk adaları ve kıvrımlı akış şeritleri.',history:'Özgün, kurgusal ülke-esinli stüdyo. Venedik camının saydam renk duygusu ve kitap cildinin ritminden yola çıkar; tarihî İtalyan ebru geleneği iddiası yok.',fiction:true,bath:bath(.39,.56,.67,.68,.43,.32,.43),base:2,actions:[
 action('glass','Saydam renk camı','drop','click','Seçtiğin pigmenti düşük opaklıkla tekneye bırak; diğer renklerin izleri kalsın.',param('Saydamlık',68,'Yüksek değer: daha saydam pigment katmanı.')),
 action('spiral-lane','Spiral şerit','needle','drag','Kıvrımlı şerit gibi geniş bir akış ve ona eşlik eden dar kenar akışı oluştur.',param('Kıvrım',54,'Yüksek değer: şeridin kıvrılması ve kenar daralması artar.'))],source:[]},
 meksika:{id:'meksika-festival',name:'Renk festivali düşü',subtitle:'Canlı pigment yelpazesi ve ritmik renk karşılaşmaları.',history:'Kurgusal oyun stili. Alebrije renk enerjisi ve kutlama ritminden esinlenen özgün kompozisyon; nesilden nesile aktarılmış tarihî Meksika ebrusu olduğu söylenmez.',fiction:true,bath:bath(.36,.76,.52,.73,.74,.38,.70),base:2,actions:[
 action('festival-fan','Festival renk yelpazesi','spray','click','Yön açına göre beş gerçek pigment damlası bir yay halinde saçılır; tek boya yükü tüketir.',param('Yelpaze açıklığı',78,'Yüksek değer: renk yayı ve damla aralığı genişler.')),
 action('festival-rhythm','Ritmik karşılaşma','needle','drag','Ritmik zikzak yönünde karşılıklı küçük akış darbeleri ile pigment kümelerini hareket ettir.',param('Ritim kuvveti',60,'Yüksek değer: aralıklı darbeler kuvvetlenir.'))],source:[]},
 afrika:{id:'afrika-toprak-ritim',name:'Toprak ve ritim atölyesi',subtitle:'Batı Afrika dokuma geometrisi, mineral renk düğümleri ve bant ritmi.',history:'Afrika çok sayıda farklı kültürü barındıran bir kıtadır. Bu özgün kurgusal stüdyo, Batı Afrika dokuma geometrisi ve kente renk ritminden genel esin alır; tüm kıtanın sanatı ya da tarihî ebru geleneği olarak sunulmaz.',fiction:true,bath:bath(.64,.44,.21,.36,.41,.69,.29),base:2,actions:[
 action('weave-knot','Dokuma renk düğümü','drop','click','Seçili pigmenti yakın ızgara düğümüne hizalayıp dört küçük ortogonal renk odağına bırak.',param('Düğüm aralığı',48,'Yüksek değer: renk düğümleri birbirinden daha uzak.')),
 action('weave-band','Dokuma bant ritmi','comb','drag','Yatay veya dikey baskın harekete hizalanan ince paralel renk bantları oluştur.',param('Bant aralığı',52,'Yüksek değer: paralel bantlar daha ayrık.'))],source:[]},
 amerika:{id:'amerika-gesture',name:'Renk hareketi ve soyut akış düşü',subtitle:'Özgün damla izi, enerjik hareket ve geniş parlak akış.',history:'Kurgusal çağdaş oyun atölyesi. Soyut ekspresyonist el hareketi ve akışkan boya estetiğinden genel esin; herhangi bir sanatçıya ait eser taklit edilmez ve tarihî ABD ebrusu iddia edilmez.',fiction:true,bath:bath(.19,.71,.77,.85,.81,.27,.78),base:2,actions:[
 action('dripline','Hareketli boya izleri','spray','drag','Fare hareketi boyunca değişen boyutta üç pigment teması yarat; tek yük tüketir.',param('Damla ritmi',65,'Yüksek değer: damlalar geniş ve değişken biçimlerde bırakılır.')),
 action('neon-pour','Parlak akış dökümü','needle','drag','Geniş renk akışı ile dar kıvrım girdabını beraber hareket ettir; boya eklemez.',param('Akış enerjisi',72,'Yüksek değer: geniş yüzey akışı ve kıvrım kuvveti artar.'))],source:[]}
};
export const regionalProfile=key=>REGIONAL_GAMEPLAY[key]||null;
const polar=(pt,a)=>({x:center.x+(pt.x-center.x)*Math.cos(a)-(pt.y-center.y)*Math.sin(a),y:center.y+(pt.x-center.x)*Math.sin(a)+(pt.y-center.y)*Math.cos(a)});
const cross=(a,b,q=1)=>{const d=dist(a,b)||1;return {x:-(a.y-b.y)/d*q,y:(a.x-b.x)/d*q};};
const outer=p=>p.x<240||p.x>720||p.y<155||p.y>485;
export function planRegionalAction(key,actionId,input,state){
 const profile=regionalProfile(key),a=profile?.actions.find(x=>x.id===actionId);
 const fail=reason=>({ok:false,action:actionId,reason,ops:[],consumePigment:false});
 if(!profile||!a||!state?.active||!validPoint(input))return fail('Geçerli ve etkin bölge aracı gerekli.');
 const x=input.x,y=input.y,p={x,y},previous=validPoint(input.previous)?input.previous:null,d=previous?dist(p,previous):0,r=clamp(Number(input.radius)||45,5,140),s=clamp(Number(input.strength)||.55,.05,1),pressure=clamp(Number(input.pressure)||.85,.1,1);
 const opts=a.param,raw=state.parameters?.[actionId]??opts.initial,param=opts.options?opts.options.includes(raw)?raw:opts.initial:clamp(Number(raw)||0,0,100),q=opts.options?1:param/100;
 const color=validColor(input.color)?input.color:'#233b5d',base=validColor(input.baseColor)?input.baseColor:'#ece5d3';
 const ops=[],event={type:'regional-action',theme:key,action:actionId,x,y,color,distance:0,param};
 const deposit=(xx,yy,rr,c,paint=true,extra={})=>{if(validPoint({x:xx,y:yy}))ops.push({type:'deposit',x:xx,y:yy,r:clamp(rr,2,145),color:c,consumePigment:paint,profile:extra});};
 const flow=(xx,yy,dx,dy,rr,radial=0,swirl=0)=>{if(validPoint({x:xx,y:yy}))ops.push({type:'flow',x:xx,y:yy,dx:clamp(dx,-110,110),dy:clamp(dy,-110,110),r:clamp(rr,3,155),radial,swirl});};
 const delta=()=>({dx:(x-previous.x)*s*pressure,dy:(y-previous.y)*s*pressure});
 if(a.gesture==='click'&&previous)return fail('Bu araçta sürükleme yerine ayrı temaslar yap.');
 if(a.gesture==='drag'&&d<2)return fail('Basılı tut ve gerçek bir çekiş yap.');
 switch(actionId){
 case 'hatip':{
  const anchor=state.hatip,near=anchor&&dist(anchor,p)<Math.max(30,r*.75),n=near?anchor.layers.length:0;
  if(near&&anchor.layers.at(-1)===color.toLowerCase())return fail('Aynı merkezde farklı pigment seç.');
  const target=near?anchor:p,rr=r*Math.pow(.86-.22*q,Math.min(n,5));deposit(target.x,target.y,rr,color,true,{opacity:.95,softness:.16});event.anchor={x:target.x,y:target.y};event.layerColor=color.toLowerCase();break;
 }
 case 'petal':{
  const anchor=state.hatip;if(!anchor||anchor.layers.length<3)return fail('Önce aynı merkezde üç Hatip katmanı oluştur.');
  if(dist(anchor,p)>185||dist(anchor,previous)>185)return fail('Çekişi Hatip merkezinin yakınında tut.');
  const {dx,dy}=delta();flow(x,y,dx*(.9+.3*q),dy*(.9+.3*q),r*(.19+.33*q));event.distance=Math.min(d,45);event.sector=((Math.floor((Math.atan2(y-anchor.y,x-anchor.x)+Math.PI)/(Math.PI/2)))+4)%4;break;
 }
 case 'cloud':{
  const {dx,dy}=delta();flow(x,y,dx*(.34-.1*q),dy*(.34-.1*q),r*(1.35+1.35*q),0,4+6*q);event.distance=Math.min(d,50);break;
 }
 case 'border':{
  if(!outer(p)||!outer(previous))return fail('Bordür çevresinde kal; merkezi boş bırak.');
  const {dx,dy}=delta();flow(x,y,dx*.74,dy*.74,r*(.23+.43*q));event.distance=Math.min(d,50);break;
 }
 case 'inkwash':{
  if(y<280)return fail('Mürekkebi alt bölgeye bırak; üst yarıda sis boşluğu kalsın.');
  const opacity=.28+.69*(1-q),tone=shade(color,base,.25+.75*(1-q));deposit(x,y,r*(.70+.24*q),tone,true,{opacity,density:.72+.25*(1-q),affinity:.23+.45*q,softness:.28+.65*q,grain:.4});
  event.tonal=q<=.35?'dark':q>=.65?'light':'middle';event.color=tone;break;
 }
 case 'negative-air':{
  if(y<280||previous.y<280)return fail('Sadece alt yarıyı yönlendir; sis boşluğunu koru.');
  const {dx,dy}=delta();flow(x,y,dx*(.28+.30*q),dy*(.28+.30*q),r*(1.2+q),0);event.distance=Math.min(d,40);break;
 }
 case 'sumi':case 'dispersant-ring':{
  const seq=state.sumi?.sequence??[],anchor=state.sumi?.anchor,ink=actionId==='sumi',expectedInk=seq.length%2===0;
  if(ink!==expectedInk&&seq.length<4)return fail(expectedInk?'Sırada koyu Sumi halkası var.':'Sırada renksiz halka var.');
  if(ink&&!dark(color))return fail('Sumi için koyu bir renk seç.');
  if(anchor&&dist(anchor,p)>40&&seq.length>0)return fail('İlk halka merkezine yakın dokun.');
  const at=anchor||p,rr=r*(.63+.67*q)*Math.pow(.93,Math.min(seq.length,4));
  deposit(at.x,at.y,rr,ink?color:base,ink,ink?{opacity:.97,affinity:.13,softness:.14}:{opacity:1,affinity:0,softness:.09,grain:.15});
  if(!ink)flow(at.x,at.y,0,0,rr*.85,13+9*q,0);
  event.anchor={x:at.x,y:at.y};event.ringKind=ink?'ink':'clear';event.color=ink?color:base;break;
 }
 case 'air':{
  const {dx,dy}=delta();flow(x,y,dx*(.16+.29*q),dy*(.16+.29*q),r*(1.30+1.05*q),0);event.distance=Math.min(d,45);break;
 }
 case 'reserve':{
  const rx=clamp(r*(1.0+1.7*q),22,140),ry=rx*.72;
  const safeX=clamp(x,rx+12,W-rx-12),safeY=clamp(y,ry+12,H-ry-12);event.mask={x:safeX,y:safeY,rx,ry,shape:'leaf'};ops.push({type:'reserve',mask:event.mask});break;
 }
 case 'vein':{
  const {dx,dy}=delta(),side=cross(p,previous,r*(.32+.62*q));flow(x+side.x,y+side.y,dx*.88,dy*.88,r*.19);flow(x-side.x,y-side.y,dx*.66,dy*.66,r*.29);flow(x,y,dx*.38,dy*.38,r*.11);event.distance=Math.min(d,45);break;
 }
 case 'mirror':{
  if(Math.abs(x-W/2)<25)return fail('Merkez çizgisinden biraz uzakta dokun; eşlenik iki alan oluşsun.');
  const rr=r*(.76+.39*q);deposit(x,y,rr,color,true);deposit(W-x,y,rr,color,true);event.mirror={x:W-x,y};break;
 }
 case 'glass':{
  const opacity=.18+.66*(1-q);deposit(x,y,r*(.75+.31*q),color,true,{opacity,softness:.48+.32*q,affinity:.40+.25*q,density:.73});event.transparency=q;break;
 }
 case 'spiral-lane':{
  const {dx,dy}=delta(),side=cross(p,previous,r*.52);flow(x,y,dx*.68,dy*.68,r*(1.35+.50*q),0,18+28*q);flow(x+side.x,y+side.y,dx*.52,dy*.52,r*.25,0,-8-12*q);event.distance=Math.min(d,50);break;
 }
 case 'festival-fan':{
  const deg=Number(input.angleDegrees??input.angle)||0,A=deg*Math.PI/180,spread=.42+.58*q;
  for(let k=-2;k<=2;k++){const a=A+k*(.21+.29*q),reach=r*(.65+.40*Math.abs(k))*spread;deposit(x+Math.cos(a)*reach,y+Math.sin(a)*reach,Math.max(3,r*(.17+.03*Math.abs(k))),color,true,{opacity:.92,affinity:.22,softness:.24});}
  event.fan=ops.length;break;
 }
 case 'festival-rhythm':{
  const {dx,dy}=delta(),side=cross(p,previous,r*(.48+.75*q)),sign=(Math.floor((x+y)/35)%2?1:-1);flow(x+side.x,y+side.y,dx*.7+side.x*.17*sign,dy*.7+side.y*.17*sign,r*.5,0,sign*(15+18*q));flow(x-side.x,y-side.y,dx*.7-side.x*.17*sign,dy*.7-side.y*.17*sign,r*.35,0,-sign*(15+18*q));event.distance=Math.min(d,40);break;
 }
 case 'weave-knot':{
  const gap=42+44*q,xx=clamp(Math.round(x/gap)*gap,42,W-42),yy=clamp(Math.round(y/gap)*gap,42,H-42),off=gap*.30,rr=Math.min(gap*.25,r*.34);for(const [ox,oy] of [[off,0],[-off,0],[0,off],[0,-off]])deposit(xx+ox,yy+oy,rr,color,true,{opacity:.93,affinity:.14,softness:.14});event.x=xx;event.y=yy;break;
 }
 case 'weave-band':{
  const raw=delta(),horizontal=Math.abs(raw.dx)>=Math.abs(raw.dy),dx=horizontal?raw.dx:0,dy=horizontal?0:raw.dy,gap=r*(.38+.58*q);
  for(const i of [-1,0,1])flow(x+(horizontal?0:i*gap),y+(horizontal?i*gap:0),dx*.83,dy*.83,r*.18);event.distance=Math.min(d,45);event.axis=horizontal?'h':'v';break;
 }
 case 'dripline':{
  const spacing=Math.min(d*.45,r*.8),dx=(x-previous.x)/d,dy=(y-previous.y)/d;
  for(let i=0;i<3;i++){const offset=i*spacing*.70;deposit(x-dx*offset,y-dy*offset,r*(.10+.18*q)*(1+.14*i),color,true,{opacity:.78+.15*q,affinity:.38,softness:.32});}event.distance=Math.min(d,45);break;
 }
 case 'neon-pour':{
  const {dx,dy}=delta(),side=cross(p,previous,r*.48);flow(x,y,dx*(.68+.48*q),dy*(.68+.48*q),r*(1.15+q),0,30+55*q);flow(x+side.x,y+side.y,dx*.52,dy*.52,r*.37,0,-12-22*q);event.distance=Math.min(d,45);break;
 }
 case 'rosette':{
  const rr=r*.32,rad=Math.hypot(x-center.x,y-center.y);if(rad<25||rad>Math.min(W,H)/2-rr-12)return fail('Rozet için teknenin orta çemberi içinde, merkezden biraz uzakta hareket et.');
  const {dx,dy}=delta(),n=param;
  for(let i=0;i<n;i++){const ang=i*Math.PI*2/n,pt=polar(p,ang);flow(pt.x,pt.y,dx*Math.cos(ang)-dy*Math.sin(ang),dx*Math.sin(ang)+dy*Math.cos(ang),rr);}
  event.distance=Math.min(d,40);event.sectors=n;break;
 }
 default:return fail('Bu araç bölgeyle eşleşmiyor.');
 }
 if(!ops.length)return fail('Tekne içinde geçerli bir etki oluştur.');
 return {ok:true,action:actionId,ops,consumePigment:ops.some(o=>o.consumePigment===true),event,version:state.version};
}
function distinctPush(points,e,r=25){if(points.every(p=>dist(p,e)>=r)){points.push({x:e.x,y:e.y});return true;}return false;}
export function applyReserveMask(pixels,w,h,mask,paperTone='#ece1c7'){
 if(!mask||!pixels||pixels.length!==w*h*4||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1)return pixels;
 const tone=validColor(paperTone)?parseInt(paperTone.slice(1),16):0xece1c7,rgb=[tone>>16,tone>>8&255,tone&255],out=new Uint8ClampedArray(pixels);
 // Original leaf-like reserve, mapped to print at any resolution. 1–2px antialiased edge.
 const xmin=Math.max(0,Math.floor((mask.x-mask.rx-3)/W*w)),xmax=Math.min(w-1,Math.ceil((mask.x+mask.rx+3)/W*w)),ymin=Math.max(0,Math.floor((mask.y-mask.ry-3)/H*h)),ymax=Math.min(h-1,Math.ceil((mask.y+mask.ry+3)/H*h));
 for(let py=ymin;py<=ymax;py++)for(let px=xmin;px<=xmax;px++){const u=(px/(w-1||1)*W-mask.x)/mask.rx,v=(py/(h-1||1)*H-mask.y)/mask.ry;
  const boundary=Math.abs(v)+Math.pow(Math.abs(u),1.65),a=clamp((1-boundary)*Math.min(mask.rx*w/W,mask.ry*h/H)/1.5+.5,0,1);if(a<=0)continue;
  const i=(py*w+px)*4;for(let k=0;k<3;k++)out[i+k]=Math.round(out[i+k]*(1-a)+rgb[k]*a);
 }
 return out;
}
export class RegionalGameplaySession{
 constructor(key){if(!regionalProfile(key))throw Error('Unknown region');this.theme=key;this.profile=regionalProfile(key);this.reset();}
 reset(){this.active=false;this.complete=false;this.practiceOnly=false;this.armed=null;this.version=(this.version??0)+1;this.parameters=Object.fromEntries(this.profile.actions.map(a=>[a.id,a.param.initial]));this.base=0;this.baseColors=new Set();this.hatip=null;this.sumi={anchor:null,sequence:[]};this.metrics={};this.mask=null;this.maskApplied=false;this.maskPreview=null;this.feedback='Temiz tekne ile bölge stilini başlat.';}
 start({practiceOnly=false}={}){this.reset();this.active=true;this.practiceOnly=!!practiceOnly;this.feedback=this.practiceOnly?'Serbest bölge araçlarını dene; görev puanı yok.':'Bölge banyosu hazır. Önce pigment bırak, sonra özel araçları kullan.';}
 arm(id){if(!this.active||!this.profile.actions.some(a=>a.id===id))return false;this.armed=id;this.version++;this.feedback=this.getAction().description;return true;}
 disarm(){this.armed=null;this.version++;if(this.active)this.feedback='Standart araçlar etkin; bölge görevi devam ediyor.';}
 setParameter(id,v){const a=this.profile.actions.find(a=>a.id===id);if(!a)return false;const n=Number(v);this.parameters[id]=a.param.options?a.param.options.includes(n)?n:a.param.initial:clamp(Number.isFinite(n)?n:a.param.initial,0,100);this.version++;return true;}
 getAction(){const a=this.profile.actions.find(x=>x.id===this.armed);return this.active&&a?{...a,value:this.parameters[a.id]}:null;}
 plan(input){return planRegionalAction(this.theme,this.armed,input,this);}
 recordPaint(color){this.base++;if(validColor(color))this.baseColors.add(color.toLowerCase());}
 commit(plan){
  if(!this.active||!plan?.ok||plan.version!==this.version||plan.action!==this.armed||!plan.ops?.length)return false;
  const e=plan.event,m=this.metrics[e.action]??(this.metrics[e.action]={count:0,distance:0,points:[],sectors:new Set(),tones:new Set()});m.count++;m.distance+=Math.max(0,Number(e.distance)||0);distinctPush(m.points,e,30);if(e.sector!==undefined)m.sectors.add(e.sector);if(e.axis)m.sectors.add(e.axis);if(e.tonal&&e.tonal!=='middle')m.tones.add(e.tonal);
  if(plan.consumePigment)this.recordPaint(e.color);
  if(e.action==='hatip'){if(!this.hatip||dist(this.hatip,e.anchor)>1)this.hatip={...e.anchor,layers:[]};this.hatip.layers.push(e.layerColor);}
  if(e.action==='sumi'||e.action==='dispersant-ring'){if(!this.sumi.anchor)this.sumi.anchor=e.anchor;if(this.sumi.sequence.length<4)this.sumi.sequence.push(e.ringKind);}
  if(e.action==='reserve'){this.mask={...e.mask};this.maskApplied=false;this.maskPreview=null;}
  this.version++;const met=this.goals();this.feedback=met.every(x=>x.done)?'Teknik tamam; kâğıda temiz aktar.':this.profile.actions.find(x=>x.id===e.action)?.title+' uygulandı.';return true;
 }
 observe(e){
  if(!this.active||this.complete||!e)return {changed:false,completed:false};
  if(e.type==='invalidate'){this.invalidate();return {changed:true,completed:false};}
  if(e.type==='stroke'&&['drop','spray'].includes(e.tool)){this.recordPaint(e.color);return {changed:true,completed:false};}
  if(e.type!=='print'||e.cancelled||this.practiceOnly)return {changed:false,completed:false};
  const goals=this.goals();if(!goals.every(g=>g.done)){this.feedback='Önce eksik bölge hareketlerini tamamla.';return {changed:true,completed:false};}
  if(this.theme==='hint'&&!this.maskApplied){this.feedback='Rezerv henüz baskı pikselinde uygulanmadı.';return {changed:true,completed:false};}
  const quality=Number(e.quality);if(Number.isFinite(quality)&&(quality<=1?quality*100:quality)<50){this.feedback='Baskı kalitesi düşük; tekrar temiz aktar.';return {changed:true,completed:false};}
  this.complete=true;this.active=false;this.armed=null;this.feedback='Bölge stili uygulama görevi tamamlandı!';this.version++;return {changed:true,completed:true};
 }
 invalidate(){if(this.active){this.reset();this.feedback='Çalışma değişti; bölge stilini yeniden başlat.';return true;}return false;}
 goals(){
  const M=(id)=>this.metrics[id]||{count:0,distance:0,points:[],sectors:new Set(),tones:new Set()};
  const g=(label,value,target)=>({label,progress:Math.min(value,target)+'/'+target,done:value>=target});
  const G=[g('Pigment teması',this.base,this.profile.base)];
  if(this.theme==='osmanli')G.push(g('Aynı merkezde Hatip katmanı',this.hatip?.layers?.length??0,3),g('Dört yönlü biz çekişi',M('petal').sectors.size,4),g('Biz çekiş mesafesi',Math.floor(M('petal').distance),70));
  if(this.theme==='iran')G.push(g('Bulut akışı',Math.floor(M('cloud').distance),120),g('Çevre damarı',Math.floor(M('border').distance),130),g('Ayrı bordür konumu',M('border').points.length,3));
  if(this.theme==='cin')G.push(g('Yüksek ve düşük sulandırma',M('inkwash').tones.size,2),g('Sis akışı mesafesi',Math.floor(M('negative-air').distance),105));
  if(this.theme==='japon')G.push(g('Dönüşümlü merkez halkaları',this.sumi.sequence.length,4),g('Yumuşak esinti',Math.floor(M('air').distance),50));
  if(this.theme==='hint')G.push(g('Yerleştirilmiş rezerv',this.mask?1:0,1),g('Çift damar mesafesi',Math.floor(M('vein').distance),115));
  if(this.theme==='arabic')G.push(g('Aynalı pigment konumları',M('mirror').points.length,2),g('Rozet çekiş mesafesi',Math.floor(M('rosette').distance),80));
  if(this.theme==='italya')G.push(g('Saydam cam renk adası',M('glass').points.length,3),g('Spiral şerit mesafesi',Math.floor(M('spiral-lane').distance),110));
  if(this.theme==='meksika')G.push(g('Festival yelpazesi konumu',M('festival-fan').points.length,3),g('Ritmik karşılaşma mesafesi',Math.floor(M('festival-rhythm').distance),90));
  if(this.theme==='afrika')G.push(g('Dokuma renk düğümü',M('weave-knot').points.length,3),g('Dokuma bant hareketi',Math.floor(M('weave-band').distance),110),g('Yatay / dikey bant yönü',M('weave-band').sectors.size,2));
  if(this.theme==='amerika')G.push(g('Damla izi mesafesi',Math.floor(M('dripline').distance),90),g('Parlak akış mesafesi',Math.floor(M('neon-pour').distance),95));
  return G;
 }
 applyMask(pixels,w,h,paperTone,{preview=false}={}){if(!this.active||this.theme!=='hint'||!this.mask)return pixels;const result=applyReserveMask(pixels,w,h,this.mask,paperTone);if(result!==pixels){if(preview)this.maskPreview=JSON.stringify(this.mask);else this.maskApplied=true;}return result;}
 confirmMask(){if(!this.active||!this.mask||this.maskPreview!==JSON.stringify(this.mask))return false;this.maskApplied=true;return true;}
}
