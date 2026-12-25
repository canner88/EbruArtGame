import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Original decorative interpretations of the atlas material, not historic building replicas.
// Every piece is outside the drawing table (19.6 x 12.4). Only the active region is allocated.
// Five material batches maximum: opaque plaster/wood/cloth, glaze, ornament, metal and soft window light.
export const REGIONAL_KEYS=['osmanli','iran','cin','japon','hint','arabic'];
const F=-4.085, Z=-6.58;
const V=new THREE.Vector3(),Q=new THREE.Quaternion(),M=new THREE.Matrix4(),S=new THREE.Vector3(),E=new THREE.Euler();
function builder(){
 const primitives={
  box:new THREE.BoxGeometry(1,1,1),
  disk:new THREE.CircleGeometry(1,18),
  oct:new THREE.CircleGeometry(1,8),
  cyl:new THREE.CylinderGeometry(1,1,1,12,1),
  pot:new THREE.CylinderGeometry(.72,1,1,14,1),
  sphere:new THREE.SphereGeometry(1,12,8),
  cone:new THREE.ConeGeometry(1,1,12),
  ring:new THREE.RingGeometry(.78,1,22),
 };
 const bins={matte:[],glaze:[],decor:[],metal:[],glow:[]};let pieces=0,violations=0;
 function piece(g,color,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,kind='matte'){
  const source=typeof g==='string'?primitives[g]:g,geo=source.index?source.toNonIndexed():source.clone();
  V.set(x,y,z);S.set(sx,sy,sz);E.set(rx,ry,rz);Q.setFromEuler(E);M.compose(V,Q,S);geo.applyMatrix4(M);
  for(const k of Object.keys(geo.attributes))if(!['position','normal'].includes(k))geo.deleteAttribute(k);
  if(!geo.attributes.normal)geo.computeVertexNormals();
  const p=geo.attributes.position,c=new THREE.Color(color),rgb=new Float32Array(p.count*3);geo.computeBoundingBox();
  for(let i=0;i<p.count;i++){rgb[i*3]=c.r;rgb[i*3+1]=c.g;rgb[i*3+2]=c.b;}
  geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
  const b=geo.boundingBox;if(b.min.x<9.8&&b.max.x>-9.8&&b.min.z<6.2&&b.max.z>-6.2)violations++;
  bins[kind].push(geo);pieces++;return geo;
 }
 const box=(x,y,z,w,h,d,c,k='matte')=>piece('box',c,x,y,z,w,h,d,0,0,0,k);
 const disc=(x,y,z,rx,ry,c,angle=0,k='matte')=>piece('disk',c,x,y,z,rx,ry,1,0,0,angle,k);
 const floor=(x,z,w,d,c)=>box(x,F,z,w,.025,d,c);
 const rod=(a,b,r,c,k='matte')=>{const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),mid=new THREE.Vector3(...a).addScaledVector(v,.5);const e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize()));return piece('cyl',c,mid.x,mid.y,mid.z,r,v.length(),r,e.x,e.y,e.z,k);};
 function polygon(points,z,c,k='matte'){const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();const g=new THREE.ShapeGeometry(shape,10);piece(g,c,0,0,z,1,1,1,0,0,0,k);g.dispose();}
 function medallion(x,y,z,r,n,c,accent=null){
  // Geometric petal ornament in a circular corona; front-facing low-poly glazed pieces.
  piece('oct',accent||c,x,y,z,r*.31,r*.31,1,0,0,Math.PI/8,'decor');
  for(let j=0;j<n;j++){const a=j*Math.PI*2/n;disc(x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58,z,r*.39,r*.12,c,a,'decor');}
 }
 function star(x,y,z,r,n,c,inner=.48,k='decor'){
  const pts=[];for(let j=0;j<2*n;j++){const a=j*Math.PI/n-Math.PI/2,d=j%2?r*inner:r;pts.push([x+Math.cos(a)*d,y+Math.sin(a)*d]);}polygon(pts,z,c,k);
 }
 function archPath(x,b,w,h,type='pointed'){
  const half=w/2,stem=h*(type==='horse'?.34:.48),pts=[[x-half,b],[x+half,b],[x+half,b+stem]];
  const count=14;
  for(let i=0;i<=count;i++){const t=i/count;
   if(type==='round'||type==='horse'){const theta=t*Math.PI;const scale=type==='horse'?1.08:1;pts.push([x+Math.cos(theta)*half*scale,b+stem+Math.sin(theta)*(h-stem)]);}
   else {const theta=t*Math.PI;pts.push([x+Math.cos(theta)*half,b+stem+Math.pow(Math.sin(theta),.80)*(h-stem)]);}
  }pts.push([x-half,b+stem]);return pts;
 }
 function arch(x,b,w,h,c,kind='pointed',z=-6.48,k='matte'){polygon(archPath(x,b,w,h,kind),z,c,k);}
 function framedArch(x,b,w,h,outer,trim,inside,type='pointed'){
  arch(x,b,w,h,outer,type,-6.50);arch(x,b+.12,w-.24,h-.24,trim,type,-6.47,'glaze');arch(x,b+.28,w-.58,h-.52,inside,type,-6.44);
  box(x,b+.12,-6.38,w+.12,.18,.14,outer); // actual shallow ledge outside workbench
 }
 function quadrantTile(x,y,z,w,c1,c2,c3,type='floral'){
  box(x,y,z,w-.027,w-.027,.04,c1,'glaze');
  if(type==='floral'){medallion(x,y,z+.024,w*.37,4,c2,c3);}
  else {star(x,y,z+.024,w*.37,8,c2,.47);piece('oct',c3,x,y,z+.026,w*.095,w*.095,1,0,0,Math.PI/8,'glaze');}
 }
 function rearPanel(w,h,b,c){box(0,b+h/2,-6.82,w,h,.22,c);}
 function floorEdges(base,trim,accent,kind='grid'){
  for(const sign of [-1,1]){const x=sign*11.7;floor(x,0,3.7,13.2,base);floor(sign*9.99,0,.12,13.15,trim);floor(sign*13.38,0,.12,13.15,trim);
   if(kind==='tatami'){for(let j=-3;j<=3;j++){floor(x,j*1.75,3.43,1.65,(j%2?base:accent));floor(x,j*1.75+.79,3.4,.075,trim);}}
   else{
    for(let j=-4;j<=4;j++){
     const z=j*1.43;piece('box',accent,x,F+.028,z,.75,.014,.75,0,Math.PI/4,0);
     if(kind==='carpet'){floor(x,z,.23,1.03,trim);floor(x,z,1.03,.23,trim);}
     else {floor(x,z,.18,.18,trim);}
    }
   }
  }
  floor(0,-7.4,19.5,2.18,base);floor(0,-6.29,19.5,.08,trim);
  for(let x=-9;x<=9;x+=1.5){piece('box',accent,x,F+.026,-7.42,.63,.014,.63,0,Math.PI/4,0);}
 }
 function vessel(x,y,z,r,h,c,metal=false){
  const profile=[[0,0],[r*.55,0],[r,.22*h],[r*.95,.55*h],[r*.58,.77*h],[r*.40,.89*h],[r*.44,h]].map(p=>new THREE.Vector2(...p));
  const g=new THREE.LatheGeometry(profile,16);piece(g,c,x,y,z,1,1,1,0,0,0,metal?'metal':'glaze');g.dispose();
  piece('cyl','#272829',x,y+h-.018,z,r*.37,.018,r*.37,0,0,0,'matte');
 }
 function sideCredenza(sign,wood,frame,mode){
  const x=sign*11.1,z=-2.8,top=-1.92;
  box(x,top-.98,z,1.65,1.82,3.2,wood);box(x,top,z,1.85,.16,3.42,frame);
  for(const zz of [z-1.4,z+1.4])box(x,F+.53,zz,1.55,1.08,.14,frame);
  const face=x-sign*.845;for(let j=-1;j<=1;j++)box(face,top-.95,z+j*.97,.045,1.44,.82,frame);
  if(mode==='ceramic'){vessel(x,top+.08,z-.91,.34,.80,'#d4e5dc');vessel(x,top+.08,z,.44,.91,'#315a83');vessel(x,top+.08,z+.98,.30,.59,'#2a8f92');}
  if(mode==='books'){for(let j=0;j<6;j++)box(x,top+.13+j*.12,z-.69,1.04,.10,1.13,['#353e58','#c29b61','#64464a'][j%3]);vessel(x,top+.08,z+.69,.32,.52,'#367d84');}
  if(mode==='ink'){box(x,top+.13,z-.75,.85,.12,.72,'#222b2d');for(let j=-1;j<2;j++)rod([x-.5,top+.18,z+.2+j*.18],[x+.51,top+.18,z+.60+j*.18],.032,'#dbc49a');vessel(x,top+.08,z+.92,.31,.65,'#adb6a3');}
  if(mode==='washi'){for(let j=0;j<5;j++)box(x,top+.12+j*.045,z-.55,1.18,.041,1.18,'#eadcb8');for(let j=-1;j<2;j++)piece('cyl','#eee0bf',x,top+.20,z+.58+j*.26,.12,1.07,.12,0,0,Math.PI/2);}
  if(mode==='pigment'){for(let j=-1;j<2;j++)vessel(x,top+.08,z+j*.86,.32,.45,['#b65e43','#387d70','#d9a14e'][j+1]);}
  if(mode==='brass'){for(let j=-1;j<2;j++)vessel(x,top+.08,z+j*.86,.28,.62,'#c69e60',true);}
 }
 function finish(name,signature){
  const group=new THREE.Group();group.name='Regional Atelier: '+name;group.userData.region=name;group.userData.signature=signature;
  const mats={
   matte:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.01}),
   glaze:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.08}),
   decor:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.04}),
   metal:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.41,metalness:.57}),
   glow:new THREE.MeshBasicMaterial({vertexColors:true}),
  };let triangles=0,drawCalls=0;
  for(const [kind,list] of Object.entries(bins)){
   if(!list.length){mats[kind].dispose();continue;}const g=mergeGeometries(list);list.forEach(x=>x.dispose());g.computeBoundingSphere();g.computeBoundingBox();triangles+=g.getAttribute('position').count/3;
   const mesh=new THREE.Mesh(g,mats[kind]);mesh.name=kind+' merged';mesh.userData.detail=kind==='decor'||kind==='metal';mesh.castShadow=false;mesh.receiveShadow=false;group.add(mesh);drawCalls++;
  }
  Object.values(primitives).forEach(g=>g.dispose());group.userData.stats={pieces,triangles,drawCalls,violations};return group;
 }
 return {piece,box,disc,floor,rod,polygon,star,medallion,arch,framedArch,quadrantTile,rearPanel,floorEdges,vessel,sideCredenza,finish};
}

function ottoman(b){
 const cream='#dccfb2',blue='#215887',teal='#267d86',dark='#163749',wood='#563e2d',gold='#b59a61';
 b.rearPanel(21,7.72,F,cream);
 // Lower Iznik tile dado: porcelain grid, individual floral reliefs and cobalt frame.
 for(let x=-9;x<=9;x+=1.2)for(let j=0;j<3;j++)b.quadrantTile(x,F+.68+j*1.18,-6.59,1.17,j%2?'#e9e7d3':'#dce7df',blue,teal);
 for(const y of [F+.12,-.42,-.23])b.box(0,y,-6.48,21,.12,.10,y===-.23?gold:blue);
 for(const x of [-6.35,0,6.35]){
  b.framedArch(x,-.14,4.55,4.05,wood,teal,'#183642','pointed');
  // Rectangular star lattice within each arch (shallow carved timber screen).
  for(let i=-2;i<=2;i++)b.box(x+i*.63,1.24,-6.37,.055,2.36,.06,gold);
  for(let j=0;j<4;j++){const yy=.27+j*.64;b.box(x,yy,-6.37,3.43,.06,.06,gold);for(let i=-2;i<=2;i++)b.star(x+i*.63,yy,-6.327,.17,8,'#dab779',.46);}
  b.disc(x,2.68,-6.38,.58,.59,'#c7c1a7',0,'glow');b.star(x,2.68,-6.35,.46,8,blue,.50);
 }
 for(const x of [-10,-3.2,3.2,10]){b.box(x,1.82,-6.54,.34,4.18,.25,wood);b.box(x,3.80,-6.41,.59,.19,.19,gold);}
 b.floorEdges('#d8c4a6',blue,teal);b.sideCredenza(-1,wood,gold,'ceramic');b.sideCredenza(1,wood,gold,'books');
 return b.finish('osmanli','Iznik glazed floral dado, pointed wooden lattice, ceramic and manuscript cabinets');
}
function iran(b){
 const brick='#ba9471',navy='#1a4867',teal='#2b9499',cream='#dfc89a',ochre='#bd9540',wood='#4b3431';
 b.rearPanel(21,7.78,F,brick);
 b.framedArch(0,F+.18,8.05,7.42,navy,ochre,'#16373f','pointed');
 b.framedArch(0,F+.59,5.43,6.25,teal,cream,'#202f40','pointed');
 for(let j=0;j<5;j++){const yy=F+1.14+j*1.08;for(const x of [-2.07,2.07])b.star(x,yy,-6.40,.40,8,j%2?teal:ochre,.45);}
 // Inset central manuscript shelving with restrained gold and deep blue.
 for(let j=0;j<4;j++){const yy=F+.75+j*.83;b.box(0,yy,-6.34,2.91,.10,.22,wood);for(let i=0;i<5;i++)b.box(-1.15+i*.48,yy+.26,-6.40,.34,.39,.09,['#9c5660','#b2915d','#3f6964','#454e72'][i%4]);}
 for(const x of [-6.55,6.55]){b.framedArch(x,F+.40,4.35,6.18,cream,teal,navy,'pointed');for(let j=0;j<4;j++)for(let i=-1;i<=1;i++)b.quadrantTile(x+i*.70,F+1.03+j*.78,-6.39,.68,navy,i===0?ochre:teal,cream,'star');b.medallion(x,1.1,-6.39,.91,12,teal,ochre);}
 for(const x of [-9.55,-4.25,4.25,9.55]){b.box(x,0,-6.41,.30,7.4,.22,navy);for(let yy=-3.5;yy<3.7;yy+=.65)b.box(x,yy,-6.28,.36,.065,.08,ochre,'glaze');}
 b.floorEdges('#8b3549','#cfaf70','#28526a','carpet');b.sideCredenza(-1,wood,cream,'books');b.sideCredenza(1,wood,ochre,'ceramic');
 return b.finish('iran','Deep pointed Ispahan iwan, star mosaic niche, jewel-toned carpet and manuscript shelf');
}
function china(b){
 const lacquer='#773c34',black='#31282a',cream='#ded3ae',jade='#7c9a82',darkJade='#527968';
 b.rearPanel(21,7.80,F,cream);
 b.box(0,3.52,-6.45,21,.54,.25,lacquer);for(const y of [-3.62,1.50])b.box(0,y,-6.43,21,.18,.23,black);
 for(const x of [-8.75,-5.4,5.4,8.75])b.box(x,0,-6.49,.40,7.76,.30,lacquer);
 // Square stepped Chinese lattice screens, patterned wood (no arbitrary writing).
 for(const x of [-7.05,7.05]){
  b.box(x,-.06,-6.64,3.05,5.72,.08,'#9eae91','glow');
  for(let j=0;j<9;j++){const yy=-2.6+j*.64;b.box(x,yy,-6.47,3.07,.075,.11,black);for(let i=-2;i<=2;i++){const xx=x+i*.57;b.box(xx,yy+.27,-6.45,.07,.50,.09,lacquer);if((i+j)%2===0)b.box(xx+.11,yy+.13,-6.43,.22,.065,.09,lacquer);}}
 }
 // Original abstract shanshui-inspired ink wash scroll panel with nested mountain silhouettes.
 b.box(0,.53,-6.57,7.78,5.2,.13,black);b.box(0,.58,-6.47,7.47,4.85,.055,'#e5dcc0');
 const layers=[
  ['#9cad9f',[[-3.6,-1.72],[-3.6,-.35],[-2.7,.60],[-2.15,.24],[-1.52,1.64],[-.63,.82],[.1,1.13],[.72,.17],[1.65,.92],[2.1,.38],[3.6,1.03],[3.6,-1.72]]],
  ['#738879',[[-3.6,-1.72],[-3.6,-.95],[-2.54,.05],[-2.1,-.43],[-1.28,.85],[-.77,.56],[.14,-.55],[.76,.12],[1.28,-.48],[1.92,.32],[2.63,-.2],[3.6,-.58],[3.6,-1.72]]],
  ['#404f49',[[-3.6,-1.72],[-3.6,-1.24],[-2.98,-.55],[-2.4,-.84],[-1.65,-.35],[-.72,-1.1],[.05,-1.45],[1.04,-1.1],[1.9,-.45],[2.65,-.7],[3.6,-1.42],[3.6,-1.72]]],
 ];layers.forEach(([c,p],i)=>b.polygon(p,-6.43+i*.008,c));
 b.disc(2.53,1.5,-6.41,.32,.32,'#ad513d');
 for(const y of [-2.13,3.22])b.rod([-4.05,y,-6.32],[4.05,y,-6.32],.08,lacquer);
 b.floorEdges('#b39a77',black,jade,'grid');b.sideCredenza(-1,lacquer,black,'ink');b.sideCredenza(1,black,darkJade,'ceramic');
 return b.finish('cin','Lacquer timber lattice, original ink-mountain scroll, inkstone and scroll study');
}
function japan(b){
 const cedar='#70543a',dark='#403a32',paper='#e9ddba',frame='#9c8059',tatami='#ada37a';
 b.rearPanel(21,7.73,F,'#cabca0');b.box(0,3.44,-6.50,21,.42,.26,cedar);b.box(0,F+.37,-6.49,21,.37,.25,cedar);
 // Eight paper shoji panels, slim grids, clean alcove on the right.
 for(const x of [-8.75,-6.25,-3.75,-1.25,1.25,3.75]){
  b.box(x,.02,-6.60,2.33,6.46,.055,paper,'glow');
  for(const xx of [x-1.15,x,x+1.15])b.box(xx,.02,-6.47,.08,6.49,.09,cedar);
  for(let j=0;j<7;j++)b.box(x,-3.1+j*.99,-6.46,2.35,.067,.08,frame);
 }
 b.box(7.2,-.07,-6.64,4.63,6.72,.14,'#a3987e');for(const x of [4.86,9.54])b.box(x,.0,-6.45,.19,7.1,.18,dark);
 // Plain hanging scroll with bamboo foliage (original motif, no fabricated script).
 b.box(7.25,.49,-6.44,2.40,4.65,.055,'#d6c7a5');b.box(7.25,.61,-6.40,1.93,3.84,.035,'#e7dfc4');
 for(let i=0;i<3;i++){const xx=6.82+i*.38;b.rod([xx,-.99,-6.36],[xx+.26,2.08,-6.36],.024,'#69836a');for(let j=0;j<3;j++){const y=-.42+j*.83;b.disc(xx+.13,y,-6.35,.39,.060,'#6c8062',i%2?.66:-.54);}}
 for(const y of [-1.87,2.77])b.rod([6.0,y,-6.32],[8.48,y,-6.32],.045,dark);
 b.floorEdges(tatami,dark,'#b8af84','tatami');b.sideCredenza(-1,cedar,dark,'washi');b.sideCredenza(1,cedar,dark,'ink');
 return b.finish('japon','Paper shoji screen, cedar tokonoma-inspired hanging bamboo scroll and woven tatami borders');
}
function india(b){
 const sand='#bd815d',light='#d8b18b',dark='#754c3f',jade='#28746f',gold='#c7a15d',red='#9e4653';
 b.rearPanel(21,7.73,F,sand);
 // Interlaced open-work style jali drawn as individual shallow carved forms.
 for(const x of [-6.55,0,6.55]){
  b.framedArch(x,F+.32,5.28,6.8,light,red,'#6f6260','pointed');
  for(let j=0;j<5;j++){const yy=F+1.06+j*.84;for(let i=-2;i<=2;i++){
   const xx=x+i*.78;b.star(xx,yy,-6.385,.405,8,light,.44,'matte');b.piece('oct',j%2?jade:dark,xx,yy,-6.373,.11,.11,1,0,0,Math.PI/8,'glaze');
   if(i<2)b.polygon([[xx+.35,yy],[xx+.48,yy-.15],[xx+.60,yy],[xx+.48,yy+.15]],-6.37,gold,'glaze');
  }}
  b.medallion(x,1.65,-6.37,.73,8,light,red);
  b.box(x,F+.49,-6.37,5.13,.16,.24,dark);
 }
 for(const x of [-9.6,-3.26,3.26,9.6]){b.box(x,.03,-6.53,.39,7.6,.28,light);for(const yy of [-3.65,-2.88,2.75,3.53])b.box(x,yy,-6.37,.64,.19,.26,dark);b.box(x,3.18,-6.39,.73,.30,.29,gold);}
 for(let i=-9;i<=9;i++)b.star(i,3.54,-6.42,.33,8,light,.44,'matte');
 b.floorEdges('#ab7661',gold,red,'carpet');b.sideCredenza(-1,dark,gold,'pigment');b.sideCredenza(1,dark,light,'books');
 return b.finish('hint','Deccan-inspired sandstone jali arches, inset floral medallions, pigment and book cabinets');
}
function arabic(b){
 const stone='#d8c39c',sand='#b99a72',dark='#344a54',lapis='#244d7b',teal='#287977',brass='#b99859';
 b.rearPanel(21,7.8,F,stone);
 for(const x of [-6.6,0,6.6]){
  b.framedArch(x,F+.27,5.01,6.70,dark,brass,lapis,'horse');
  b.framedArch(x,F+.67,3.64,5.93,teal,stone,'#52747e','horse');
  // Courtyard light through stylised patterned traceries; original geometry, no written religious motif.
  b.arch(x,F+.95,2.93,5.22,'#c6c9ac','horse',-6.41,'glow');
  for(let i=-1;i<=1;i++)for(let j=0;j<5;j++){const yy=F+1.32+j*.78;b.star(x+i*.82,yy,-6.375,.43,8,lapis,.47);b.piece('oct',teal,x+i*.82,yy,-6.365,.125,.125,1,0,0,Math.PI/8,'glaze');}
 }
 for(const x of [-9.7,-3.3,3.3,9.7]){
  b.box(x,.0,-6.52,.49,7.66,.28,sand);for(const yy of [-3.63,-2.98,2.92,3.45])b.box(x,yy,-6.37,.73,.19,.24,stone);
  for(let j=0;j<7;j++)b.box(x,F+1.2+j*.40,-6.35,.55,.060,.09,lapis);
 }
 for(let i=-9;i<=9;i++){b.star(i,-3.56,-6.42,.42,8,teal,.48);b.disc(i,-3.56,-6.405,.09,.09,brass);}
 b.floorEdges('#dcc9a7',lapis,teal,'grid');b.sideCredenza(-1,'#463a2f',brass,'brass');b.sideCredenza(1,'#463a2f',brass,'books');
 return b.finish('arabic','Original geometric courtyard horseshoe arcades, lapis traceries and brass craft cabinetry');
}
const BUILDERS={osmanli:ottoman,iran,cin:china,japon:japan,hint:india,arabic};

export function createRegionalAteliers(scene){
 const group=new THREE.Group();group.name='Regional Architecture';scene.add(group);
 let current=null,key=null,visible=true,quality='high';
 const destroy=()=>{if(!current)return;group.remove(current);current.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});current=null;};
 function setTheme(theme,themeKey){
  const desired=REGIONAL_KEYS.includes(themeKey)?themeKey:REGIONAL_KEYS.includes(theme)?theme:'osmanli';if(desired===key&&current)return current;
  destroy();key=desired;current=BUILDERS[desired](builder());group.add(current);current.visible=visible;applyQuality();return current;
 }
 function applyQuality(){if(current)for(const m of current.children)m.visible=quality==='high'||!m.userData.detail;}
 function setQuality(v){quality=v==='low'?'low':'high';applyQuality();}
 function setVisible(v){visible=!!v;group.visible=visible;if(current)current.visible=visible;}
 function getStats(){const meshes=current?.children.filter(m=>m.visible)||[];return {...(current?.userData.stats||{pieces:0,triangles:0,drawCalls:0,violations:0}),activeTriangles:visible?meshes.reduce((n,m)=>n+m.geometry.getAttribute('position').count/3,0):0,activeDrawCalls:visible?meshes.length:0,key,visible,quality,signature:current?.userData.signature||''};}
 function dispose(){destroy();scene.remove(group);key=null;}
 return {group,setTheme,setVisible,setQuality,getStats,tick(){},dispose};
}
