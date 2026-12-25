import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Original decorative interpretations of the atlas material, not historic building replicas.
// Every piece is outside the drawing table (19.6 x 12.4). Only the active region is allocated.
// Five material batches maximum: opaque plaster/wood/cloth, glaze, ornament, metal and soft window light.
export const REGIONAL_KEYS=['osmanli','iran','cin','japon','hint','arabic','italya','meksika','afrika','amerika'];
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
 const bins={matte:[],glaze:[],decor:[],metal:[],glow:[],glass:[]};let pieces=0,violations=0;
 function piece(g,color,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,kind='matte'){
  const source=typeof g==='string'?primitives[g]:g,geo=source.index?source.toNonIndexed():source.clone();
  V.set(x,y,z);S.set(sx,sy,sz);E.set(rx,ry,rz);Q.setFromEuler(E);M.compose(V,Q,S);geo.applyMatrix4(M);
  for(const k of Object.keys(geo.attributes))if(!['position','normal'].includes(k))geo.deleteAttribute(k);
  if(!geo.attributes.normal)geo.computeVertexNormals();
  const p=geo.attributes.position,field=typeof color==='function',c=new THREE.Color(field?'#ffffff':color),rgb=new Float32Array(p.count*3);geo.computeBoundingBox();
  for(let i=0;i<p.count;i++){if(field)c.set(color(p.getX(i),p.getY(i),p.getZ(i),i));rgb[i*3]=c.r;rgb[i*3+1]=c.g;rgb[i*3+2]=c.b;}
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
   glass:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.14,metalness:0,clearcoat:1,clearcoatRoughness:.12,transparent:true,opacity:.78,depthWrite:false}),
  };let triangles=0,drawCalls=0;
  for(const [kind,list] of Object.entries(bins)){
   if(!list.length){mats[kind].dispose();continue;}const g=mergeGeometries(list);list.forEach(x=>x.dispose());g.computeBoundingSphere();g.computeBoundingBox();triangles+=g.getAttribute('position').count/3;
   const mesh=new THREE.Mesh(g,mats[kind]);mesh.name=kind+' merged';mesh.userData.detail=kind==='decor'||kind==='metal'||kind==='glass';if(kind==='glass')mesh.renderOrder=2;mesh.castShadow=false;mesh.receiveShadow=false;group.add(mesh);drawCalls++;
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

// The four extra studios are original game environments inspired by craft
// materials and visual cultures; they are not historical eb ru building claims.
const clamp01=n=>Math.max(0,Math.min(1,n));
function blendField(a,b,fn){const c1=new THREE.Color(a),c2=new THREE.Color(b),out=new THREE.Color();return (x,y,z)=>out.copy(c1).lerp(c2,clamp01(fn(x,y,z)));}
function rectangleSurface(b,x,y,z,w,h,field,kind='matte',sx=22,sy=18,wave=0){
 const g=new THREE.PlaneGeometry(w,h,sx,sy),p=g.attributes.position;
 if(wave){for(let i=0;i<p.count;i++)p.setZ(i,wave*Math.sin(p.getX(i)*4+p.getY(i)*.53)*Math.sin(p.getY(i)*2.1));p.needsUpdate=true;g.computeVertexNormals();}
 b.piece(g,field,x,y,z,1,1,1,0,0,0,kind);g.dispose();
}
function marbleVein(base,vein,phase){
 return blendField(base,vein,(x,y)=>{
  const t=y*3.7+x*1.73+.50*Math.sin(x*3.8+y*.6+phase)+.17*Math.sin(y*10.8-x*2.4)+phase;
  return .08+.20*Math.abs(Math.sin(x*.63+y*.37))+.60*Math.pow(Math.max(0,1-Math.abs(Math.sin(t))),7);
 });
}
function glassVessel(b,x,y,z,r,h,color,shape=0){
 const wide=shape===1?1.16:shape===2?.73:1;
 const profile=[[0,0],[r*.58,0],[r*wide,.19*h],[r*wide,.48*h],[r*.70,.68*h],[r*.40,.84*h],[r*.43,h],[r*.33,h],[r*.30,.85*h],[r*.59,.66*h],[r*wide*.82,.43*h],[r*.43,.09*h],[0,.09*h]].map(p=>new THREE.Vector2(...p));
 const g=new THREE.LatheGeometry(profile,20);b.piece(g,color,x,y,z,1,1,1,0,0,0,'glass');g.dispose();
}
function italy(b){
 const lime='#e5d9bd',marble='#eee4ce',stone='#c6ad8e',wine='#754d44',wood='#55392d',brass='#bd9c62',blue='#466c80',green='#6d9d97';
 b.rearPanel(21,7.80,F,lime);
 // Stoney Venetian palace-workshop dado, with actual raised framing and
 // procedurally veined marble relief panels (not photographs or replicas).
 for(let i=0;i<14;i++){
  const x=-9.45+i*1.45;
  b.box(x,F+1.05,-6.55,1.40,1.95,.12,stone,'glaze');
  rectangleSurface(b,x,F+1.06,-6.478,1.27,1.79,marbleVein(i%2?marble:'#d7bda5',i%2?'#837e79':'#89675c',i*.61),'glaze',20,18);
  b.box(x,F+1.06,-6.46,.028,1.85,.04,brass,'metal');
 }
 for(const y of [F+.13,F+2.15,F+2.31,3.44])b.box(0,y,-6.45,21,.12,.23,y>3?wine:stone);
 // Two deep round-arched canal-facing windows. Original silhouettes suggest
 // distant waterfront buildings behind mullions instead of reproducing art.
 for(const x of [-6.55,6.55]){
  b.framedArch(x,-1.67,4.88,5.01,stone,marble,'#456a74','round');
  b.box(x,-.28,-6.426,3.95,2.31,.035,'#90b5bd');
  const houses=['#d7b289','#cca28c','#cbb994','#bca1a0','#c5bb9e','#aeb29b'];
  for(let j=0;j<6;j++){const bx=x-1.64+j*.65,h=.49+.24*((j*7)%5);b.box(bx,-.92+h*.5,-6.40,.61,h,.035,houses[j]);b.polygon([[bx-.34,-.92+h],[bx,.14+h-.86],[bx+.34,-.92+h]],-6.379,wine);
   for(let k=0;k<2;k++)b.box(bx+(.17*k-.085),-.92+h*.55,-6.374,.09,.19,.018,'#57717a');}
  b.box(x,-1.04,-6.365,3.95,.78,.025,'#4d8d99','glaze');
  for(let j=0;j<12;j++){const xx=x-1.8+(j%6)*.64,yy=-1.34+Math.floor(j/6)*.35;b.box(xx,yy,-6.347,.43,.027,.025,j%3?'#8db8b4':'#b5c9aa');}
  for(const xx of [x-1.4,x,x+1.4])b.box(xx,.16,-6.32,.078,3.53,.079,wine);
  for(const yy of [-.67,.72])b.box(x,yy,-6.31,4.03,.075,.075,wine);
  // Raised stone voussoirs: genuine shallow three-dimensional blocks.
  for(let j=0;j<=10;j++){const a=j*Math.PI/10,xx=x+2.333*Math.cos(a),yy=.76+2.28*Math.sin(a);b.piece('box',j%2?'#d2b99a':'#e5d1ad',xx,yy,-6.44,.36,.44,.18,0,0,a-Math.PI/2);}
  b.box(x,-1.52,-6.35,4.74,.18,.22,marble,'glaze');
 }
 // Central glassmaker's arched display. Translucent lathed vessels with real
 // rounded shoulders and inner lips share one lightweight material draw.
 b.framedArch(0,-1.64,5.15,5.00,wine,brass,'#273d48','round');
 for(let row=0;row<3;row++){
  const yy=-1.44+row*1.13;b.box(0,yy,-6.52,4.26,.12,.35,wood);
  for(let j=0;j<5;j++){const h=.48+.12*((j+row)%3),r=.17+.018*((j*2+row)%3);glassVessel(b,-1.65+j*.825,yy+.065,-6.51,r,h,['#196ea2','#e4b250','#8f4b83','#35a795','#b7493e'][(j+row)%5],(j+row)%3);}
 }
 b.floorEdges('#c8b49b',wine,'#eee0c1','grid');
 b.sideCredenza(-1,wood,brass,null);b.sideCredenza(1,wood,brass,'books');
 // Side bookbinding press with real screw, cross-handle and paper block.
 const x=-11.1,y=-1.77,z=-2.80;
 b.box(x,y,z,1.32,.19,1.25,wood);for(const xx of [x-.52,x+.52])b.rod([xx,y+.10,z],[xx,y+1.02,z],.057,brass,'metal');
 b.box(x,y+1.03,z,1.35,.17,.49,wood);b.rod([x,y+.29,z],[x,y+1.32,z],.09,'#685c47','metal');
 b.rod([x-.36,y+1.29,z],[x+.36,y+1.29,z],.044,brass,'metal');
 for(let j=0;j<6;j++)b.box(x,y+.13+j*.037,z,1.03,.029,.83,j===5?'#805d4d':'#e2d4b6');
 return b.finish('italya','Venetian glassmaker: translucent lathed Murano-inspired vessels, veined marble dado, canal arch windows and wooden book press');
}
function papelPanel(b,x,y,z,color){
 const s=new THREE.Shape();s.moveTo(-.93,.42);s.lineTo(.93,.42);s.lineTo(.93,-.18);
 for(let j=0;j<6;j++){const a=.93-j*.31;s.quadraticCurveTo(a-.155,-.50,a-.31,-.19);}
 s.lineTo(-.93,.42);s.closePath();
 for(let j=0;j<5;j++){const xx=-.64+j*.32,hole=new THREE.Path();hole.moveTo(xx,.23);hole.lineTo(xx+.09,.10);hole.lineTo(xx,-.04);hole.lineTo(xx-.09,.10);hole.closePath();s.holes.push(hole);}
 for(let j=0;j<4;j++){const hole=new THREE.Path();hole.absarc(-.48+j*.32,-.15,.057,0,Math.PI*2,true);s.holes.push(hole);}
 const g=new THREE.ShapeGeometry(s,8);b.piece(g,color,x,y,z,1,1,1,0,0,0,'decor');g.dispose();
}
function alebrije(b,x,y,z,palette,winged=false){
 // An invented painted wooden creature: actual rounded torso, face, carved
 // horns/ears, legs and bent tail. Not a copy of an artist's alebrije.
 const [primary,secondary,accent,dark]=palette;
 const stripes=blendField(primary,secondary,(xx,yy,zz)=>Math.pow(.5+.5*Math.sin(zz*17+yy*6+xx*4),3));
 b.piece('sphere',stripes,x,y+.36,z,.43,.31,.60,0,0,.03,'glaze');
 const headZ=z+.58,headY=y+.63;
 b.piece('sphere',accent,x,headY,headZ,.265,.25,.29,0,0,0,'glaze');
 b.piece('sphere',secondary,x,headY-.08,headZ+.225,.21,.13,.21,0,0,0,'glaze');
 for(const sign of [-1,1]){
  b.piece('sphere',dark,x+sign*.14,headY+.067,headZ+.209,.062,.062,.060,0,0,0,'decor');
  b.piece('sphere','#f6e7a6',x+sign*.145,headY+.080,headZ+.253,.026,.025,.018,0,0,0,'decor');
  b.piece('cone',secondary,x+sign*.164,headY+.325,headZ-.028,.095,.39,.10,0,0,sign*.24,'glaze');
  for(const zz of [z-.37,z+.33]){b.rod([x+sign*.25,y+.28,zz],[x+sign*.27,y+.035,zz+.07],.058,primary,'glaze');b.piece('sphere',dark,x+sign*.27,y+.047,zz+.13,.083,.048,.12,0,0,0,'glaze');}
  for(let j=0;j<7;j++){const a=j*Math.PI/7,zz=z-.48+j*.15;b.piece('sphere',j%2?accent:'#f5cf5f',x+sign*.395*Math.sin(a+.35),y+.49+.012*Math.cos(j*2),zz,.042,.035,.042,0,0,0,'decor');}
  if(winged){b.piece('sphere',secondary,x+sign*.40,y+.48,z-.12,.23,.095,.44,0,sign*.26,sign*.55,'glaze');b.piece('sphere',accent,x+sign*.47,y+.53,z-.16,.105,.051,.27,0,sign*.26,sign*.55,'decor');}
 }
 const path=new THREE.CatmullRomCurve3([[x,y+.39,z-.51],[x+.17,y+.46,z-.73],[x+.27,y+.78,z-.89],[x+.12,y+.91,z-1]].map(p=>new THREE.Vector3(...p)));
 const tail=new THREE.TubeGeometry(path,12,.052,8,false);b.piece(tail,secondary,0,0,0,1,1,1,0,0,0,'glaze');tail.dispose();
}
function mexico(b){
 const adobe='#c8966d',lime='#e4bc86',clay='#a85b3c',cobalt='#205b8b',turq='#218c83',orange='#eea83e',wood='#6e4730';
 b.rearPanel(21,7.80,F,adobe);
 // Limewashed adobe relief and hand-painted geometric ceramic border.
 for(let row=0;row<5;row++)for(let i=0;i<22;i++){const x=-10.15+i*.94+(row%2?.17:0);if(x>10.3)continue;b.box(x,F+.34+row*.45,-6.56,.91,.42,.11,[adobe,'#c18b62','#d4a57b','#cea075'][(i+row*3)%4]);}
 for(let i=0;i<17;i++)b.quadrantTile(-9.6+i*1.2,F+2.50,-6.49,1.16,i%3===0?cobalt:lime,i%2?turq:clay,orange,i%2?'star':'floral');
 for(const yy of [F+.12,F+3.12,3.49])b.box(0,yy,-6.42,21,.12,.17,wood);
 // Original pierced paper garland: geometric cutouts are actual holes.
 b.rod([-10,3.34,-6.33],[10,3.34,-6.33],.025,'#46382d');
 for(let j=0;j<10;j++)papelPanel(b,-8.7+j*1.93,2.86+.09*Math.sin(j*.9),-6.315,['#d74339','#e6b23d','#238d85','#37699e','#bd5989'][j%5]);
 // Central recessed display with large, hand-painted floral ornaments and
 // actual shelves for clay pigment pots.
 b.framedArch(0,-.52,7.55,3.74,clay,orange,'#254e57','round');
 b.medallion(0,1.49,-6.384,1.17,10,orange,'#d3483d');
 for(const x of [-2.25,2.25]){b.medallion(x,.83,-6.38,.60,8,turq,orange);b.star(x,1.83,-6.375,.54,8,'#e7cc65',.45);}
 b.box(0,-.33,-6.41,6.92,.14,.28,wood);
 for(let j=0;j<7;j++)b.vessel(-2.80+j*.93,-.25,-6.52,.16,.32+(j%3)*.09,[cobalt,turq,clay,orange][j%4]);
 b.floorEdges('#be8b55',clay,cobalt,'grid');b.sideCredenza(-1,wood,clay,null);b.sideCredenza(1,wood,cobalt,null);
 alebrije(b,-11.10,-1.81,-2.8,['#2c9887','#d94544','#f3bc49','#234e6a'],false);
 alebrije(b,11.10,-1.81,-2.8,['#7353a6','#3885ae','#e9a349','#244c40'],true);
 for(const x of [-11.10,11.10]){b.vessel(x,-1.81,-1.63,.21,.40,clay);b.vessel(x,-1.81,-4.02,.21,.39,turq);}
 return b.finish('meksika','Original Oaxacan-inspired craft room: carved fantastical wooden alebrije figures, pierced paper garland, adobe and painted clay pigment shelves');
}
function wovenPattern(baseColors,shift=0){
 const palette=baseColors.map(c=>new THREE.Color(c)),out=new THREE.Color(),n=palette.length;
 return (x,y)=>{const ix=Math.floor((x+30)*5.4),iy=Math.floor((y+30)*7.4),stripe=((ix%9)+9)%9,zig=Math.abs(((iy+ix*2+shift*3)%14+14)%14-7);
  const block=(Math.floor(ix/9)+Math.floor(iy/8)+shift+n*9)%n,j=(stripe===0||stripe===8)?0:zig<2?1:((stripe+iy)%5===0?(block+2)%n:block);
  const fibre=.035*Math.sin(x*65+y*3)+.018*Math.sin(y*81+x*4);return out.copy(palette[j]).multiplyScalar(.97+fibre);
 };
}
function basket(b,x,y,z,r,h,color,accent){
 const pts=[[0,0],[r*.64,0],[r*.80,h*.18],[r*.95,h*.55],[r,h],[r*.91,h],[r*.85,h*.44],[r*.55,h*.07],[0,h*.07]].map(p=>new THREE.Vector2(...p));
 const g=new THREE.LatheGeometry(pts,16);b.piece(g,color,x,y,z,1,1,1,0,0,0,'matte');g.dispose();
 for(let j=1;j<=3;j++)b.piece('ring',j===2?accent:color,x,y+h*j*.22,z,r*(.76+j*.075),r*(.76+j*.075),1,-Math.PI/2,0,0,'decor');
}
function africa(b){
 // West African textile/earth-material references interpreted as an invented
 // craft studio; no single design purports to represent the continent.
 const earth='#b48258',clay='#9b603b',sand='#d2ac77',indigo='#314c62',wood='#583b2a',gold='#c89a43';
 b.rearPanel(21,7.8,F,earth);
 for(let i=0;i<14;i++){const x=-9.45+i*1.45;b.box(x,F+1.03,-6.54,1.38,1.93,.14,i%3===0?clay:earth);rectangleSurface(b,x,F+1.02,-6.46,1.27,1.78,blendField(earth,sand,(xx,yy)=>.14+.11*Math.sin(xx*7+yy*9)+.09*Math.cos(yy*15+xx*13)),'matte',12,14);}
 for(const y of [F+.14,F+2.10,3.43])b.box(0,y,-6.44,21,.16,.25,wood);
 // Three tactile hanging textile panels, with raised thread-like relief
 // and original strip/zigzag geometry, no copied motifs or claims of origin.
 for(const [i,x] of [-6.55,0,6.55].entries()){
  b.box(x,.79,-6.55,5.02,4.90,.12,wood);
  rectangleSurface(b,x,.78,-6.446,4.73,4.64,wovenPattern(['#322f2b','#ddae4c','#a44a39','#416e68','#3d5770','#d0a76a'],i),'matte',45,52,.028);
  for(const y of [-1.61,3.10])b.rod([x-2.48,y,-6.34],[x+2.48,y,-6.34],.052,wood);
  for(let j=0;j<12;j++){const xx=x-2.16+j*.39;b.rod([xx,-1.60,-6.35],[xx+.035,-1.79-.07*(j%2),-6.35],.022,j%3===0?gold:indigo);}
 }
 for(const x of [-9.62,-3.28,3.28,9.62]){b.box(x,.08,-6.53,.34,7.38,.24,wood);for(let j=0;j<5;j++)b.box(x,-2.66+j*1.05,-6.37,.52,.075,.16,gold);}
 b.floorEdges('#ae7850',wood,gold,'carpet');b.sideCredenza(-1,wood,clay,null);b.sideCredenza(1,wood,clay,null);
 // A miniature standing wooden loom with individually represented warp and
 // woven weft strips, entirely outside the central working surface.
 const x=-11.10,y=-1.72,z=-2.83;
 for(const xx of [x-.69,x+.69])b.rod([xx,y,z],[xx,y+1.74,z],.05,wood);
 for(const yy of [y+.13,y+1.58])b.rod([x-.73,yy,z],[x+.73,yy,z],.056,wood);
 for(let j=0;j<17;j++){const xx=x-.60+j*.075;b.rod([xx,y+.18,z+.035],[xx,y+1.53,z+.035],.0105,j%4===0?gold:'#e4cca0');}
 for(let j=0;j<12;j++){const yy=y+.29+j*.069;b.box(x,yy,z+.053,1.21,.062,.036,[indigo,gold,clay,'#44786a'][(j+Math.floor(j/3))%4]);}
 b.rod([x-.67,y+.91,z+.07],[x+.67,y+.91,z+.07],.027,wood);
 // Natural-earth and reed tools on the opposite cabinet: lathed gourds,
 // baskets with ring banding, wooden bowl and colored material swatches.
 basket(b,11.10,-1.82,-3.52,.37,.56,'#b99452',indigo);
 basket(b,11.10,-1.82,-1.84,.31,.42,'#c6a16b',clay);
 b.piece('sphere',blendField('#c69c43','#8a5a28',(xx,yy,zz)=>.23+.18*Math.sin(zz*15+yy*11)),11.1,-1.49,-2.65,.29,.33,.27,0,0,0,'glaze');
 b.piece('cyl','#3f3024',11.1,-1.17,-2.65,.105,.07,.10,0,0,0);
 return b.finish('afrika','Invented West African-inspired earth-and-textile studio: tactile woven strip panels, individual warp loom, reed baskets and natural gourd vessels');
}
function fluidCanvasField(){
 const palette=['#253452','#387bb0','#42b0ad','#df5d6f','#eeaa46','#b974c1','#ede2b5'].map(c=>new THREE.Color(c)),out=new THREE.Color();
 return (x,y)=>{const a=x*.83+y*.68+.56*Math.sin(y*2-x*.6)+.28*Math.sin(x*2.9+y*1.8),q=.5+.5*Math.sin(a*3.1+.42*Math.cos(a*6.5)),t=q*(palette.length-1),i=Math.min(palette.length-2,Math.floor(t));return out.copy(palette[i]).lerp(palette[i+1],t-i);};
}
function usa(b){
 const brick='#8d5547',mortar='#4e4542',steel='#30383c',concrete='#85817b',chalk='#ddd5bf',wood='#795d45';
 b.rearPanel(21,7.8,F,mortar);
 // Contemporary industrial artist's loft: individually modeled brick courses
 // keep depth/light variation rather than using a copied wall photograph.
 for(let row=0;row<14;row++)for(let col=0;col<24;col++){const x=-10.06+col*.88+(row%2?.40:0);if(x>10.4)continue;b.box(x,F+.25+row*.54,-6.60,.84,.50,.10,[brick,'#9e6753','#905e4d','#ad725e','#835043'][(row*3+col)%5]);}
 b.box(0,3.48,-6.43,21,.37,.29,steel,'metal');
 for(const x of [-9.8,-3.6,3.6,9.8])b.box(x,.03,-6.47,.28,7.46,.28,steel,'metal');
 // Large steel windows with an original skyline depiction.
 for(const x of [-6.58,6.58]){
  b.box(x,.36,-6.55,5.45,6.01,.13,steel,'metal');
  rectangleSurface(b,x,.37,-6.476,5.22,5.78,blendField('#8097a5','#b5c7ce',(xx,yy)=>.43+.13*yy),'glow',8,14);
  for(let j=0;j<9;j++){const xx=x-2.25+j*.55,h=.60+((j*7)%8)*.24;b.box(xx,-2.38+h*.5,-6.425,.49,h,.06,['#4d626b','#76858c','#697980','#53656d'][j%4]);
   for(let k=0;k<3;k++)b.box(xx,-2.18+k*.27,-6.388,.075,.13,.014,'#acbcc0');}
  for(const xx of [x-2.53,x-1.25,x,x+1.25,x+2.53])b.box(xx,.37,-6.34,.095,5.78,.10,steel,'metal');
  for(const yy of [-2.52,-.58,1.35,3.24])b.box(x,yy,-6.33,5.20,.095,.10,steel,'metal');
  b.box(x,-2.60,-6.36,5.53,.20,.20,concrete);
 }
 // Stretched canvas bearing an original abstract fluid-color composition,
 // not a reproduction of protected contemporary artwork.
 b.box(0,.88,-6.52,6.40,4.62,.18,wood);b.box(0,.88,-6.42,6.18,4.40,.05,chalk);
 rectangleSurface(b,0,.88,-6.388,5.99,4.21,fluidCanvasField(),'glaze',48,36,.009);
 // Drip channels and bright neon-like practical strips flanking canvas.
 for(const x of [-3.32,3.32]){b.rod([x,-1.28,-6.34],[x,2.99,-6.34],.045,'#a1d3d5','glow');b.box(x,2.99,-6.37,.13,.13,.12,steel,'metal');}
 for(let row=0;row<2;row++){const yy=-3.67+row*.93;b.box(0,yy,-6.44,6.52,.13,.26,steel,'metal');for(let i=0;i<11;i++){const x=-2.89+i*.575,r=.14;b.piece('cyl',['#d54d6f','#3aa2ac','#efa752','#6c67b6','#31587c'][(i+row)%5],x,yy+.23,-6.51,r,.32,r,0,0,0,'glaze');b.piece('cyl','#c0baa6',x,yy+.405,-6.51,r*.93,.04,r*.93,0,0,0,'metal');}}
 b.floorEdges(concrete,steel,'#bba77c','grid');b.sideCredenza(-1,steel,wood,null);b.sideCredenza(1,steel,concrete,null);
 for(let j=0;j<5;j++){const z=-4.02+j*.52;b.piece('cyl',['#ca4f57','#45a4b0','#e2b349','#8a6ac1','#296b83'][j],-11.10,-1.51,z,.21,.52,.21,0,0,0,'glaze');b.piece('cyl','#d0c8b7',-11.10,-1.23,z,.22,.05,.22,0,0,0,'metal');}
 for(let j=0;j<7;j++)b.box(11.10,-1.80+j*.045,-3.12,1.21,.039,1.47,j%2?'#e2d9c6':'#c8c7bb');
 for(let i=0;i<3;i++)b.piece('cyl','#dbd2c1',11.10,-1.69,-1.85+i*.28,.13,1.10,.13,0,0,Math.PI/2);
 return b.finish('amerika','Invented US contemporary industrial art loft: relief brickwork, steel skyline windows, original fluid-pour canvas, practical neon strips and pigment storage');
}

const BUILDERS={osmanli:ottoman,iran,cin:china,japon:japan,hint:india,arabic,italya:italy,meksika:mexico,afrika:africa,amerika:usa};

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
