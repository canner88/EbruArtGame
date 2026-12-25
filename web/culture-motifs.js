import * as THREE from 'three';
// Original drawing exercises. All coordinates are normalized top-left tray UVs.
// These are placement/stroke suggestions only; never modify the dye buffer.
const P=(role,points)=>({role,points});
function ellipse(x,y,rx,ry,n=42,a=0,b=Math.PI*2){return Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return[x+Math.cos(t)*rx,y+Math.sin(t)*ry];});}
function bez(a,b,c,d,n=26){return Array.from({length:n+1},(_,i)=>{const t=i/n,k=1-t;return[k*k*k*a[0]+3*k*k*t*b[0]+3*k*t*t*c[0]+t*t*t*d[0],k*k*k*a[1]+3*k*k*t*b[1]+3*k*t*t*c[1]+t*t*t*d[1]];});}
function join(...p){return p.flatMap((x,i)=>i?x.slice(1):x);}
function mark(x,y,r=.011){return [P('anchor',[[x-r,y],[x+r,y]]),P('anchor',[[x,y-r*1.5],[x,y+r*1.5]])];}
function rings(x,y,rx,ry,n){return Array.from({length:n},(_,i)=>P('trace',ellipse(x,y,rx*(i+1)/n,ry*(i+1)/n))); }
function wave(x0,x1,y,amp,cycles=1,steps=50){return Array.from({length:steps+1},(_,i)=>{const t=i/steps;return[x0+(x1-x0)*t,y+amp*Math.sin(t*Math.PI*2*cycles)];});}
function box(x0,y0,x1,y1){return[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]];}
function rosette(cx,cy,r,n=8){const pts=[];for(let i=0;i<=n*24;i++){const a=i*Math.PI*2/(n*24),rr=r*(.72+.28*Math.cos(n*a));pts.push([cx+rr*Math.cos(a),cy+rr*1.48*Math.sin(a)]);}return pts;}
const motif=(id,title,summary,instructions,paths,sources)=>({id,title,summary,instructions,paths,sources});
const blossom=()=>{
 const paths=[P('trace',bez([.50,.84],[.43,.66],[.53,.51],[.49,.39])),P('outline',join(bez([.49,.39],[.31,.37],[.34,.20],[.50,.13]),bez([.50,.13],[.65,.19],[.68,.36],[.49,.39]))),P('outline',join(bez([.48,.60],[.34,.52],[.31,.56],[.30,.64]),bez([.30,.64],[.38,.70],[.45,.69],[.48,.60]))),P('outline',join(bez([.50,.50],[.57,.39],[.68,.45],[.68,.53]),bez([.68,.53],[.59,.58],[.56,.58],[.50,.50])))];
 for(let i=0;i<5;i++){const x=.36+i*.065;paths.push(P('trace',bez([.49,.36],[x,.30],[x,.19],[x,.22+Math.abs(i-2)*.023])));}
 return [...paths,...mark(.49,.30),...mark(.49,.60)];
};
const cloud=()=>{
 const paths=[P('outline',box(.18,.20,.82,.80)),P('outline',box(.30,.32,.70,.68))];for(const y of [.12,.22,.78,.88])paths.push(P('trace',wave(.08,.92,y,.026,2.3)));for(const x of [.12,.22,.78,.88])paths.push(P('trace',Array.from({length:40},(_,i)=>[x+.021*Math.sin(i*.31),.08+i*.84/39])));return paths;
};
const mountains=()=>[P('outline',[[.06,.72],[.16,.54],[.25,.62],[.36,.27],[.47,.57],[.56,.42],[.64,.67],[.77,.19],[.88,.48],[.94,.70]]),P('trace',wave(.07,.93,.81,.035,1.8)),P('trace',wave(.07,.93,.88,.022,2.1)),...mark(.36,.27),...mark(.77,.19),...mark(.20,.71),...mark(.83,.73)];
const flowing=()=>[P('outline',bez([.26,.08],[.52,.36],[.14,.60],[.70,.91])),P('trace',bez([.33,.08],[.64,.35],[.25,.72],[.79,.91])),P('trace',bez([.41,.08],[.74,.38],[.34,.74],[.88,.91])),...mark(.34,.20),...mark(.44,.56),...mark(.76,.83)];
const leafFigure=()=>[P('outline',join(bez([.50,.91],[.13,.68],[.10,.23],[.53,.12]),bez([.53,.12],[.88,.02],[.94,.46],[.60,.46]),bez([.60,.46],[.36,.44],[.54,.66],[.68,.67]),bez([.68,.67],[.74,.81],[.63,.93],[.50,.91]))),P('trace',bez([.50,.84],[.29,.52],[.28,.29],[.54,.20])),P('trace',bez([.52,.82],[.40,.60],[.36,.40],[.68,.24])),...mark(.55,.19),...mark(.46,.66)];
export const MOTIFS={
 osmanli:[
 motif('iznik-flower','Çiçek iskeleti','Kısa merkez, uzun sap ve iki yaprak kılavuzu. Çiçekli ebru hareketleri için özgün alıştırma.','Merkez işaretine halkaları damlat, bizle taç uçlarını çek ve sap/yaprak izlerini elle biçimlendir. Hazır lale veya karanfil basılmaz.',blossom(),['unesco','carnation']),
 motif('battal-gelgit','Battal ve gelgit düzeni','Dengeli serpiştirme bölgeleri, yatay dönüşümlü çekiş yönü.','Çapraz noktalara farklı renk serp; çizgiler boyunca biz veya tarakla hafifçe çek.',[...[[.18,.24],[.43,.20],[.73,.27],[.26,.57],[.55,.54],[.80,.69]].flatMap(([x,y])=>[P('outline',ellipse(x,y,.075,.112,24)),...mark(x,y)]),...Array.from({length:5},(_,i)=>P('trace',wave(.08,.92,.14+i*.18,.025,2)))],['unesco','ktb'])],
 iran:[
 motif('ibri-border','Abrī bulutlu bordür','Sayfa bordürü kıvrımları ve yazıya ayrılan merkez boşluğu.','Çevreye seyrek pigment bırak, ince bizle kenarlarda kal. Ortadaki çerçeve boş alan rehberidir, fiziksel maske değil.',cloud(),['met','iranFolio','nit']),
 motif('isfahan-cloud','İsfahan bulut halkaları','Yumuşak, üç asimetrik bulut odağı; uzun damar akışı.','Üç ayrı odağa açık ve koyu tonlar serp, yalnız kıvrım hatlarında nazikçe hareket et.',[...[[.26,.32],[.61,.45],[.74,.72]].flatMap(([x,y])=>[P('outline',ellipse(x,y,.15,.15,30)),...mark(x,y)]),...Array.from({length:4},(_,i)=>P('trace',wave(.08,.92,.23+i*.18,.047,1.6)))],['met','iranModern','nit'])],
 cin:[
 motif('mist-valley','Sisli dağ-su','Özgün dağ silueti ve su katmanları; mürekkep kompozisyonu esini.','Alt ton bölgelerini damlat, dağ konturuna yakın biz veya su yönlendirmesiyle yoğunluğu taşı. Kılavuz kâğıt üstü fırça tekniği değildir.',mountains(),['hk','mfa']),
 motif('river-fog','Akış ve boşluk koridoru','Asimetrik şelale akışı ve açık sis alanı için sınırlar.','Akış koridorunun iki yanına pigment bırak; Shift+sol akışla koridoru takip et, üst boşluğu koru.',flowing(),['hk','mfa'])],
 japon:[
 motif('sumi-rings','Sumi ve dispersan halkaları','Farklı odaklarda eş merkezli kılavuz; ince halka düzeni.','Her merkezde Sumi ve şeffaf dispersan aracını dönüşümlü kullan; kılavuz halkaları kendiliğinden boyanmaz.',[...[[.29,.35],[.68,.61]].flatMap(([x,y])=>[...rings(x,y,.16,.235,4),...mark(x,y)])],['jaanus','jvideo']),
 motif('wind-lines','Rüzgârda ince halkalar','Sumi halkasının yanında yumuşak rüzgâr hareketlerine yönelik salınım yolları.','İlk merkezi damlat ve dispersanla katmanla; Sumi hareketinin dışında kılavuz boyunca düşük kuvvetle akışı sürükle.',[...rings(.29,.46,.18,.265,5),...mark(.29,.46),...Array.from({length:4},(_,i)=>P('trace',wave(.49,.92,.27+i*.14,.043,1.65)))],['jaanus','jpaper','jvideo'])],
 hint:[
 motif('deccan-leaf','Deccan özgün yaprak figürü','Marbled desen için özgün kıvrımlı figür iskeleti; tarihî minyatür kopyası değil.','Figür konturu çevresine üç pigment bırak, iç damarları tarakla şekillendir. Figür sınırı yalnız kılavuzdur; gerçek maskeleme yapmaz.',leafFigure(),['metElephant','metDeccan']),
 motif('veined-panel','Mineral damar panosu','Çapraz damarlar, taş yüzeyi ve geniş negatif alan.','Dört işarete üç farklı pigment bırak; tarakla çapraz hatları, bizle ince yan kıvrımları izle.',[P('outline',box(.08,.10,.92,.90)),...Array.from({length:5},(_,i)=>P('trace',bez([.08,.22+i*.14],[.34,.11+i*.15],[.62,.55+i*.04],[.92,.29+i*.14]))),...[[.23,.26],[.70,.34],[.30,.72],[.76,.76]].flatMap(([x,y])=>mark(x,y))],['metDeccan','nit'])],
 arabic:[
 motif('arabesque-rosette','Koyu suda sekizli rozet','Koyu zemini koruyan özgün geometrik rozet ve altın/lapis odakları.','Sekiz uç civarında açık pigment adaları oluştur, helezon ve tarakla aradaki akışı biçimlendir. Yazı veya ibadet deseni değildir.',[P('outline',rosette(.50,.50,.27,8)),P('trace',rosette(.50,.50,.17,8)),...Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return mark(.50+.23*Math.cos(a),.50+.34*Math.sin(a));}).flat(),...mark(.50,.50)],['arabicGeometry','rumi']),
 motif('arabesque-negative','Negatif alanlı kıvrım','İki simetrik kıvrım ve koyu merkez; çağdaş anlatı ebrusu ve geometrik bezeme esini.','Sağ/sol kıvrımlar çevresine açık pigment bırak; merkezde koyu alanı koru. Helezon ile iki yanda karşıt hareket yap.',[P('outline',ellipse(.50,.50,.13,.21,40)),P('trace',bez([.19,.17],[.43,.24],[.06,.69],[.35,.80])),P('trace',bez([.81,.17],[.57,.24],[.94,.69],[.65,.80])),...[[.19,.17],[.81,.17],[.35,.80],[.65,.80]].flatMap(([x,y])=>mark(x,y))],['arabicGeometry','rumi'])]
,
 italya:[
 motif('venice-glass-garden','Cam kesiti bahçesi (kurmaca)','Venedik/Murano cam renk kesitlerinden esinlenen altı özgün hücre; su deseni oyun icadıdır.','Açık ve koyu halkaları altı odakta damlat, bizle küçük sınır kıvrımları çek. Cam işleme veya tarihî ebru taklidi değildir.',[
  ...[[.22,.29],[.5,.29],[.78,.29],[.22,.70],[.5,.70],[.78,.70]].flatMap(([x,y])=>[P('outline',rosette(x,y,.10,6)),P('trace',ellipse(x,y,.046,.071,32)),...mark(x,y)])
 ],['veniceGlass']),
 motif('venice-binding-border','Cilt kenarında akış (kurmaca)','Özgün çift çerçeve ve dört kıvrımlı bant; bezemeli kitap bağlama fikrinin su yüzeyine oyun uyarlaması.','Merkezi açık bırak, dört kenarda renk adaları bırakıp ince bizle yumuşak kıvrımlar çek. Rehber maske veya gerçek cilt tekniği değildir.',[
  P('outline',box(.13,.15,.87,.85)),P('outline',box(.27,.30,.73,.70)),
  P('trace',wave(.17,.83,.23,.035,3)),P('trace',wave(.17,.83,.77,.035,3)),
  ...[.205,.795].map(x=>P('trace',Array.from({length:55},(_,i)=>[x+.023*Math.sin(i/54*Math.PI*6),.19+i/54*.62]))),
  ...[[.13,.15],[.87,.15],[.13,.85],[.87,.85]].flatMap(([x,y])=>mark(x,y))
 ],['bindingPaper'])],
 meksika:[
 motif('mex-imaginary-wings','Hayalî renk kanatları (kurmaca)','Alebrije figürlerinin canlı renk ve hayal gücünden esinlenen yeni, soyut çift kanat iskeleti; mevcut eser kopyası değildir.','İki farklı kanada parlak renk adaları serp, özgün kıvrımları bizle çek. Yalnız sanat yerleşimi rehberidir; heykel yapmaz.',[
  P('outline',join(bez([.49,.47],[.40,.11],[.13,.07],[.12,.40]),bez([.12,.40],[.14,.72],[.34,.86],[.49,.56]),bez([.49,.56],[.48,.51],[.47,.49],[.49,.47]))),
  P('outline',join(bez([.51,.48],[.66,.07],[.91,.22],[.88,.48]),bez([.88,.48],[.83,.81],[.68,.83],[.51,.55]),bez([.51,.55],[.52,.53],[.53,.50],[.51,.48]))),
  P('trace',bez([.48,.50],[.32,.18],[.23,.39],[.29,.70])),
  P('trace',bez([.52,.51],[.65,.20],[.79,.31],[.73,.69])),
  ...[[.22,.32],[.32,.48],[.72,.32],[.68,.55],[.50,.48]].flatMap(([x,y])=>mark(x,y))
 ],['mexAlebrije','mexSmithsonian']),
 motif('mex-color-festival','Renk feneri adaları (kurmaca)','Küçük ve geniş parlak boya kümeleri için özgün festival ritmi; kurgusal su alıştırması.','Üç karşıt renkten geniş ve küçük damlalar bırak. Zigzag izleri takip ederek kümeleri bağla; gerçek karton veya ahşap figür yapma tekniği değildir.',[
 ...[[.16,.26,.074],[.39,.33,.046],[.68,.21,.103],[.83,.43,.069],[.55,.64,.080],[.25,.70,.090],[.77,.79,.047]].flatMap(([x,y,r])=>[P('outline',ellipse(x,y,r,r*1.35,32)),...mark(x,y)]),
 P('trace',[[.10,.46],[.24,.39],[.37,.51],[.51,.42],[.63,.54],[.76,.47],[.91,.60]]),
 P('trace',wave(.09,.91,.88,.026,4.3))
 ],['mexAlebrije'])],
 afrika:[
 motif('west-africa-strip-rhythm','Şerit ve blok ritmi (kurmaca)','Ghana Kente şerit dokumasından renk ve ritim esiniyle yeni geometrik su yerleşimi. Tekstil deseni veya tarihî işaret kopyası değildir.','Dönüşümlü tonları paralel şeritlerde ayır, tarakla ritimli akış yap. Oyun rehberi fiziksel dokuma üretmez ve tüm Afrika sanatını temsil etmez.',[
  ...Array.from({length:5},(_,i)=>P('outline',box(.10+i*.16,.16,.22+i*.16,.84))),
  ...Array.from({length:4},(_,i)=>P('trace',[[.11+i*.16,.29],[.16+i*.16,.39],[.21+i*.16,.29],[.21+i*.16,.52],[.16+i*.16,.62],[.11+i*.16,.52]])),
  ...[[.16,.20],[.32,.47],[.48,.20],[.64,.47],[.80,.20]].flatMap(([x,y])=>mark(x,y))
 ],['ghanaKente']),
 motif('west-africa-earth-flow','Toprak ve indigo akışı (kurmaca)','Mali bogolan kumaşının farklı toprak renklerinden esinlenen özgün soyut su ritmi; geleneksel semboller veya gerçek eser kopyalanmaz.','Açık bazda iki toprak/indigo tonu kullan, çapraz kırık çizgilere yakın yavaş çekişler yap. Bu, çamurla tekstil boyama işlemi değildir.',[
  P('outline',box(.09,.13,.91,.87)),
  ...Array.from({length:4},(_,i)=>P('trace',[[.14,.23+i*.17],[.28,.29+i*.17],[.43,.23+i*.17],[.58,.29+i*.17],[.74,.23+i*.17],[.86,.29+i*.17]])),
  ...[[.22,.36],[.46,.48],[.73,.65],[.33,.77]].flatMap(([x,y])=>[P('outline',ellipse(x,y,.047,.060,24)),...mark(x,y)])
 ],['maliBogolan'])],
 amerika:[
 motif('us-neon-gesture','Neon jest koridoru (kurmaca)','ABD soyut resmindeki jest fikrinden esinlenen yeni uzun hareket eğrileri ve parlak dijital renk adaları. Neon döküm kurgusal oyun adıdır.','Parlak iki-üç rengi koyu zeminde bırak, geniş eğri boyunca kontrollü sürükle ve kendi özgün akışını oluştur. Bir sanatçının eseri taklit edilmez.',[
  P('outline',join(bez([.08,.73],[.25,.09],[.42,.90],[.57,.36]),bez([.57,.36],[.72,.03],[.85,.75],[.93,.22]))),
  P('trace',join(bez([.10,.83],[.29,.15],[.40,.95],[.62,.44]),bez([.62,.44],[.74,.11],[.88,.80],[.94,.31]))),
  P('trace',bez([.12,.17],[.40,.22],[.54,.56],[.88,.81])),
  ...[[.16,.64],[.37,.54],[.63,.33],[.85,.56]].flatMap(([x,y])=>mark(x,y))
 ],['usAbstract','usGestures']),
 motif('us-color-field-current','Soyut renk alanları (kurmaca)','Özgün asimetrik büyük alanlar ve ince su damarları; ABD soyut sanatından genel alan esini, belirli tablo kopyası değil.','Büyük renk odakları arasına koyu veya açık negatif boşluk bırak. İki uzun biz çekişiyle ayrık alanları özgün biçimde düzenle; kılavuz fiziksel sınır değildir.',[
  P('outline',[[.09,.18],[.41,.12],[.47,.54],[.16,.61],[.09,.18]]),
  P('outline',[[.54,.23],[.89,.15],[.93,.52],[.61,.60],[.54,.23]]),
  P('outline',[[.26,.68],[.68,.59],[.86,.84],[.33,.91],[.26,.68]]),
  P('trace',bez([.08,.64],[.37,.41],[.61,.79],[.95,.59])),
  P('trace',bez([.29,.10],[.58,.23],[.39,.64],[.73,.90])),
  ...[[.25,.35],[.73,.38],[.56,.77]].flatMap(([x,y])=>mark(x,y))
 ],['usAbstract'])]
};
export const GUIDE_ROLE_COLORS={outline:'#f5d8a0',trace:'#84efe1',anchor:'#fff3d2'};
export function findMotif(key,id){return MOTIFS[key]?.find(m=>m.id===id)||null;}

// Generate original dashed line ribbons in normalized water-mesh local XY. Pixel-independent width.
function makeGuideGeometry(motif,w,h,margin,strokeWidth,core){
 const pts=[],colors=[],color=new THREE.Color();
 for(const p of motif.paths){
  color.set(core?GUIDE_ROLE_COLORS[p.role]:'#172629');
  let cursor=0;const pattern=p.role==='anchor'?.16:.106,dash=p.role==='anchor'?.16:.061;
  const add=(ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy);if(L<1e-6)return;const nx=-dy/L*strokeWidth/2,ny=dx/L*strokeWidth/2;
   const v=[[ax+nx,ay+ny],[ax-nx,ay-ny],[bx-nx,by-ny],[ax+nx,ay+ny],[bx-nx,by-ny],[bx+nx,by+ny]];
   for(const [x,y] of v){pts.push(Math.max(-w/2+margin,Math.min(w/2-margin,x)),Math.max(-h/2+margin,Math.min(h/2-margin,y)),0);colors.push(color.r,color.g,color.b);}
  };
  for(let i=1;i<p.points.length;i++){
   const [a,b]=[p.points[i-1],p.points[i]],ax=(a[0]-.5)*w,ay=(.5-a[1])*h,bx=(b[0]-.5)*w,by=(.5-b[1])*h,L=Math.hypot(bx-ax,by-ay);
   if(L<1e-6)continue;let pos=0;
   while(pos<L-1e-7){const phase=cursor%pattern,visible=phase<dash,remain=visible?dash-phase:pattern-phase,step=Math.min(L-pos,Math.max(remain,1e-6));if(visible){add(ax+(bx-ax)*pos/L,ay+(by-ay)*pos/L,ax+(bx-ax)*(pos+step)/L,ay+(by-ay)*(pos+step)/L);}pos+=step;cursor+=step;}
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeBoundingSphere();return g;
}
export function createMotifGuide(water){
 if(!water?.geometry)throw new Error('Water mesh is required');
 const width=water.geometry.parameters?.width||9.03,height=water.geometry.parameters?.height||6.06;
 const group=new THREE.Group();group.name='Optional non-pigment motif guide';group.visible=false;group.position.z=.062;water.add(group);
 const mat=(opacity)=>new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity,depthTest:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
 const outline=mat(.45),core=mat(.67);let active=null,currentTheme=null;
 function clear(){for(const o of [...group.children]){o.geometry.dispose();group.remove(o);}active=null;group.visible=false;}
 function show(key,id){
  const m=findMotif(key,id);if(!m||currentTheme!==null&&key!==currentTheme)return false;if(active?.key===key&&active.id===id)return true;
  clear();currentTheme=key;
  for(const [isCore,material,lineWidth] of [[false,outline,.025],[true,core,.011]]){const g=makeGuideGeometry(m,width,height,.025,lineWidth,isCore),o=new THREE.Mesh(g,material);o.name=isCore?'Guide dashed trace':'Guide contrast outline';o.renderOrder=isCore?52:51;o.raycast=()=>{};o.castShadow=false;o.receiveShadow=false;group.add(o);}
  group.visible=true;active={key,id};return true;
 }
 function setTheme(key){currentTheme=key;if(active?.key!==key)clear();}
 function setOpacity(v){const a=THREE.MathUtils.clamp(Number(v)||0,0,1);outline.opacity=.45*a;core.opacity=.67*a;}
 function dispose(){clear();water.remove(group);outline.dispose();core.dispose();}
 return {group,show,clear,setTheme,setOpacity,dispose,get active(){return active?{...active}:null;}};
}
