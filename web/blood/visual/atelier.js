import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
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
   // Fine open-pore walnut: several longitudinal scales, knots curl
   // growth lines; each plank has separate muted heartwood coloration.
   const plank=Math.min(4,Math.floor(v*5)),pv=v*5-plank;
   const dx=u-(.19+.13*(plank%3)),dy=pv-.51,k=Math.exp(-(dx*dx*55+dy*dy*5));
   const bend=dy+k*dy*.32*Math.cos(dx*10)+.15*latticeNoise(u*4,pv*2+plank*5,41)+.055*latticeNoise(u*11,pv*3,plank+7);
   const growth=(Math.sin(44*bend+2.6*latticeNoise(u*6,pv*10,plank+3))),
     pore=Math.pow(Math.max(0,Math.sin(116*bend+4*latticeNoise(u*15,pv*12,4))),11);
   const fine=latticeNoise(u*18,bend*110,plank+3)*3.4,base=latticeNoise(u*2.3,pv*12+plank*3,20)*10+latticeNoise(u*9,pv*7,31)*3.5;
   const seam=Math.min(pv,1-pv)<.004?-5:0,
     a=[-4,4,-2,2,-5][plank]+growth*2.3-pore*5.5+fine+base+seam+n*1.8;
   rgb=[82+a*1.19,61+a*.92,44+a*.68];
  } else if(kind==='liner'){
   // A neutral hand-finished metal liner, with broad clouded patina
   // and directional fine scratches, discernible through clear mucilage.
   const cloud=latticeNoise(u*5,v*6,19)*9+latticeNoise(u*19,v*19,26)*3.4;
   const abrasion=latticeNoise(u*5,v*112,35)*1.7;
   const a=cloud+abrasion+n*.7;rgb=[151+a,149+a*.96,138+a*.87];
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
function glazedCeramicMap(){
 const cn=canvasFor(512,256),g=cn.getContext('2d'),rng=random(367),p=g.createImageData(cn.width,cn.height);
 for(let y=0;y<cn.height;y++)for(let x=0;x<cn.width;x++){const i=(y*cn.width+x)*4,u=x/cn.width,v=y/cn.height,shade=latticeNoise(u*14,v*18,41)*4+latticeNoise(u*58,v*31,96)*2+(rng()-.5)*2; p.data.set([227+shade,220+shade,201+shade,255],i);}
 g.putImageData(p,0,0);
 // Blue underglaze, wrapped around lathe's exterior UV instead of floating trim.
 g.strokeStyle='#456075';g.lineWidth=2.2;
 for(let row of [54,61,125,136]){g.beginPath();g.moveTo(0,row);g.lineTo(512,row);g.stroke();}
 for(let i=0;i<8;i++){
  const x=32+i*64;g.save();g.translate(x,93);g.strokeStyle='#35566d';g.fillStyle='#527787';g.lineWidth=1.5;
  for(let j=0;j<4;j++){g.save();g.rotate(j*Math.PI/2);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-9,-6,0,-14);g.quadraticCurveTo(9,-6,0,0);g.fill();g.stroke();g.restore();}
  g.fillStyle='#c2936b';g.beginPath();g.arc(0,0,2.4,0,TAU);g.fill();g.restore();
 }
 const tex=new THREE.CanvasTexture(cn);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function shadowMap(){
 const cn=canvasFor(96),g=cn.getContext('2d'),r=g.createRadialGradient(48,48,5,48,48,48);r.addColorStop(0,'rgba(0,0,0,.42)');r.addColorStop(.32,'rgba(0,0,0,.33)');r.addColorStop(.69,'rgba(0,0,0,.09)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,96,96);return new THREE.CanvasTexture(cn);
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
 // Luminance-calibrated, fixed-world luminous panes. Soft borders are
 // intentional: rough mucilage is not an ideal mirror.
 vec3 reflectedWindow(vec3 R){
   float travel=(.52-vWorld.y)/max(.045,R.y);
   vec2 P=(vWorld+R*travel).xz;
   vec2 q=abs(vec2(abs(P.x)-.105,P.y+.39));
   vec2 pane=1.-smoothstep(vec2(.075,.100),vec2(.106,.138),q);
   float paneMask=pane.x*pane.y*step(.045,R.y);
   float mullion=1.-.32*(1.-smoothstep(.004,.012,abs(P.y+.39)));
   float ambient=.5+.5*R.z;
   return mix(vec3(.105,.113,.108),vec3(.27,.29,.27),ambient)+vec3(2.4,2.39,2.28)*paneMask*mullion;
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
      float grain=(noise2(vUV*vec2(520.,348.))-.5)*.022+(noise2(vUV*vec2(191.,129.)+17.)-.5)*.012;
      glaze=mix(pigment,mix(pigment*(1.+grain*filmFinish),reflection,min(.034,F*.78)*filmFinish),1.-isTop*.65);
   }
   vec3 clearView=materialMode>.5?groundColor:raw;
   if(sampleColor.a<.99999){
      vec2 ripple=vec2(sin(vUV.x*23.+sin(vUV.y*12.)),cos(vUV.y*25.+sin(vUV.x*9.)))*.0016;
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
      vec3 water=mix(floorColor,reflectedWindow(reflect(-view,N)),min(.36,F*1.12));
      // Thin physical meniscus along tray only, not pigment borders.
      float glint=exp(-pow((edge-.0035)*340.,2.));
      water=water*(1.-.10*exp(-edge*145.))+vec3(.012,.017,.018)*glint;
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
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
 renderer.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none';renderer.domElement.setAttribute('role','img');renderer.domElement.setAttribute('aria-label','El ve kol olmadan, geleneksel ebru teknesi ve aletlerin üç boyutlu görünümü');
 container.appendChild(renderer.domElement);
 const envScene=new RoomEnvironment();
 // Real light panels used by our physically anchored water reflection.
 const cardMat=new THREE.MeshBasicMaterial({color:new THREE.Color(2.55,2.47,2.34),toneMapped:false,side:THREE.DoubleSide});
 for(const xx of [-.105,.105]){const o=new THREE.Mesh(new THREE.PlaneGeometry(.19,.238),cardMat);o.rotation.x=-Math.PI/2;o.position.set(xx,.52,-.39);envScene.add(o);}
 const pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(envScene,.025);scene.environment=environment.texture;scene.environmentIntensity=.72;envScene.dispose();pmrem.dispose();
 const hemi=new THREE.HemisphereLight('#f2e4ce','#64736b',.46);scene.add(hemi);
 const key=new THREE.DirectionalLight('#fff0d9',2.65);key.position.set(-.70,.78,-.30);key.castShadow=true;Object.assign(key.shadow.camera,{left:-.6,right:.6,top:.58,bottom:-.58,near:.08,far:2.8});key.shadow.mapSize.set(1536,1536);key.shadow.normalBias=.00042;key.shadow.bias=-.00015;key.shadow.radius=5;scene.add(key);
 const fill=new THREE.DirectionalLight('#d6e5e5',.54);fill.position.set(.6,.56,.42);scene.add(fill);
 const woodMap=makeMap('wood',512),woodBump=makeBump('wood',256),linenMap=makeMap('linen',512),linenBump=makeBump('linen',256),steelMap=makeMap('steel',512),steelBump=makeBump('steel',256),liner=makeMap('liner',512),plaster=makeMap('plaster',256),shadow=shadowMap(),leather=makeMap('leather',256),glazeMap=glazedCeramicMap(),stoneFloor=makeMap('floor',512);
 stoneFloor.repeat.set(6,6);
 woodMap.repeat.set(1,1);woodBump.repeat.copy(woodMap.repeat);linenMap.repeat.set(5,4);linenBump.repeat.copy(linenMap.repeat);steelMap.repeat.set(2,1);steelBump.repeat.set(2,1);
 const linerMaps=new Map([['metal',liner]]);
 function getLiner(id){if(!LINER_STYLES.includes(id))throw Error('Bilinmeyen tekne tabanı.');if(!linerMaps.has(id))linerMaps.set(id,makeMap(id,512));return linerMaps.get(id);}
 let linerId=LINER_STYLES.includes(linerStyle)?linerStyle:'metal';const currentLiner=getLiner(linerId);
 const mat={
  wood:new THREE.MeshPhysicalMaterial({color:'#ffffff',map:woodMap,bumpMap:woodBump,bumpScale:.00028,roughness:.47,clearcoat:.17,clearcoatRoughness:.53,anisotropy:.12}),
  end:new THREE.MeshStandardMaterial({color:'#b9a18c',map:woodMap,bumpMap:woodBump,bumpScale:.0004,roughness:.64}),
  darkWood:material('#3e2e24',.53),
  linen:new THREE.MeshStandardMaterial({color:'#f1e4cd',map:linenMap,bumpMap:linenBump,bumpScale:.00018,roughness:.97}),
  tray:new THREE.MeshPhysicalMaterial({color:'#8d8d82',map:steelMap,bumpMap:steelBump,bumpScale:.00023,roughness:.39,metalness:.91,anisotropy:.30,envMapIntensity:.85}),
  rim:new THREE.MeshPhysicalMaterial({color:'#b59d79',map:steelMap,bumpMap:steelBump,bumpScale:.00012,roughness:.34,metalness:.94,anisotropy:.30,envMapIntensity:.79}),
  lip:material('#665c45',.40,.88),
  bronze:new THREE.MeshPhysicalMaterial({color:'#9c7447',metalness:.88,roughness:.35,clearcoat:.09}),
  steel:new THREE.MeshPhysicalMaterial({color:'#b6c1bb',metalness:.97,roughness:.24,anisotropy:.18}),
  rubber:material('#242923',.85),rosewood:new THREE.MeshPhysicalMaterial({color:'#bda48d',map:woodMap,bumpMap:woodBump,bumpScale:.00018,roughness:.38,clearcoat:.27,clearcoatRoughness:.39}),pot:new THREE.MeshPhysicalMaterial({color:'#ffffff',map:glazeMap,roughness:.25,clearcoat:.70,clearcoatRoughness:.24,ior:1.49}),
  cobalt:new THREE.MeshPhysicalMaterial({color:'#2b5775',roughness:.31,clearcoat:.49,clearcoatRoughness:.31}),
  paper:new THREE.MeshStandardMaterial({color:'#d8c9ab',bumpMap:linenBump,bumpScale:.000045,roughness:.96}),floor:new THREE.MeshStandardMaterial({color:'#ffffff',map:currentLiner,roughness:.69}),
  wall:new THREE.MeshStandardMaterial({color:'#b1a79a',map:plaster,roughness:.97}),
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
 for(const x of [-.37,.37])for(const z of [-.24,.24])rounded(set,.043,.20,.043,x,-.164,z,mat.darkWood,.003);
 rounded(set,.797,.0038,.404,-.010,-.008,.005,mat.linen,.006);
 // Woven selvage, not decorative motif under the drawing.
 for(const zz of [-.193,.203]){rounded(set,.790,.0015,.006,-.010,-.0054,zz,mat.darkWood,.0003);rounded(set,.790,.0007,.002,-.010,-.0046,zz+.0015,mat.tag,.0003);}
 // Pale plaster far back stays outside the working footprint.
 const roomGround=makeMesh(set,new THREE.PlaneGeometry(2.6,2.6),new THREE.MeshStandardMaterial({color:'#8d8b7e',map:stoneFloor,roughness:.86}),0,-.266,0,false);roomGround.rotation.x=-Math.PI/2;
 const background=makeMesh(set,new THREE.PlaneGeometry(2.5,.96),mat.wall,0,.214,-.368,false);background.receiveShadow=true;
 const tile=canvasFor(128),tg=tile.getContext('2d');tg.fillStyle='#365568';tg.fillRect(0,0,128,128);
 // Original restrained eight-petal geometry, not a scanned decorative tile.
 tg.strokeStyle='#c0c9bb';tg.lineWidth=1.6;tg.strokeRect(3,3,122,122);tg.strokeStyle='#c4c7af';
 for(let i=0;i<8;i++){const a=i*Math.PI/4;tg.save();tg.translate(64,64);tg.rotate(a);tg.beginPath();tg.ellipse(25,0,23.5,8,0,0,TAU);tg.stroke();tg.restore();}
 tg.fillStyle='#243c50';tg.beginPath();tg.arc(64,64,10,0,TAU);tg.fill();tg.fillStyle='#cfb187';tg.beginPath();tg.arc(64,64,3.1,0,TAU);tg.fill();
 const tileTex=new THREE.CanvasTexture(tile);tileTex.colorSpace=THREE.SRGBColorSpace;tileTex.anisotropy=4;
 const tileMat=new THREE.MeshPhysicalMaterial({map:tileTex,color:'#ded9cb',roughness:.42,clearcoat:.39,clearcoatRoughness:.32});
 const grout=material('#5b5e53',.93);rounded(set,1.42,.104,.009,0,.019,-.359,grout,.001);
 for(let i=-13;i<=13;i++)for(let j=0;j<2;j++){
  const tt=rounded(set,.050,.050,.006,i*.052,-.005+j*.052,-.350,tileMat,.00055);tt.castShadow=false;
 }
 const topTrim=rounded(set,1.42,.010,.015,0,.077,-.349,mat.darkWood,.0015);topTrim.castShadow=false;
 const backTrim=rounded(set,1.42,.018,.017,0,-.045,-.349,mat.end,.0018);backTrim.castShadow=false;
 const tray=new THREE.Group();tray.name='Shallow metal ebru tekne';set.add(tray);
 ovalShadow(tray,0,0,OUT_W+.045,OUT_D+.05,mat.shadow,-.0047);
 rounded(tray,OUT_W,.006,OUT_D,0,0,0,mat.darkWood,.003);
 rounded(tray,OUT_W-.008,.004,OUT_D-.008,0,.004,0,mat.tray,.002);
 makeMesh(tray,roundedRing(OUT_W,OUT_D,.0125,.012,.023,.0012),mat.tray,0,.004,0);
 makeMesh(tray,roundedRing(OUT_W+.002,OUT_D+.002,.0105,.013,.0016,.00115),mat.rim,0,.0272,0);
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
 function bowl(x,z,color,rinse=false){
  const root=new THREE.Group();root.position.set(x,-.003,z);bowlMeshes.add(root);ovalShadow(root,0,0,.061,.057,mat.shadow,.0004);
  const r=rinse?.024:.0215,h=rinse?.024:.0215;const profile=[
    [0,0],[r*.48,0],[r*.56,.0008],[r*.57,.002],[r*.60,.0032],[r*.78,.006],[r*.87,h*.46],[r*.95,h*.67],[r*.99,h*.84],[r,h*.92],[r*.996,h*.97],[r*.965,h],[r*.926,h],[r*.905,h*.96],[r*.87,h*.85],[r*.78,h*.50],[r*.58,.006],[r*.42,.0045],[0,.0045]
  ].map(([a,b])=>new THREE.Vector2(a,b));
  const pottery=makeMesh(root,new THREE.LatheGeometry(profile,40),mat.pot,0,0,0);
  ring(root,r*.977,.00037,0,h-.0003,0,mat.cobalt);
  const pigment=new THREE.MeshPhysicalMaterial({color:new THREE.Color(color).multiplyScalar(rinse?.85:.71),roughness:rinse?.15:.31,clearcoat:rinse?.65:.32,clearcoatRoughness:.29,metalness:0,ior:1.333,envMapIntensity:.48});
  const disk=makeMesh(root,new THREE.CircleGeometry(r*.84,48),pigment,0,h*.76,0,false);disk.rotation.x=-Math.PI/2;disk.receiveShadow=false;
  if(!rinse)bowls.push(pigment);
 }
 DEFAULT_PALETTE.forEach((v,i)=>bowl(-.282,-.138+i*.055,palette[i]??v));bowl(-.282,.204,0x839b93,true);
 // Glazed rinse cup and folded cotton absorbent paper, out of the tray footprint.
 const paperGroup=new THREE.Group();paperGroup.position.set(-.13,-.004,.219);set.add(paperGroup);ovalShadow(paperGroup,0,0,.175,.082,mat.shadow,.0002);
 for(let i=0;i<5;i++){const o=rounded(paperGroup,.145,.0016,.069,(i%2?-.0015:.001),.0013+i*.0015,0,mat.paper,.00035);o.rotation.y=(i-2)*.006;}
 // Brass handled cup rests on a folded woven pad; this is an actual empty utensil.
 rounded(set,.096,.0022,.075,.02,-.004,.221,mat.linen,.0014);
 const waterCup=new THREE.Group();waterCup.position.set(.041,-.001,.219);set.add(waterCup);
 const cupP=[[0,0],[.016,0],[.021,.002],[.022,.020],[.0225,.027],[.021,.027],[.0195,.0255],[.019,.003],[0,.003]].map(p=>new THREE.Vector2(...p));
 makeMesh(waterCup,new THREE.LatheGeometry(cupP,36),mat.bronze,0,0,0);
 const cupWater=makeMesh(waterCup,new THREE.CircleGeometry(.019,36),new THREE.MeshPhysicalMaterial({color:'#8e9e92',roughness:.15,clearcoat:.75,metalness:0}),0,.021,0,false);cupWater.rotation.x=-Math.PI/2;const cupHandle=makeMesh(waterCup,new THREE.TorusGeometry(.013,.0021,8,28),mat.bronze,.027,.015,0);cupHandle.rotation.y=0;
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
 const restMat=new THREE.MeshStandardMaterial({color:'#d7cbc1',map:leather,roughness:.86,bumpMap:leather,bumpScale:.000065}),selectedMat=new THREE.MeshBasicMaterial({color:'#d6b982',toneMapped:false,transparent:true,opacity:.75,depthWrite:false});
 for(let i=0;i<TOOL_IDS.length;i++){
  const id=TOOL_IDS[i],g=new THREE.Group();g.position.set(.320,-.0026,-.155+i*.052);g.rotation.y=(i%3-1)*.024;g.userData.tool=id;g.userData.label=TOOL_LABEL[id];toolRoot.add(g);toolGroups.set(id,g);
  ovalShadow(g,0,0,.165,.045,mat.shadow,.0004);
  // Individual shallow leather/wood rests with fine brass end markings.
  rounded(g,.162,.003,.043,0,.0018,0,mat.darkWood,.0017);
  rounded(g,.157,.0021,.039,0,.0041,0,restMat,.0017);
  rounded(g,.153,.002,.002,0,.0051,-.016,mat.tag,.0004);
  makers[id](g);
  const mark=rounded(g,.003,.0009,.032,-.077,.0055,0,selectedMat,.0002);mark.visible=false;g.userData.selectedMarker=mark;
 }
 // A single folded textile strip and paper stack ground the palette, no hand/arm/character.
 let activeTool=null,disposed=false,view='perspective',clarityValue=1,filmFinishValue=0,lastMask={bareCount:0,paintedCount:0,method:'exact-ground'},drawCount=0;
 const camera=new THREE.PerspectiveCamera(43,1,.012,5),top=new THREE.OrthographicCamera(-.42,.42,.28,-.28,.01,5);
 const look=new THREE.Vector3(.018,.005,.015);
 const points=[new THREE.Vector3(-.322,0,-.181),new THREE.Vector3(.409,0,-.181),new THREE.Vector3(.409,.028,.244),new THREE.Vector3(-.322,.028,.244)];
 const dir=new THREE.Vector3(),caster=new THREE.Raycaster(),ndc=new THREE.Vector2();
 function fit(w,h){let aspect=w/h;
  top.position.set(.038,.90,.022);top.up.set(0,0,-1);top.lookAt(.038,.020,.022);const tw=Math.max(.795,.517*aspect),th=tw/aspect;Object.assign(top,{left:-tw/2,right:tw/2,top:th/2,bottom:-th/2});top.updateProjectionMatrix();top.updateMatrixWorld(true);
  camera.aspect=aspect;camera.position.set(.123,.741,.608);camera.lookAt(look);camera.fov=43;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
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
 function toolAt(p){caster.setFromCamera(p,current());const o=caster.intersectObjects([...toolGroups.values()],true)[0]?.object;if(!o)return null;for(let n=o;n;n=n.parent)if(n.userData.tool)return n.userData.tool;return null;}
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
 function stats(){return {view,activeTool,clarity:clarityValue,filmFinish:filmFinishValue,availableTools:[...toolSet].filter(id=>toolGroups.has(id)),displayTools:TOOL_IDS.map(id=>({id,label:TOOL_LABEL[id],active:toolSet.has(id)})),sourceWidth:canvas.width,sourceHeight:canvas.height,aspect,trayWidth:W,trayDepth:D,liner:linerId,partialCount:lastMask.partialCount??0,fullCount:lastMask.fullCount??lastMask.paintedCount,materialCoverage:lastMask.coverage??null,materialSampleWidth:lastMask.sampleWidth??canvas.width,materialSampleHeight:lastMask.sampleHeight??canvas.height,bareCount:lastMask.bareCount,paintedCount:lastMask.paintedCount,maskMethod:lastMask.method,bristles:bristleCount,combTeeth,drawCount,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,handMeshes:0};}
 function dispose(){
  if(disposed)return;disposed=true;observer.disconnect();const geometry=new Set(),mats=new Set(),textures=new Set([paintTex,maskTex,materialTex,...linerMaps.values()]);scene.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m));});for(const m of mats)for(const k of Object.keys(m))if(m[k]?.isTexture)textures.add(m[k]);for(const t of [woodMap,woodBump,linenMap,linenBump,steelMap,steelBump,liner,plaster,shadow,leather,glazeMap,stoneFloor])textures.add(t);geometry.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());environment.dispose();renderer.dispose();renderer.domElement.remove();
 }
 update(materialSamples);resize();return {update,setView,setTool,setPalette,setClarity,setFilmFinish,setLiner,projectUV,stats,dispose,canvas:renderer.domElement,toolLabels:TOOL_LABEL};
}
