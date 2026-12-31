import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const EBRU_ASPECT=1.5;
export const TOOL_IDS=Object.freeze(['drop','pipette','spray','broad','comb','air','ring']);
const TOOL_LABEL={drop:'Biz · damla ve çekiş',pipette:'Cam pipet',spray:'At kılı serpme fırçası',broad:'Yassı fırça',comb:'İnce tarak',air:'Üfleme borusu',ring:'Halka'};
const aliases={needle:'drop',swirl:'drop',soap:'pipette',dispersant:'ring'};
const TAU=Math.PI*2;
const DEFAULT_PALETTE=[0x153f50,0x2b8884,0xb94738,0xcda05a,0x46644b,0xf2e3bf];
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const random=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const c=(n)=>new THREE.Color(n);
// Smooth seeded value noise at multiple spatial scales, not a photographic
// asset or a repeating sine texture.  Integer lattice hash is deterministic.
function latticeNoise(x,y,seed=0){
 const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
 const h=(i,j)=>{let z=Math.imul(i+seed,374761393)+Math.imul(j,668265263)|0;z=Math.imul(z^(z>>>13),1274126177);return ((z^(z>>>16))>>>0)/4294967295;};
 const t=u*u*(3-2*u),q=v*v*(3-2*v);
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(h(a,b),h(a+1,b),t),THREE.MathUtils.lerp(h(a,b+1),h(a+1,b+1),t),q)-.5;
}
const canvasFor=(w,h=w)=>{const cn=document.createElement('canvas');cn.width=w;cn.height=h;return cn;};

function makeMap(kind, size=512){
 const cn=canvasFor(size),g=cn.getContext('2d'),pixels=g.createImageData(size,size),rng=random({'wood':628,'liner':638,'linen':11,'steel':59,'plaster':583,'copper':167,'stone':713,'black':940,'leather':586,'floor':570}[kind]??71);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const j=(y*size+x)*4,u=x/size,v=y/size,n=rng()-.5;let rgb;
  if(kind==='wood'){
   // Quarter-sawn walnut with elongated vessels, latewood bands, curved
   // cathedral figure around a knot and individually tinted joined boards.
   const plank=Math.min(3,Math.floor(v*4)),pv=v*4-plank,phase=plank*2.71;
   const dx=u-(.19+.16*(plank%3)),dy=pv-.47,kn=Math.exp(-(dx*dx*72+dy*dy*4));
   const band=pv+.13*Math.sin(u*4.4+phase)+.11*latticeNoise(u*3.6,pv*2.8+phase,41)+.09*kn*Math.tanh(dy*8)+.018*latticeNoise(u*17,pv*8,plank+7);
   const wave=Math.sin(63*band+2.7*latticeNoise(u*6,pv*14,plank+3));
   const late=Math.pow(Math.max(0,Math.sin(87*band+3*phase)),9),pore=Math.pow(Math.max(0,Math.sin(219*band+7*latticeNoise(u*22,pv*8,13))),16);
   const elongated=latticeNoise(u*48,band*125,69)*5.4+Math.min(0,latticeNoise(u*70,band*190,81))*5;
   const figure=latticeNoise(u*2.3,pv*8+phase,20)*13+latticeNoise(u*8,pv*7,31)*4;
   const core=Math.exp(-(dx*dx*420+dy*dy*28))*-10,seam=Math.min(pv,1-pv)<.0035?-12:0;
   const a=[-3,3,-1,2][plank]+wave*1.65-late*4.1-pore*2.7+elongated*.65+figure+core*.45+seam*.6+n*1.25;
   rgb=[85+a*1.23,58+a*.87,37+a*.64];
  } else if(kind==='liner'){
   // A neutral hand-finished metal liner, with broad clouded patina
   // and directional fine scratches, discernible through clear mucilage.
   const cloud=latticeNoise(u*5,v*6,19)*13+latticeNoise(u*19,v*19,26)*4.8;
   const abrasion=latticeNoise(u*6,v*155,35)*3.8,patina=latticeNoise(u*3,v*3,62)*7;
   const a=cloud+abrasion+patina+n*.9;rgb=[147+a,147+a*.96,137+a*.87];
  } else if(kind==='copper'){
   const warp=latticeNoise(u*8,v*8,87)*13+latticeNoise(u*35,v*31,10)*5;
   const d=Math.sin((u+v*.028)*600)*.9;const a=warp+d+n*1.2;rgb=[162+a,108+a*.71,75+a*.58];
  } else if(kind==='stone'){
   const wv=v+.18*latticeNoise(u*2.5,v*2.6,33)+.052*latticeNoise(u*8,v*8,9),vein=Math.pow(.5+.5*Math.sin(wv*17+u*7),21);
   const cloud=latticeNoise(u*8,v*8,48)*14+latticeNoise(u*27,v*24,37)*4;const a=cloud-vein*17+n*1.3;rgb=[201+a,195+a*.94,180+a*.84];
  } else if(kind==='black'){
   const a=latticeNoise(u*9,v*9,77)*4+latticeNoise(u*24,v*46,91)*2+n*1.5;rgb=[31+a,33+a,31+a];
  } else if(kind==='floor'){
   // Honed stone slab: subtle mineral clouding and a narrow mortar joint.
   const edge=Math.min(u,1-u,v,1-v),joint=edge<.008?-20:0,bevel=Math.exp(-Math.pow((edge-.010)*350,2))*3.5;
   const a=latticeNoise(u*4,v*4,25)*9+latticeNoise(u*27,v*24,91)*4+n*1.8+joint+bevel;rgb=[149+a,144+a*.95,133+a*.85];
  } else if(kind==='leather'){
   const a=latticeNoise(u*13,v*13,89)*5+latticeNoise(u*120,v*120,73)*3.8+n*3.3;rgb=[43+a,42+a*.94,35+a*.80];
  } else if(kind==='linen'){
   const weave=7*(Math.sin(x*Math.PI*.5)*Math.cos(y*Math.PI*.5))+3*Math.sin(y*Math.PI*.6)+n*9;
   const fade=5*latticeNoise(u*11,v*13,9)+2*latticeNoise(u*38,v*38,11);rgb=[47+weave+fade,58+weave+fade,48+weave*.92+fade];
  } else if(kind==='steel'){
   const warp=y+.9*Math.sin(x*.015+y*.037)+.6*Math.sin(x*.027);
   const brushed=2.3*Math.sin(warp*1.08+1.1*Math.sin(warp*.23))+1.3*Math.sin(warp*2.83+x*.008)+4*latticeNoise(u*6,v*8,31)+2*latticeNoise(u*11,v*95,39);
   rgb=[183+brushed+n*3,186+brushed+n*3,182+brushed+n*3];
  } else {
   const a=latticeNoise(u*4,v*4,7)*9+latticeNoise(u*27,v*22,96)*4.6+n*4;rgb=[163+a,151+a,133+a*.8];
  }
  pixels.data[j]=rgb[0];pixels.data[j+1]=rgb[1];pixels.data[j+2]=rgb[2];pixels.data[j+3]=255;
 }
 g.putImageData(pixels,0,0);
 if(kind==='steel'){
  for(let i=0;i<140;i++){const x=rng()*size,y=rng()*size;g.strokeStyle=i%4?'rgba(39,45,47,.045)':'rgba(255,255,255,.09)';g.lineWidth=.3+rng()*.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+5+rng()*82,y+(rng()-.5)*1.1);g.stroke();}
 }
 const tx=new THREE.CanvasTexture(cn);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;return tx;
}
function makeBump(kind,size=256){const source=makeMap(kind,size);source.colorSpace=THREE.NoColorSpace;return source;}
function derivedMap(source,kind,mode,size=256){
 const cn=canvasFor(size),g=cn.getContext('2d');g.drawImage(source.image,0,0,size,size);const a=g.getImageData(0,0,size,size);
 const constants={wood:[85,171,2.1],steel:[183,98,5],linen:[47,233,2],leather:[43,207,3]};
 const [base,rough,amp]=constants[kind]??[128,158,2];
 for(let j=0;j<a.data.length;j+=4){const d=a.data[j]-base,n=(j/4);const fine=latticeNoise((n%size)/4,Math.floor(n/size)/4,57)*4;const q=mode==='height'?128+d*amp+fine:rough-d*(kind==='steel'?2.3:1.4)+fine;const v=clamp(q,0,255);a.data[j]=a.data[j+1]=a.data[j+2]=v;}
 g.putImageData(a,0,0);const tex=new THREE.CanvasTexture(cn);tex.colorSpace=THREE.NoColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.copy(source.repeat);tex.anisotropy=4;return tex;
}
function glazedCeramicMap(variant=0){
 const cn=canvasFor(512,256),g=cn.getContext('2d'),rng=random(367+variant*59),p=g.createImageData(cn.width,cn.height);
 const base=[[227,220,201],[202,211,201],[228,216,196],[224,220,211]][variant%4];
 for(let y=0;y<cn.height;y++)for(let x=0;x<cn.width;x++){const i=(y*cn.width+x)*4,u=x/cn.width,v=y/cn.height,shade=latticeNoise(u*14,v*18,41)*4+latticeNoise(u*58,v*31,96)*2+(rng()-.5)*2; p.data.set([base[0]+shade,base[1]+shade,base[2]+shade,255],i);}
 g.putImageData(p,0,0);
 // Original hand-painted underglaze designs inspired by traditional Ottoman craft,
 // varied by vessel. Deliberately distinguish slipware, vine and floral bands.
 const ink=['#456075','#386d6a','#9b6250','#35566d'][variant%4];
 g.strokeStyle=ink;g.lineWidth=variant===3?1.7:2.2;
 const bands=variant===1?[51,129]:variant===2?[51,59,131,138]:[54,61,125,136];
 for(let row of bands){g.beginPath();g.moveTo(0,row);for(let x=8;x<=512;x+=8)g.lineTo(x,row+.65*latticeNoise(x/33,row,variant+32));g.stroke();}
 if(variant!==1)for(let i=0;i<(variant===2?6:8);i++){
  const count=variant===2?6:8,x=(i+.5)*512/count;g.save();g.translate(x,93+rng()*2-1);g.rotate((rng()-.5)*.16);g.strokeStyle=ink;g.fillStyle=['#527787','#487e71','#ac7658','#64829a'][variant%4];g.lineWidth=1.4;
  if(variant===2){
   g.beginPath();g.moveTo(0,17);g.quadraticCurveTo(-4,1,0,-8);g.stroke();
   g.beginPath();g.moveTo(0,-7);g.bezierCurveTo(-13,-13,-8,-20,-3,-24);g.lineTo(0,-19);g.lineTo(3,-24);g.bezierCurveTo(8,-20,13,-13,0,-7);g.fill();g.stroke();
   for(const side of [-1,1]){g.beginPath();g.moveTo(0,11);g.quadraticCurveTo(side*13,-2,side*15,4);g.quadraticCurveTo(side*7,12,0,11);g.fill();g.stroke();}
  } else {
   for(let j=0;j<(variant===3?3:4);j++){g.save();g.rotate(j*TAU/(variant===3?3:4));g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-9,-6,0,-14);g.quadraticCurveTo(9,-6,0,0);g.fill();g.stroke();g.restore();}
   g.fillStyle='#c2936b';g.beginPath();g.arc(0,0,2.4,0,TAU);g.fill();
  }
  g.restore();
 }
 const tex=new THREE.CanvasTexture(cn);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function shadowMap(){
 const cn=canvasFor(96),g=cn.getContext('2d'),r=g.createRadialGradient(48,48,5,48,48,48);r.addColorStop(0,'rgba(0,0,0,.56)');r.addColorStop(.32,'rgba(0,0,0,.39)');r.addColorStop(.69,'rgba(0,0,0,.09)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,96,96);return new THREE.CanvasTexture(cn);
}
function shapeRound(w,d,r){
 let x=-w/2,y=-d/2;const s=new THREE.Shape();
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
 s.lineTo(x+w,y+d-r);s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);s.lineTo(x+r,y+d);s.quadraticCurveTo(x,y+d,x,y+d-r);
 s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);s.closePath();return s;
}
function roundedRing(w,d,t,r,depth,bevel){
 const s=shapeRound(w,d,r),inside=shapeRound(w-2*t,d-2*t,Math.max(.001,r-t*.35));
 const path=new THREE.Path(inside.getPoints(12).reverse());path.closePath();s.holes.push(path);
 const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSegments:4,bevelSize:bevel,bevelThickness:bevel,curveSegments:12,steps:1});g.rotateX(-Math.PI/2);return g;
}
function surfaceGeometry(w,d,r){
 const g=new THREE.ShapeGeometry(shapeRound(w,d,r),16),p=g.getAttribute('position'),uv=g.getAttribute('uv');for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/d+.5);g.rotateX(-Math.PI/2);return g;
}
function material(color,roughness=.65,metalness=0,map=null){return new THREE.MeshStandardMaterial({color,roughness,metalness,map});}
function makeMesh(parent,g,m,x=0,y=0,z=0,cast=true){
 const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o;
}
function rounded(parent,w,h,d,x,y,z,mat,r=.003){return makeMesh(parent,new RoundedBoxGeometry(w,h,d,3,Math.min(r,w*.45,h*.45,d*.45)),mat,x,y,z);}
function rod(parent,a,b,r0,r1,mat,facets=12){
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A),o=makeMesh(parent,new THREE.CylinderGeometry(r1,r0,v.length(),facets,1,false),mat,...A.clone().add(B).multiplyScalar(.5).toArray());
 o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return o;
}
function ring(parent,r,thick,x,y,z,mat){const o=makeMesh(parent,new THREE.TorusGeometry(r,thick,8,42),mat,x,y,z);o.rotation.x=-Math.PI/2;return o;}
function clothSheet(parent,w,d,x,y,z,mat,phase=0){
 const g=new THREE.PlaneGeometry(w,d,18,12);g.rotateX(-Math.PI/2);const a=g.getAttribute('position');
 for(let i=0;i<a.count;i++){const u=a.getX(i)/w+.5,v=a.getZ(i)/d+.5;
  const crease=Math.exp(-Math.pow((u-.44)*20,2))*.0018,edge=Math.pow(Math.abs(u-.5)*2,6)*Math.sin(v*14+phase)*.0011;
  a.setY(i,.0006*Math.sin(u*16+v*8+phase)+.00045*Math.cos(v*18-phase)+crease+edge);}
 g.computeVertexNormals();return makeMesh(parent,g,mat,x,y,z);
}
function ovalShadow(parent,x,z,w,d,mat,y=.0005){const o=makeMesh(parent,new THREE.PlaneGeometry(w,d),mat,x,y,z,false);o.rotation.x=-Math.PI/2;o.receiveShadow=false;}
function buildBristles(group,{x0,x1,y=.008,width=.028,thick=.005,count=92,seed=4,fan=1,round=false}={}){
 // Volumetric two-dimensional bristle bundle, independently bent and tapered.
 const rng=random(seed),parts=[],cols=['#362e26','#564337','#785a40','#94724f','#aa875d'].map(c),diff=new THREE.Color();
 for(let i=0;i<count;i++){
  let u=0,v=0;
  if(round){const phi=i*2.39996323,r=Math.sqrt((i+.5)/count);u=Math.cos(phi)*r;v=Math.sin(phi)*r;}
  else {u=((i%Math.ceil(count/6))+.5)/Math.ceil(count/6)*2-1;v=(Math.floor(i/Math.ceil(count/6))+.5)/6*2-1;}
  const z=u*width*.5+(rng()-.5)*.0008,dy=v*thick*.5+(rng()-.5)*.0007;
  const from=new THREE.Vector3(x0,y+dy,z*(round?.33:.88)),end=new THREE.Vector3(x1+(rng()-.5)*.006,y+dy*.52-.0014,z*fan);
  const mid=from.clone().lerp(end,.55);mid.y+=.0017+(rng()-.5)*.0018;
  const curve=new THREE.QuadraticBezierCurve3(from,mid,end),g=new THREE.TubeGeometry(curve,5,.00020+rng()*.00018,4,false);
  const attr=g.getAttribute('position'),colors=new Float32Array(attr.count*3);
  diff.copy(cols[i%cols.length]);
  for(let j=0;j<attr.count;j++){
   const row=Math.floor(j/5),t=row/5,q=curve.getPointAt(t),taper=1-.83*Math.pow(t,3);
   attr.setXYZ(j,q.x+(attr.getX(j)-q.x)*taper,q.y+(attr.getY(j)-q.y)*taper,q.z+(attr.getZ(j)-q.z)*taper);
   const tone=.66+.39*t;colors[j*3]=diff.r*tone;colors[j*3+1]=diff.g*tone;colors[j*3+2]=diff.b*tone;
  }
  g.computeVertexNormals();g.setAttribute('color',new THREE.BufferAttribute(colors,3));parts.push(g);
 }
 const merged=mergeGeometries(parts);parts.forEach(g=>g.dispose());makeMesh(group,merged,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:0}));return count;
}
function turnedHandle(group,mat,x0,x1,y,z,r0=.0049,r1=.0035){
 const L=x1-x0,profile=[[0,0],[r0*.82,0],[r0,.018*L],[r0*.96,.09*L],[r0*.83,.18*L],[r0*.94,.31*L],[r0*1.04,.45*L],[r0*.97,.60*L],[r1*1.15,.83*L],[r1,.95*L],[r1*.75,L],[0,L]].map(p=>new THREE.Vector2(...p));
 const o=makeMesh(group,new THREE.LatheGeometry(profile,24),mat,x0,y,z);o.rotation.z=-Math.PI/2;return o;
}
/** Compute read-only pigment classification for a legacy RGB composite.
 * Optional coverage is one byte (red) per pixel with 0=bare; 1..255 is pigment.
 * When unavailable, equality with the provided ground colour is conservative.
 * Nonzero mask pixels retain the canvas RGB, including near-background AA edges.
 */
export function paintMask(rgba,width,height,ground=0xeee4cc,explicitRGBA=null){
 if(!(rgba instanceof Uint8ClampedArray||rgba instanceof Uint8Array)||rgba.length!==width*height*4)throw Error('Canvas pixel size mismatch');
 if(explicitRGBA&&explicitRGBA.length!==rgba.length)throw Error('Coverage canvas size mismatch');
 let r=(ground>>>16)&255,b=(ground>>>8)&255,z=ground&255,bareCount=0;const mask=new Uint8Array(width*height);
 for(let p=0,i=0;p<mask.length;p++,i+=4){const painted=explicitRGBA?explicitRGBA[i]!==0:rgba[i]!==r||rgba[i+1]!==b||rgba[i+2]!==z;mask[p]=painted?255:0;if(!painted)bareCount++;}
 return {mask,bareCount,paintedCount:mask.length-bareCount,method:explicitRGBA?'explicit-coverage':'exact-ground'};
}
const WATER_Y=.0198,FLOOR_Y=.006;
export const LINER_STYLES=Object.freeze(['metal','copper','stone','wood','black']);
function waterShader({paint,mask,liner,materialTex,W,D,ground}){
 const vertexShader=`
 varying vec2 vUV; varying vec3 vWorld;
 void main(){vUV=uv; vWorld=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`;
 const fragmentShader=`
 uniform sampler2D paintTex,paintMask,linerTex,materialTex;
 uniform vec2 materialSize;uniform float materialMode;uniform vec3 groundColor;
 uniform vec3 viewDir;
 uniform float isTop,clarity,filmFinish;
 varying vec2 vUV;varying vec3 vWorld;
 float hash2(vec2 p){return fract(sin(dot(p,vec2(117.13,237.27)))*43758.5453);}
 float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+vec2(1.,1.)),f.x),f.y);}
 // Real rear window lies at z=-.35 m (same location as scene and PMREM source).
 // Angular Fresnel from metal-free water, with soft aperture edges and crossbars.
 vec3 reflectedWindow(vec3 R){
   float tz=(-.350-vWorld.z)/min(-.0001,R.z);
   vec3 P=vWorld+R*tz;
   vec2 q=abs(vec2(P.x+.13,P.y-.288));
   vec2 fade=1.-smoothstep(vec2(.143,.118),vec2(.181,.152),q);
   float bars=smoothstep(.004,.014,abs(P.x+.13))*smoothstep(.004,.013,abs(P.y-.288));
   float paneMask=fade.x*fade.y*mix(.18,1.,bars)*step(.01,tz)*step(.025,-R.z);
   float ty=(.69-vWorld.y)/max(.0001,R.y);vec3 T=vWorld+R*ty;
   vec2 cq=abs(vec2(T.x-.095,T.z-.04));
   vec2 cf=1.-smoothstep(vec2(.18,.083),vec2(.25,.145),cq);
   float ceiling=cf.x*cf.y*step(.025,R.y);
   vec3 ambient=mix(vec3(.065,.069,.062),vec3(.19,.20,.195),clamp(.5+.5*R.y,0.,1.));
   return ambient+vec3(3.25,3.58,3.72)*paneMask+vec3(1.2,1.08,.91)*ceiling;
 }
 // Four exact, unassociated linear samples. Interpolated alpha and
 // alpha-weighted pigment RGB avoid importing bath/transparent RGB into an edge.
 vec4 pigmentSample(vec2 uv){
    vec2 p=uv*materialSize-.5,base=floor(p),f=fract(p);
    vec2 a=(base+.5)/materialSize,b=(base+1.5)/materialSize;
    vec4 A=texture2D(materialTex,a),B=texture2D(materialTex,vec2(b.x,a.y)),
         C=texture2D(materialTex,vec2(a.x,b.y)),D=texture2D(materialTex,b);
    A.rgb*=A.a;B.rgb*=B.a;C.rgb*=C.a;D.rgb*=D.a;
    vec4 S=mix(mix(A,B,f.x),mix(C,D,f.x),f.y);
    return vec4(S.a>0.00001?S.rgb/S.a:vec3(0.),S.a);
 }
 void main(){
   // R3's raw canvas is still the single pigment source; never sample
   // other pixels for film optics, never write to either source canvas.
   vec3 raw=texture2D(paintTex,vUV).rgb;
   vec4 sampleColor=materialMode>.5?pigmentSample(vUV):vec4(raw,step(.5,texture2D(paintMask,vUV).r));
   vec3 pigment=sampleColor.rgb;
   vec3 view=normalize(mix(cameraPosition-vWorld,viewDir,isTop));
   float edge=min(min(vUV.x,1.-vUV.x),min(vUV.y,1.-vUV.y));
   float nx=exp(-vUV.x*220.)-exp(-(1.-vUV.x)*220.);
   float nz=exp(-vUV.y*220.)-exp(-(1.-vUV.y)*220.);
   vec3 N=normalize(vec3(nx*.06,1.,-nz*.06));
   float F=.0204+.9796*pow(1.-clamp(dot(N,view),0.,1.),5.);
   vec3 reflection=reflectedWindow(reflect(-view,N));
   vec3 glaze=pigment;
   if(sampleColor.a>.00001){
      // Multi-scale pigment granulation is intentionally tiny.  Local
      // diffuse modulation plus dielectric reflection, not colour bleed.
      // Exact RGB contract at filmFinish=0.
      float grain=(noise2(vUV*vec2(520.,348.))-.5)*.047+(noise2(vUV*vec2(191.,129.)+17.)-.5)*.023;
      // Film roughness broadens reflections, but the same dielectric water
      // interface remains under the pigment. Use a bounded highlight rolloff
      // rather than clipping individual channels or lightening every colour.
      vec2 Q=vWorld.xz;
      vec3 filmN=normalize(N+vec3(.0042*sin(Q.x*78.+cos(Q.y*43.)),0.,.0037*cos(Q.y*82.+sin(Q.x*56.))));
      vec3 R=reflect(-view,filmN);
      vec3 sheen=reflectedWindow(R);
      // Compress HDR before a Fresnel-bounded blend; zero-finish is exact.
      vec3 diffuse=pigment*(1.+grain*.92);
      float fFilm=.0204+.9796*pow(1.-clamp(dot(filmN,view),0.,1.),5.);
      float interfaceWeight=min(.075,fFilm*1.65)*(1.-isTop*.70);
      vec3 tonedSheen=sheen/(vec3(1.)+sheen*.72);
      glaze=mix(pigment,mix(diffuse,tonedSheen,interfaceWeight),filmFinish);

   }
   vec3 clearView=materialMode>.5?groundColor:raw;
   if(sampleColor.a<.99999){
      vec2 Q=vWorld.xz*vec2(46.,57.);
      vec2 ripple=vec2(sin(Q.x+sin(Q.y*.86))+sin(Q.x*2.7+Q.y*1.4)*.17,cos(Q.y+sin(Q.x*.77))+cos(Q.y*3.+Q.x*1.6)*.14)*.0031;
      N=normalize(N+vec3(ripple.x,0.,ripple.y));
      vec3 transmitted=refract(-view,N,1./1.333);
      float normalTravel=max(.45,-transmitted.y);
      vec2 floorUV=clamp(vUV+vec2(transmitted.x,-transmitted.z)*${(WATER_Y-FLOOR_Y).toFixed(5)}/normalTravel/vec2(${W.toFixed(5)},${D.toFixed(5)}),vec2(.0001),vec2(.9999));
      float depEdge=min(min(floorUV.x,1.-floorUV.x),min(floorUV.y,1.-floorUV.y));
      // Beer-Lambert weak absorption over 13.8 mm depth, plus localized
      // wall occlusion in the liner; all optics are display only.
      vec3 floorColor=texture2D(linerTex,floorUV).rgb*exp(-vec3(.032,.017,.009)/normalTravel);
      floorColor*=1.-.23*exp(-depEdge*70.)-.045*exp(-depEdge*18.);
      F=.0204+.9796*pow(1.-clamp(dot(N,view),0.,1.),5.);
      vec3 water=mix(floorColor,reflectedWindow(reflect(-view,N)),min(.36,F));
      // Thin physical meniscus along tray only, not pigment borders.
      float glint=exp(-pow((edge-.0035)*340.,2.));
      water=water*(1.-.12*exp(-edge*143.))+vec3(.018,.024,.025)*glint;
      clearView=mix(clearView,water,clarity);
   }
   gl_FragColor=vec4(mix(clearView,glaze,sampleColor.a),1.);
   #include <colorspace_fragment>
 }`;
 return new THREE.ShaderMaterial({uniforms:{paintTex:{value:paint},paintMask:{value:mask},linerTex:{value:liner},materialTex:{value:materialTex},materialSize:{value:new THREE.Vector2(1,1)},materialMode:{value:0},groundColor:{value:new THREE.Color(ground)},viewDir:{value:new THREE.Vector3(0,1,0)},isTop:{value:0},clarity:{value:1},filmFinish:{value:0}},vertexShader,fragmentShader,toneMapped:false,side:THREE.FrontSide});
}

export function createAtelier({canvas,container,ground=0xeee4cc,coverageCanvas=null,materialSamples=null,linerStyle='metal',tools=['drop','spray','comb','swirl'],palette=DEFAULT_PALETTE,onToolSelect=null,onSurfacePointer=null,showLabels=true}={}){
 if(!canvas?.getContext||!container?.appendChild||!Number.isInteger(ground))throw Error('Blood canvas and preview container required.');
 const sourceCtx=canvas.getContext('2d',{willReadFrequently:true});
 if(!sourceCtx)throw Error('A readable 2D Blood canvas is required.');
 const aspect=canvas.width/canvas.height;
 if(!Number.isFinite(aspect)||aspect<.55||aspect>2.01)throw Error('3B tekne oranı desteklenmiyor.');
 const W=Math.min(.45,.30*aspect),D=W/aspect,OUT_W=W+.026,OUT_D=D+.026;
 const toolSet=new Set(tools.map(t=>aliases[t]??t));
 const scene=new THREE.Scene();scene.background=c('#2c322d');
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
 renderer.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none';renderer.domElement.setAttribute('role','img');renderer.domElement.setAttribute('aria-label','El ve kol olmadan, geleneksel ebru teknesi ve aletlerin üç boyutlu görünümü');
 container.appendChild(renderer.domElement);
 // Scale-consistent local IBL. RoomEnvironment was shifted downward by 3.5 m
 // and hid the previously inserted window under the tabletop. Explicit PMREM
 // aperture and Softbox share the exact world coordinates of the water shader.
 const envScene=new THREE.Scene();envScene.background=new THREE.Color(.135,.143,.137);
 function lightPanel(w,h,x,y,z,color,rx=0,ry=0){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(...color),side:THREE.DoubleSide,toneMapped:false}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);envScene.add(m);return m;
 }
 for(const x of [-.218,-.042])for(const y of [.221,.355])lightPanel(.164,.122,x,y,-.350,[3.25,3.58,3.72]);
 lightPanel(.47,.235,.095,.69,.04,[1.2,1.08,.91],-Math.PI/2,0);
 lightPanel(.33,.46,.65,.35,.13,[.55,.62,.66],0,-Math.PI/2);
 const pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(envScene,.015,.04,5);scene.environment=environment.texture;scene.environmentIntensity=1.05;
 const envG=new Set(),envM=new Set();envScene.traverse(o=>{if(o.geometry)envG.add(o.geometry);if(o.material)envM.add(o.material)});envG.forEach(g=>g.dispose());envM.forEach(m=>m.dispose());pmrem.dispose();
 const hemi=new THREE.HemisphereLight('#ebe9dc','#82725d',.57);scene.add(hemi);
 const key=new THREE.DirectionalLight('#f8eddb',2.18);key.position.set(-.44,.63,-.44);key.castShadow=true;Object.assign(key.shadow.camera,{left:-.59,right:.59,top:.55,bottom:-.55,near:.05,far:2.5});key.shadow.mapSize.set(1536,1536);key.shadow.normalBias=.00038;key.shadow.bias=-.00013;key.shadow.radius=4;scene.add(key);
 const fill=new THREE.DirectionalLight('#f7e8d0',.80);fill.position.set(.36,.58,.55);scene.add(fill);
 const bounce=new THREE.DirectionalLight('#cec7b6',.23);bounce.position.set(-.6,.22,.35);scene.add(bounce);
 const woodMap=makeMap('wood',768),linenMap=makeMap('linen',512),steelMap=makeMap('steel',512),liner=makeMap('liner',512),plaster=makeMap('plaster',384),shadow=shadowMap(),leather=makeMap('leather',256),glazeMaps=Array.from({length:4},(_,i)=>glazedCeramicMap(i)),stoneFloor=makeMap('floor',512);
 const woodBump=derivedMap(woodMap,'wood','height'),woodRough=derivedMap(woodMap,'wood','roughness'),linenBump=derivedMap(linenMap,'linen','height'),steelBump=derivedMap(steelMap,'steel','height'),steelRough=derivedMap(steelMap,'steel','roughness'),leatherBump=derivedMap(leather,'leather','height');
 stoneFloor.repeat.set(6,6);
 woodMap.repeat.set(1,1);woodBump.repeat.copy(woodMap.repeat);woodRough.repeat.copy(woodMap.repeat);linenMap.repeat.set(5,4);linenBump.repeat.copy(linenMap.repeat);steelMap.repeat.set(2,1);steelBump.repeat.set(2,1);steelRough.repeat.set(2,1);
 const linerMaps=new Map([['metal',liner]]);
 function getLiner(id){if(!LINER_STYLES.includes(id))throw Error('Bilinmeyen tekne tabanı.');if(!linerMaps.has(id))linerMaps.set(id,makeMap(id,512));return linerMaps.get(id);}
 let linerId=LINER_STYLES.includes(linerStyle)?linerStyle:'metal';const currentLiner=getLiner(linerId);
 const mat={
  wood:new THREE.MeshPhysicalMaterial({color:'#ffffff',map:woodMap,bumpMap:woodBump,bumpScale:.000105,roughness:1,roughnessMap:woodRough,clearcoat:.12,clearcoatRoughness:.57,anisotropy:.13,envMapIntensity:.48}),
  end:new THREE.MeshStandardMaterial({color:'#b9a18c',map:woodMap,bumpMap:woodBump,bumpScale:.00017,roughness:.72}),
  darkWood:new THREE.MeshPhysicalMaterial({color:'#887762',map:woodMap,roughness:.94,roughnessMap:woodRough,bumpMap:woodBump,bumpScale:.00010,clearcoat:.16,clearcoatRoughness:.49}),
  linen:new THREE.MeshStandardMaterial({color:'#f1e4cd',map:linenMap,bumpMap:linenBump,bumpScale:.00018,roughness:.97}),
  tray:new THREE.MeshPhysicalMaterial({color:'#a6a59b',map:steelMap,bumpMap:steelBump,bumpScale:.00017,roughness:1,roughnessMap:steelRough,metalness:.83,anisotropy:.36,envMapIntensity:1.0}),
  rim:new THREE.MeshPhysicalMaterial({color:'#ba925c',map:steelMap,bumpMap:steelBump,bumpScale:.00009,roughness:.76,roughnessMap:steelRough,metalness:.93,anisotropy:.30,envMapIntensity:1.1}),
  lip:material('#665c45',.40,.88),
  bronze:new THREE.MeshPhysicalMaterial({color:'#bd935c',metalness:.95,roughness:.31,clearcoat:.13}),
  steel:new THREE.MeshPhysicalMaterial({color:'#c8d2d3',metalness:.99,roughness:.23,anisotropy:.22}),
  rubber:material('#242923',.85),rosewood:new THREE.MeshPhysicalMaterial({color:'#a18b78',map:woodMap,bumpMap:woodBump,bumpScale:.00015,roughness:.86,roughnessMap:woodRough,clearcoat:.34,clearcoatRoughness:.31}),pot:new THREE.MeshPhysicalMaterial({color:'#ffffff',map:glazeMaps[0],roughness:.25,clearcoat:.70,clearcoatRoughness:.24,ior:1.49}),
  cobalt:new THREE.MeshPhysicalMaterial({color:'#2b5775',roughness:.31,clearcoat:.49,clearcoatRoughness:.31}),
  paper:new THREE.MeshStandardMaterial({color:'#d8c9ab',bumpMap:linenBump,bumpScale:.000045,roughness:.96}),floor:new THREE.MeshStandardMaterial({color:'#ffffff',map:currentLiner,roughness:.69}),
  wall:new THREE.MeshStandardMaterial({color:'#eee1ca',map:plaster,roughness:.94}),
  glass:new THREE.MeshPhysicalMaterial({color:'#b9d4cf',roughness:.18,opacity:.52,transparent:true,depthWrite:false,metalness:0,ior:1.47,clearcoat:.76}),
  shadow:new THREE.MeshBasicMaterial({map:shadow,transparent:true,opacity:.8,depthWrite:false,toneMapped:false}), tag:material('#b99d6e',.7,.17)
 };
 const set=new THREE.Group();scene.add(set);
 // Furniture fills the frame without obscuring the work surface. The timber is genuine layered geometry.
 rounded(set,.89,.037,.59,0,-.030,0,mat.wood,.008);
 rounded(set,.884,.018,.584,0,-.056,0,mat.end,.005);
 // Fine bevel and continuous lower brass inlay, natural layered cabinet joinery.
 rounded(set,.873,.0028,.572,0,-.0468,0,mat.darkWood,.0011);
 rounded(set,.871,.0012,.570,0,-.0482,0,mat.bronze,.0005);
 for(const x of [-.37,.37])for(const z of [-.24,.24]){rounded(set,.045,.059,.045,x,-.091,z,mat.darkWood,.003);rod(set,[x,-.117,z],[x,-.255,z],.020,.015,mat.darkWood,8);rounded(set,.034,.012,.034,x,-.259,z,mat.end,.002);}
 // Mortise-and-tenon aprons under real principal tabletop, beveled at edges.
 for(const z of [-.249,.249])rounded(set,.74,.062,.027,0,-.089,z,mat.wood,.0035);
 for(const x of [-.372,.372])rounded(set,.028,.062,.477,x,-.089,0,mat.wood,.0035);
 rounded(set,.78,.0026,.013,0,-.068,.264,mat.bronze,.0008);
 rounded(set,.797,.0038,.404,-.010,-.008,.005,mat.linen,.006);
 // Woven selvage, not decorative motif under the drawing.
 for(const zz of [-.193,.203]){rounded(set,.790,.0015,.006,-.010,-.0054,zz,mat.darkWood,.0003);rounded(set,.790,.0006,.0015,-.010,-.0046,zz+.0015,mat.tag,.00025);}
 // Pale plaster far back stays outside the working footprint.
 const roomGround=makeMesh(set,new THREE.PlaneGeometry(2.6,2.6),new THREE.MeshStandardMaterial({color:'#8d8b7e',map:stoneFloor,roughness:.86}),0,-.266,0,false);roomGround.rotation.x=-Math.PI/2;
 const background=makeMesh(set,new THREE.PlaneGeometry(2.5,.96),mat.wall,0,.214,-.368,false);background.receiveShadow=true;
 // Handmade glazed wall tiles: original floral linework and organic underglaze,
 // not a historical photograph. Individual tiles instanced in two rows.
 const tr=random(410),tileMaps=[],tileMats=[];
 // A restrained, alternating band of plain, floral and stylized tulip tiles
 // with variable underglaze and individual grout. All original procedural art.
 function createTile(kind){
  const tile=canvasFor(256),tg=tile.getContext('2d'),rng=random(410+37*kind);
  const tileGradient=tg.createLinearGradient(0,0,256,256);
  tileGradient.addColorStop(0,'#ded6c5');tileGradient.addColorStop(.45,'#eee6d5');tileGradient.addColorStop(1,'#d4cbb8');
  tg.fillStyle=tileGradient;tg.fillRect(0,0,256,256);
  tg.strokeStyle='#36596a';tg.lineWidth=kind===0?4:7;tg.strokeRect(10,10,236,236);tg.lineWidth=1.6;tg.strokeRect(18,18,220,220);
  if(kind===0){
   for(const x of [31,225])for(const y of [31,225]){tg.strokeStyle='#728b83';tg.lineWidth=2.5;tg.beginPath();tg.arc(x,y,6,0,TAU);tg.stroke();}
   // Softly curved corner sprigs, leaving the ivory center restful.
   for(let i=0;i<4;i++){tg.save();tg.translate(128,128);tg.rotate(i*TAU/4);tg.strokeStyle='#748679';tg.lineWidth=2;tg.beginPath();tg.moveTo(79,-70);tg.quadraticCurveTo(67,-75,70,-91);tg.quadraticCurveTo(85,-86,89,-73);tg.stroke();tg.restore();}
  }else if(kind===1){
   for(let i=0;i<6;i++){const a=i*TAU/6;tg.save();tg.translate(128,128);tg.rotate(a);tg.beginPath();tg.moveTo(12,0);tg.bezierCurveTo(33,-18,57,-16,76,0);tg.bezierCurveTo(57,16,33,18,12,0);tg.fillStyle=i%2?'#367487':'#63847a';tg.fill();tg.strokeStyle='#32566a';tg.lineWidth=1.8;tg.stroke();tg.beginPath();tg.moveTo(25,0);tg.quadraticCurveTo(47,4,64,0);tg.strokeStyle='#d9d0bb';tg.lineWidth=1.5;tg.stroke();tg.restore();}
   tg.fillStyle='#395f71';tg.beginPath();tg.arc(128,128,13,0,TAU);tg.fill();tg.fillStyle='#bc814b';tg.beginPath();tg.arc(128,128,5,0,TAU);tg.fill();
  }else{
   for(let i=0;i<4;i++){
    tg.save();tg.translate(128,128);tg.rotate(i*TAU/4);
    tg.strokeStyle='#547565';tg.lineWidth=3;tg.beginPath();tg.moveTo(0,0);tg.quadraticCurveTo(7,-24,0,-42);tg.stroke();
    tg.beginPath();tg.moveTo(0,-13);tg.quadraticCurveTo(-33,-28,-29,-39);tg.quadraticCurveTo(-12,-37,0,-13);
    tg.moveTo(0,-28);tg.quadraticCurveTo(25,-40,24,-50);tg.quadraticCurveTo(14,-52,0,-28);tg.fillStyle='#759487';tg.fill();tg.stroke();
    tg.beginPath();tg.moveTo(0,-41);tg.bezierCurveTo(-26,-55,-21,-68,-9,-82);tg.lineTo(0,-74);tg.lineTo(9,-82);tg.bezierCurveTo(21,-68,26,-55,0,-41);tg.fillStyle='#b36c55';tg.fill();tg.strokeStyle='#9b6555';tg.lineWidth=2;tg.stroke();tg.restore();
   }
   tg.beginPath();tg.arc(128,128,8,0,TAU);tg.fillStyle='#47736e';tg.fill();
  }
  for(let i=0;i<165;i++){tg.fillStyle=rng()>.45?'rgba(83,69,47,.035)':'rgba(255,255,255,.085)';tg.beginPath();tg.arc(rng()*256,rng()*256,.3+rng()*1.3,0,TAU);tg.fill();}
  const tex=new THREE.CanvasTexture(tile);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;tileMaps.push(tex);
  const material=new THREE.MeshPhysicalMaterial({map:tex,color:'#e6dfce',roughness:.37+kind*.015,clearcoat:.56,clearcoatRoughness:.29});tileMats.push(material);
 }
 for(let kind=0;kind<3;kind++)createTile(kind);
 const grout=material('#82796b',.93);rounded(set,1.42,.128,.009,0,.023,-.359,grout,.001);
 const groups=[[],[],[]],transform=new THREE.Object3D();
 for(let i=-13;i<=13;i++)for(let j=0;j<2;j++){
  const kind=j===0?((i+15)%4===0?1:0):((i+15)%4===2?2:((i+15)%4===0?1:0));groups[kind].push({i,j});
 }
 const tileGeo=new RoundedBoxGeometry(.050,.061,.006,2,.0008);
 groups.forEach((list,k)=>{
  const tiles=new THREE.InstancedMesh(tileGeo,tileMats[k],list.length);
  list.forEach(({i,j},ti)=>{transform.position.set(i*.052,-.010+j*.063,-.350+(tr()-.5)*.00085);transform.updateMatrix();tiles.setMatrixAt(ti,transform.matrix);tiles.setColorAt(ti,new THREE.Color().setScalar(.94+tr()*.06));});
  tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true;tiles.receiveShadow=true;set.add(tiles);
 });
 const topTrim=rounded(set,1.42,.011,.019,0,.093,-.347,mat.darkWood,.0015);topTrim.castShadow=false;
 const backTrim=rounded(set,1.42,.020,.017,0,-.049,-.349,mat.end,.0018);backTrim.castShadow=false;
 // Recessed timber window aligned with shader/IBL aperture. The working tray,
 // palette and tools remain entirely unobscured; architecture stays behind wall.
 const windowGroup=new THREE.Group();windowGroup.position.set(-.13,.288,-.353);set.add(windowGroup);
 rounded(windowGroup,.386,.318,.015,0,0,0,mat.darkWood,.0025);
 const sky=canvasFor(64,128),sg=sky.getContext('2d'),grad=sg.createLinearGradient(0,0,0,128);grad.addColorStop(0,'#8faec7');grad.addColorStop(.45,'#bbcdd1');grad.addColorStop(1,'#ded6be');sg.fillStyle=grad;sg.fillRect(0,0,64,128);
 const skyTex=new THREE.CanvasTexture(sky);skyTex.colorSpace=THREE.SRGBColorSpace;
 const skyMat=new THREE.MeshBasicMaterial({map:skyTex,color:'#ffffff',toneMapped:false});
 for(const x of [-.088,.088])for(const y of [-.067,.067]){const pane=makeMesh(windowGroup,new THREE.PlaneGeometry(.164,.122),skyMat,x,y,.0088,false);pane.receiveShadow=false;}
 for(const x of [-.180,0,.180])rounded(windowGroup,.013,.295,.020,x,0,.009,mat.end,.0014);
 for(const y of [-.143,0,.143])rounded(windowGroup,.368,.013,.020,0,y,.009,mat.end,.0014);
 rounded(windowGroup,.418,.016,.061,0,-.165,.021,mat.wood,.003);
 const tray=new THREE.Group();tray.name='Shallow metal ebru tekne';set.add(tray);
 ovalShadow(tray,0,0,OUT_W+.045,OUT_D+.05,mat.shadow,-.0047);
 rounded(tray,OUT_W,.006,OUT_D,0,0,0,mat.darkWood,.003);
 rounded(tray,OUT_W-.008,.004,OUT_D-.008,0,.004,0,mat.tray,.002);
 makeMesh(tray,roundedRing(OUT_W,OUT_D,.0125,.012,.023,.0012),mat.tray,0,.004,0);
 makeMesh(tray,roundedRing(OUT_W+.002,OUT_D+.002,.0088,.013,.0016,.00115),mat.rim,0,.0272,0);
 // Folded rim: separate inner polished silver bead, dark seam and rolled lip.
 makeMesh(tray,roundedRing(OUT_W-.014,OUT_D-.014,.0018,.010,.0010,.00055),mat.steel,0,.0277,0);
 makeMesh(tray,roundedRing(OUT_W-.007,OUT_D-.007,.0013,.011,.0006,.00025),mat.lip,0,.0271,0);
 // Tight interior water line follows curved corners, sits in actual inner wall.
 makeMesh(tray,roundedRing(W+.002,D+.002,.0017,.0078,.00065,.0002),mat.lip,0,WATER_Y+.0001,0);
 const floorMesh=makeMesh(tray,surfaceGeometry(W,D,.0059),mat.floor,0,FLOOR_Y,0,false);
 floorMesh.receiveShadow=false;
 const paintTex=new THREE.CanvasTexture(canvas);paintTex.colorSpace=THREE.SRGBColorSpace;paintTex.minFilter=THREE.LinearFilter;paintTex.magFilter=THREE.LinearFilter;paintTex.generateMipmaps=false;paintTex.wrapS=paintTex.wrapT=THREE.ClampToEdgeWrapping;
 let maskData=new Uint8Array(canvas.width*canvas.height);
 let maskTex=new THREE.DataTexture(maskData,canvas.width,canvas.height,THREE.RedFormat,THREE.UnsignedByteType);maskTex.colorSpace=THREE.NoColorSpace;maskTex.flipY=true;maskTex.generateMipmaps=false;maskTex.minFilter=maskTex.magFilter=THREE.NearestFilter;maskTex.needsUpdate=true;
 function materialTexture(pixels,w,h){const t=new THREE.DataTexture(new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.byteLength),w,h,THREE.RGBAFormat,THREE.UnsignedByteType);t.colorSpace=THREE.SRGBColorSpace;t.flipY=true;t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.needsUpdate=true;return t;}
 let materialTex=materialTexture(new Uint8Array(4),1,1);
 const waterMat=waterShader({paint:paintTex,mask:maskTex,liner:currentLiner,materialTex,W,D,ground});const water=makeMesh(tray,surfaceGeometry(W,D,.0057),waterMat,0,WATER_Y,0,false);water.name='Raw Blood canvas over refracted clear liner';water.receiveShadow=false;
 const bowls=[],bowlMeshes=new THREE.Group();set.add(bowlMeshes);
 function bowl(x,z,color,rinse=false,index=0){
  const root=new THREE.Group();root.position.set(x,-.003,z);bowlMeshes.add(root);
  const r=rinse?.025:[.022,.021,.023,.0195,.021,.023][index%6],h=rinse?.031:[.0175,.024,.0158,.022,.021,.0165][index%6];
  ovalShadow(root,0,0,r*2.68,r*2.48,mat.shadow,.0004);
  // Actual three vessel profiles (shallow pigment saucer, rounded cup,
  // flared hand-thrown cup); rotated bands avoid identical repeated objects.
  const variant=rinse?3:[0,1,2,3,1,2][index%6],profileType=rinse?'cup':index%3===0?'saucer':index%3===1?'cup':'flare';
  const wall=profileType==='saucer'?[.65,.83,.91]:profileType==='cup'?[.53,.76,.87]:[.48,.69,.85];
  const profile=[
    [0,0],[r*wall[0],0],[r*(wall[0]+.04),.001],[r*(wall[0]+.05),.0025],[r*(wall[0]+.12),h*.17],[r*wall[1],h*.33],[r*wall[2],h*.53],[r*.95,h*.72],[r*.99,h*.86],[r,h*.94],[r*.996,h*.97],[r*.965,h],[r*.926,h],[r*.905,h*.96],[r*.87,h*.85],[r*wall[1],h*.50],[r*(wall[0]+.02),h*.24],[r*wall[0],.0045],[0,.0045]
  ].map(([a,b])=>new THREE.Vector2(a,b));
  const vesselMat=variant===0?mat.pot:new THREE.MeshPhysicalMaterial({color:'#ffffff',map:glazeMaps[variant],roughness:.27+variant*.025,clearcoat:.65,clearcoatRoughness:.27,ior:1.49});
  const pottery=makeMesh(root,new THREE.LatheGeometry(profile,40),vesselMat,0,0,0);pottery.rotation.y=index*.66;
  ring(root,r*.977,.00037,0,h-.0003,0,mat.cobalt);
  const pigment=new THREE.MeshPhysicalMaterial({color:new THREE.Color(color).multiplyScalar(rinse?.85:.71),roughness:rinse?.16:.43,clearcoat:rinse?.60:.34,clearcoatRoughness:.34,metalness:0,ior:1.333,envMapIntensity:.55});
  const fillH=h*(rinse?.79:[.72,.77,.67,.74,.76,.69][index%6]);
  // Match the fill radius to the inner profile at liquid level, avoiding gaps or overflow.
  const innerHalf=r*(wall[1]+(.87-wall[1])*(fillH/h-.5)/.35),fillR=Math.min(r*.86,innerHalf);
  const disk=makeMesh(root,new THREE.CircleGeometry(fillR,48),pigment,0,fillH,0,false);disk.rotation.x=-Math.PI/2;disk.receiveShadow=false;
  const wetRing=makeMesh(root,new THREE.TorusGeometry(fillR-.00025,.00024,6,44),pigment,0,fillH+.00011,0,false);wetRing.rotation.x=-Math.PI/2;wetRing.receiveShadow=false;
  if(!rinse)bowls.push(pigment);
 }
 DEFAULT_PALETTE.forEach((v,i)=>bowl(-.282+[-.003,.005,-.004,.004,-.003,.002][i],-.143+i*.057,palette[i]??v,false,i));bowl(-.282,.204,0x839b93,true);
 // Glazed rinse cup and folded cotton absorbent paper, out of the tray footprint.
 const paperGroup=new THREE.Group();paperGroup.position.set(-.13,-.004,.219);set.add(paperGroup);ovalShadow(paperGroup,0,0,.175,.082,mat.shadow,.0002);
 for(let i=0;i<7;i++){const o=rounded(paperGroup,.145,.00095,.069,(i%3-1)*.0013,.0011+i*.00092,(i%2)*.0008,mat.paper,.00030);o.rotation.y=(i-3)*.009;}
 // A subtle linen fold and real weighted brass paper strip, leaving sheets free.
 rounded(paperGroup,.041,.004,.006,-.048,.009,.026,mat.bronze,.0015);
 // Brass handled cup rests on a folded woven pad; this is an actual empty utensil.
 rounded(set,.096,.0022,.075,.02,-.004,.221,mat.linen,.0014);
 const waterCup=new THREE.Group();waterCup.position.set(.041,-.001,.219);set.add(waterCup);
 const cupP=[[0,0],[.016,0],[.021,.002],[.022,.020],[.0225,.027],[.021,.027],[.0195,.0255],[.019,.003],[0,.003]].map(p=>new THREE.Vector2(...p));
 makeMesh(waterCup,new THREE.LatheGeometry(cupP,36),mat.bronze,0,0,0);
 const cupWater=makeMesh(waterCup,new THREE.CircleGeometry(.019,36),new THREE.MeshPhysicalMaterial({color:'#8e9e92',roughness:.15,clearcoat:.75,metalness:0}),0,.021,0,false);cupWater.rotation.x=-Math.PI/2;const cupHandle=makeMesh(waterCup,new THREE.TorusGeometry(.013,.0021,8,28),mat.bronze,.027,.015,0);cupHandle.rotation.y=0;
 const folded=new THREE.Group();folded.position.set(.141,-.004,.222);folded.rotation.y=-.12;set.add(folded);ovalShadow(folded,0,0,.092,.069,mat.shadow,.0002);
 for(let i=0;i<3;i++)clothSheet(folded,.074-i*.008,.050,0,.0016+i*.0028,.001*i,mat.linen,i*1.3);
 for(const z of [-.019,.018])rounded(folded,.058,.0009,.0015,0,.0081,z,mat.tag,.00025);
 const toolRoot=new THREE.Group();toolRoot.name='Seven original craft utensils';set.add(toolRoot);
 const toolGroups=new Map();let bristleCount=0,combTeeth=0;
 function fineBiz(g,broad=false){
  turnedHandle(g,mat.rosewood,.010,.076,.010,0,.0053,.0037);
  rod(g,[.004,.010,0],[.016,.010,0],.0038,.0047,mat.bronze);
  rod(g,[-.058,.009,0],[.005,.010,0],broad?.0006:.00023,broad?.0017:.0013,mat.steel);
  for(let i=0;i<3;i++){const b=ring(g,.00485,.00034,.019+i*.003,.010,0,mat.bronze);b.rotation.set(0,Math.PI/2,0);}
 }
 function brush(g,broad){
  turnedHandle(g,mat.rosewood,.001,.075,.011,0,.0052,.0036);
  if(broad){rounded(g,.018,.006,.029,-.006,.010,0,mat.bronze,.0014);bristleCount+=buildBristles(g,{x0:-.012,x1:-.048,y:.010,width:.025,thick:.004,count:150,fan:1.05,seed:81});}
  else{rod(g,[-.014,.010,0],[.004,.010,0],.0068,.0053,mat.bronze);for(let i=0;i<4;i++)rod(g,[-.011+i*.002,.010,0],[-.0105+i*.002,.010,0],.00685,.0068,mat.darkWood);bristleCount+=buildBristles(g,{x0:-.012,x1:-.052,y:.010,width:.024,thick:.007,count:188,fan:1.02,seed:51,round:true});}
 }
 function pipet(g,soap=false){
  const body=rod(g,[-.040,.010,0],[.049,.010,0],.0035,.006,mat.glass,20);
  const inside=rod(g,[.000,.010,0],[.040,.010,0],.0025,.0041,soap?mat.paper:mat.steel,14);inside.castShadow=false;
  rod(g,[-.060,.009,0],[-.039,.010,0],.0007,.0035,mat.glass,16);
  rod(g,[.046,.010,0],[.055,.010,0],.0062,.006,mat.bronze,18);
  const bulb=makeMesh(g,new THREE.SphereGeometry(1,18,12),soap?mat.pot:mat.rubber,.063,.010,0);bulb.scale.set(.014,.009,.009);
 }
 const makers={drop:g=>fineBiz(g),pipette:g=>pipet(g,false),spray:g=>brush(g,false),broad:g=>brush(g,true),comb:g=>{
  rounded(g,.130,.011,.014,0,.011,-.014,mat.rosewood,.002);rounded(g,.127,.004,.006,0,.018,-.014,mat.bronze,.0009);
  for(let i=0;i<19;i++){const x=-.059+i*.00655;rod(g,[x,.012,-.008],[x,.008,.011],.00066,.00044,mat.steel,9);rod(g,[x,.008,.011],[x,.005,.018],.00044,.00025,mat.steel,8);combTeeth++;}
 },air:g=>{
  // A genuinely hollow slender reed with open ends, ferrules and a dark inner bore.
  const reedGeo=new THREE.LatheGeometry([[.0032,-.066],[.00465,-.066],[.00485,-.058],[.0047,.063],[.0044,.066],[.0032,.066],[.0032,-.066]].map(v=>new THREE.Vector2(...v)),28);
  const reed=makeMesh(g,reedGeo,mat.rosewood,.006,.010,0);reed.rotation.z=-Math.PI/2;
  rod(g,[.050,.010,0],[.056,.010,0],.0049,.0049,mat.bronze,18);
  rod(g,[-.052,.010,0],[-.046,.010,0],.0049,.0048,mat.bronze,18);
 },ring:g=>{
  turnedHandle(g,mat.rosewood,.001,.074,.010,0,.0035,.0030);
  rod(g,[-.015,.010,0],[.008,.010,0],.0012,.0028,mat.bronze);
  ring(g,.021,.00095,-.037,.010,0,mat.steel);
 }};
 const restMat=new THREE.MeshStandardMaterial({color:'#d7cbc1',map:leather,roughness:.89,bumpMap:leatherBump,bumpScale:.000085}),selectedMat=new THREE.MeshBasicMaterial({color:'#d6b982',toneMapped:false,transparent:true,opacity:.75,depthWrite:false});
 // A continuous leather insert over one solid wooden rack, individual saddle
 // supports elevate real handles. Less visual clutter and better scale.
 rounded(toolRoot,.177,.008,.381,.320,-.001,-.002,mat.darkWood,.0035);
 rounded(toolRoot,.161,.002,.363,.320,.004,-.002,restMat,.0025);
 for(const x of [.237,.403])rounded(toolRoot,.0026,.0016,.365,x,.0049,-.002,mat.bronze,.0004);
 for(let i=0;i<TOOL_IDS.length;i++){
  const id=TOOL_IDS[i],g=new THREE.Group();g.position.set(.320,.0008,-.155+i*.052);g.rotation.y=[.029,-.016,.035,-.020,.0,-.024,.022][i];g.userData.tool=id;g.userData.label=TOOL_LABEL[id];toolRoot.add(g);toolGroups.set(id,g);
  ovalShadow(g,0,0,.157,.034,mat.shadow,.0053);
  // Rounded, low saddles only, not fake large per-tool blocks.
  rounded(g,.012,.007,.022,.042,.0055,0,mat.darkWood,.0018);
  if(id!=='comb'&&id!=='ring')rounded(g,.010,.004,.019,-.025,.0046,0,mat.darkWood,.0011);
  if(id==='comb')rounded(g,.087,.003,.010,0,.0056,-.016,mat.darkWood,.0011);
  makers[id](g);
  const mark=rounded(g,.003,.0009,.032,-.077,.0055,0,selectedMat,.0002);mark.visible=false;g.userData.selectedMarker=mark;
 }
 // A single folded textile strip and paper stack ground the palette, no hand/arm/character.
 let activeTool=null,disposed=false,view='perspective',clarityValue=1,filmFinishValue=0,lastMask={bareCount:0,paintedCount:0,method:'exact-ground'},drawCount=0;
 const camera=new THREE.PerspectiveCamera(43,1,.012,5),top=new THREE.OrthographicCamera(-.42,.42,.28,-.28,.01,5);
 const look=new THREE.Vector3(.017,.010,.010);
 const points=[new THREE.Vector3(-.322,0,-.181),new THREE.Vector3(.409,0,-.181),new THREE.Vector3(.409,.028,.244),new THREE.Vector3(-.322,.028,.244)];
 const dir=new THREE.Vector3(),caster=new THREE.Raycaster(),ndc=new THREE.Vector2();
 function fit(w,h){let aspect=w/h;
  top.position.set(.038,.90,.022);top.up.set(0,0,-1);top.lookAt(.038,.020,.022);const tw=Math.max(.795,.517*aspect),th=tw/aspect;Object.assign(top,{left:-tw/2,right:tw/2,top:th/2,bottom:-th/2});top.updateProjectionMatrix();top.updateMatrixWorld(true);
  camera.aspect=aspect;camera.position.set(.162,.595,.659);camera.lookAt(look);camera.fov=43;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  let mx=.01;for(const p of points){const v=p.clone().project(camera);mx=Math.max(mx,Math.abs(v.x),Math.abs(v.y));}
  camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(43)/2)*mx/.88));camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 }
 function current(){return view==='top'?top:camera}
 function render(){
  if(disposed||container.clientWidth<=0||container.clientHeight<=0)return;
  let cam=current();waterMat.uniforms.isTop.value=view==='top'?1:0;cam.getWorldDirection(dir);waterMat.uniforms.viewDir.value.copy(dir).negate();renderer.render(scene,cam);drawCount++;
 }
 function resize(){if(disposed)return;const w=container.clientWidth,h=container.clientHeight;if(w<1||h<1)return;renderer.setSize(w,h,false);fit(w,h);render();}
 const observer=new ResizeObserver(resize);observer.observe(container);
 function update(samples=null){
  if(disposed)return false;
  const w=canvas.width,h=canvas.height;
  if(Math.abs(w/h-aspect)>.003)throw Error('Tekne oranı değişti; 3B görünümü yeniden açın.');
  if(samples){
   const {pixels,width:sw,height:sh}=samples;
   if(!(pixels instanceof Uint8Array||pixels instanceof Uint8ClampedArray)||!Number.isInteger(sw)||!Number.isInteger(sh)||sw<1||sh<1||sw>2048||sh>2048||pixels.length!==sw*sh*4||Math.abs(sw/sh-aspect)>.02)throw Error('Pigment malzeme örneği geçersiz.');
   // Retain a private, immutable copy. Never upload via HTML canvas, whose
   // backing store can premultiply and quantize low-alpha pigment colours.
   const owned=new Uint8Array(pixels);
   let bareCount=0,fullCount=0,partialCount=0,covered=0;
   for(let i=3;i<owned.length;i+=4){const a=owned[i];covered+=a/255;if(a===0)bareCount++;else if(a===255)fullCount++;else partialCount++;}
   materialTex.dispose();materialTex=materialTexture(owned,sw,sh);
   const u=waterMat.uniforms;u.materialTex.value=materialTex;u.materialSize.value.set(sw,sh);u.materialMode.value=1;
   lastMask={bareCount,paintedCount:fullCount+partialCount,fullCount,partialCount,coverage:covered/(sw*sh),method:'material-alpha',sampleWidth:sw,sampleHeight:sh};
  }else if(waterMat.uniforms.materialMode.value===0){
   const raw=sourceCtx.getImageData(0,0,w,h).data;
   if(coverageCanvas&&(coverageCanvas.width!==w||coverageCanvas.height!==h))throw Error('Blood coverage and pigment dimensions must match');
   const explicit=coverageCanvas?coverageCanvas.getContext('2d').getImageData(0,0,w,h).data:null;
   const result=paintMask(raw,w,h,ground,explicit);lastMask={bareCount:result.bareCount,paintedCount:result.paintedCount,method:result.method};
   if(maskTex.image.width!==w||maskTex.image.height!==h){
    maskTex.dispose();maskTex=new THREE.DataTexture(result.mask,w,h,THREE.RedFormat,THREE.UnsignedByteType);maskTex.flipY=true;maskTex.minFilter=maskTex.magFilter=THREE.NearestFilter;waterMat.uniforms.paintMask.value=maskTex;
   }else maskTex.image.data.set(result.mask);
   maskTex.needsUpdate=true;
  }
  paintTex.needsUpdate=true;render();return true;
 }
 function setLiner(id){const t=getLiner(id);linerId=id;mat.floor.map=t;waterMat.uniforms.linerTex.value=t;render();return id;}
 function setView(v){if(v!=='top'&&v!=='perspective')throw Error('Unknown atelier view');view=v;resize();return view;}
 function setTool(id){id=aliases[id]??id;activeTool=toolGroups.has(id)&&toolSet.has(id)?id:null;for(const [k,g] of toolGroups)g.userData.selectedMarker.visible=k===activeTool;render();return activeTool}
 function setPalette(next){if(!Array.isArray(next)||next.length!==bowls.length)return false;next.forEach((v,i)=>bowls[i].color.set(v).multiplyScalar(.71));render();return true;}
 function setClarity(v){clarityValue=clamp(Number(v)||0,0,1);waterMat.uniforms.clarity.value=clarityValue;render();return clarityValue;}
 function setFilmFinish(v){filmFinishValue=clamp(Number(v)||0,0,1);waterMat.uniforms.filmFinish.value=filmFinishValue;render();return filmFinishValue;}
 function projectUV(u,v){let p=new THREE.Vector3((u-.5)*W,WATER_Y,(v-.5)*D).project(current()),r=renderer.domElement.getBoundingClientRect();return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};}
 function toolAt(p){
  caster.setFromCamera(p,current());const o=caster.intersectObjects([...toolGroups.values()],true)[0]?.object;
  for(let n=o;n;n=n.parent)if(n.userData.tool)return n.userData.tool;
  // The shared rack no longer has bulky individual geometry. Keep each old
  // rest's forgiving footprint as a raycast-only target at the actual pad
  // plane. No invisible draw call, and no hit proxy overlaps the tray.
  const q=caster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-.0054),new THREE.Vector3());
  if(q)for(const [id,g] of toolGroups){const local=g.worldToLocal(q.clone());if(Math.abs(local.x)<=.078&&Math.abs(local.z)<=.020)return id;}
  return null;
 }
 function pointerPos(e){const r=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);return ndc;}
 function waterPoint(e,allowOutside=false){caster.setFromCamera(pointerPos(e),current());let hits=caster.intersectObject(water,false);if(hits.length){const uv=hits[0].uv;return {x:uv.x*aspect,y:1-uv.y,uvX:uv.x,uvY:1-uv.y};}if(allowOutside){const p=caster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-WATER_Y),new THREE.Vector3());if(p)return {x:clamp((p.x/W+.5)*aspect,0,aspect),y:clamp(p.z/D+.5,0,1),uvX:clamp(p.x/W+.5,0,1),uvY:clamp(p.z/D+.5,0,1)};}return null;}
 let down=null;
 function pointerDown(e){if(e.button!==0||!e.isPrimary)return;const toolId=toolAt(pointerPos(e));if(toolId){if(toolSet.has(toolId)){setTool(toolId);onToolSelect?.(toolId);}return;}const p=waterPoint(e);if(p&&onSurfacePointer){down=e.pointerId;renderer.domElement.setPointerCapture(e.pointerId);onSurfacePointer({type:'down',...p,event:e});}}
 function pointerMove(e){if(down!==e.pointerId)return;const p=waterPoint(e,true);if(p)onSurfacePointer?.({type:'move',...p,event:e});}
 function pointerEnd(e){if(down!==e.pointerId)return;const p=waterPoint(e,true);down=null;try{renderer.domElement.releasePointerCapture(e.pointerId);}catch{}onSurfacePointer?.({type:e.type==='pointercancel'?'cancel':'up',...(p??{}),event:e});}
 renderer.domElement.addEventListener('pointerdown',pointerDown);renderer.domElement.addEventListener('pointermove',pointerMove);renderer.domElement.addEventListener('pointerup',pointerEnd);renderer.domElement.addEventListener('pointercancel',pointerEnd);
 renderer.domElement.addEventListener('lostpointercapture',e=>{if(down!==e.pointerId)return;down=null;onSurfacePointer?.({type:'cancel',event:e})});
 // Accessible labels are emitted in metadata for a host's existing selection controls,
 // not visually duplicated over the painting. No generated live or unsupported state.
 function stats(){return {view,activeTool,clarity:clarityValue,filmFinish:filmFinishValue,availableTools:[...toolSet].filter(id=>toolGroups.has(id)),displayTools:TOOL_IDS.map(id=>({id,label:TOOL_LABEL[id],active:toolSet.has(id)})),sourceWidth:canvas.width,sourceHeight:canvas.height,aspect,trayWidth:W,trayDepth:D,liner:linerId,partialCount:lastMask.partialCount??0,fullCount:lastMask.fullCount??lastMask.paintedCount,materialCoverage:lastMask.coverage??null,materialSampleWidth:lastMask.sampleWidth??canvas.width,materialSampleHeight:lastMask.sampleHeight??canvas.height,bareCount:lastMask.bareCount,paintedCount:lastMask.paintedCount,maskMethod:lastMask.method,bristles:bristleCount,combTeeth,drawCount,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,handMeshes:0,ceramicVariants:glazeMaps.length,tileVariants:groups.filter(g=>g.length).length};}
 function dispose(){
  if(disposed)return;disposed=true;observer.disconnect();const geometry=new Set(),mats=new Set(),textures=new Set([paintTex,maskTex,materialTex,...linerMaps.values()]);scene.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m));});for(const m of mats)for(const k of Object.keys(m))if(m[k]?.isTexture)textures.add(m[k]);for(const t of [woodMap,woodBump,woodRough,linenMap,linenBump,steelMap,steelBump,steelRough,liner,plaster,shadow,leather,leatherBump,...glazeMaps,stoneFloor,skyTex,...tileMaps])textures.add(t);geometry.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());environment.dispose();renderer.dispose();renderer.domElement.remove();
 }
 update(materialSamples);resize();return {update,setView,setTool,setPalette,setClarity,setFilmFinish,setLiner,projectUV,stats,dispose,canvas:renderer.domElement,toolLabels:TOOL_LABEL};
}
