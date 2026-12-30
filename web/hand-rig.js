import * as THREE from 'three';
import {createHumanHand} from './hand-human.js';

// Lightweight articulated right hand. Each digit's centerline is posed through
// metacarpal/phalange joints, with a continuous tapered skin surface and a nail.
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const Y=V(0,1,0),Z=V(0,0,1);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const anchor={
 needle:[0,.97,0],air:[0,.97,0],drop:[0,1.05,0],spray:[0,1.02,0],
 comb:[0,.92,.555],swirl:[0,.97,0]
};
const gripStyle={
 needle:{pinch:1,close:.72},air:{pinch:.94,close:.74},drop:{pinch:.80,close:.79},
 spray:{pinch:0,close:.86},comb:{pinch:.15,close:.94},
 swirl:{pinch:.72,close:.79}
};


// Tool-centric finger chain around the shaft. Radial clearance keeps the
// articulated phalanges outside the handle as the knuckles flex. Each digit
// has a different opposition/curl; pressure, motion and dipping are analog.
export function fingerJointPose(i,{closure=.8,pinch=0,pressure=.6,loading=0,speed=0}={}){
 const y=[.284,.085,-.105,-.267][i],size=[1,1.055,.94,.85][i],flex=clamp(closure+.08*pressure+.05*loading);
 const tuck=i===0?0:pinch*[0,.16,.29,.44][i],spacing=(1-flex)*.035;
 const polar=(r,a,dy)=>V(r*Math.cos(a),y+dy,r*Math.sin(a));
 const points=[V(.34+[.024,0,.012,.047][i],y,.098+[.004,.006,-.013,-.033][i])];
 // Joints are positioned around a minimum inner radius rather than allowing
 // the old straight interpolation to pass through the solid shaft.
 const angles=[.63+.08*flex,1.55+.16*flex,2.52+.23*flex,3.38+.27*flex].map((a,j)=>a+[.035,-.012,-.052,-.14][i]*(j+1));
 const radii=[.224,.181,.163,.154].map((r,j)=>r+spacing+(.036+.054*j)*tuck);
 // Index/thumb form a pinch; middle/ring/little tuck towards the palm.
 for(let j=0;j<4;j++){
  const a=angles[j]-(.13+.22*j)*tuck+.025*speed*(j-1);
  points.push(polar(radii[j]*Math.max(.91,size),a,.008*j+.009*Math.sin(j*.8)*flex-.012*tuck*j+[.006,0,-.004,-.009][i]*j));
 }
 return points;
}



// Fine, neutral microtexture generated on-device. The skin has subtle pore
// variation and the cloth has a woven relief; neither uses a photograph.
function materialGrain(kind){
 const n=128,data=new Uint8Array(n*n*4),cloth=kind==='cloth';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const r=Math.sin(x*12.9898+y*78.233)*43758.5453,noise=r-Math.floor(r)-.5;
  const pore=.5+.5*Math.sin(x*1.91+y*2.27)*Math.cos(x*2.64-y*1.31);
  const weave=.5+.5*Math.sin(x*Math.PI*.72)*Math.sin(y*Math.PI*.72);
  const value=cloth?Math.round(225+22*weave+7*noise):Math.round(235+14*pore+8*noise),i=(y*n+x)*4;
  data[i]=data[i+1]=data[i+2]=clamp(value,0,255);data[i+3]=255;
 }
 const t=new THREE.DataTexture(data,n,n);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
const smooth=t=>t*t*(3-2*t);
function interpolateSections(stations,t){
 const u=clamp(t)*(stations.length-1),i=Math.min(stations.length-2,Math.floor(u)),a=stations[i],b=stations[i+1],f=smooth(u-i);
 return a.map((v,k)=>v+(b[k]-v)*f);
}
function indexedSurface(rings,sides){
 const count=(rings+1)*(sides+1),position=new Float32Array(count*3),uv=new Float32Array(count*2),colors=new Float32Array(count*3),indices=[];
 for(let i=0;i<=rings;i++)for(let j=0;j<=sides;j++){const k=i*(sides+1)+j;uv[k*2]=j/sides;uv[k*2+1]=i/rings;colors[k*3]=colors[k*3+1]=colors[k*3+2]=1;}
 for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+1,c=a+sides+1,d=c+1;indices.push(a,b,c,b,d,c);}
 const geometry=new THREE.BufferGeometry(),attribute=new THREE.BufferAttribute(position,3);attribute.setUsage(THREE.DynamicDrawUsage);
 geometry.setAttribute('position',attribute);geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));geometry.setIndex(indices);return {geometry,attribute,position,colors};
}

// Sculpted palm: one asymmetric continuous surface, with rounded
// metacarpal contours and thenar/hypothenar eminences blended into the skin.
// The first section is small and buried beneath the finger roots; the wrist
// overlap is intentionally internal rather than a separate ball joint.
function makePalm(parent,material){
 const rings=18,sides=22,{geometry,position,colors}=indexedSurface(rings,sides),center=V(.36,.024,.124);
 const stations=[
  [.168,.006,.108,.001,.001],[.216,.012,.115,.235,.085],
  [.293,.019,.121,.385,.134],[.385,.020,.132,.409,.172],
  [.475,.017,.139,.365,.158],[.552,.024,.145,.285,.143],
  [.632,.034,.150,.200,.126],[.704,.035,.151,.172,.119]
 ];
 for(let i=0;i<=rings;i++){
  const [x,cy,cz,ry,rz]=interpolateSections(stations,i/rings);
  for(let j=0;j<=sides;j++){
   const a=j/sides*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),yy=cy+ry*Math.sign(ca)*Math.pow(Math.abs(ca),.88);
   const inside=Math.max(0,sa),thenar=Math.exp(-Math.pow((x-.39)/.17,2)-Math.pow((yy-.228)/.15,2)),hypo=Math.exp(-Math.pow((x-.41)/.16,2)-Math.pow((yy+.23)/.13,2));
   const dorsal=Math.max(0,-sa),ridge=.015*Math.exp(-Math.pow((x-.30)/.11,2))*(.5+.5*Math.cos((yy+.03)*28));
   const zz=cz+rz*sa*(sa<0?.82:1)+inside*(.042*thenar+.033*hypo)-dorsal*ridge;
   const k=(i*(sides+1)+j)*3;position[k]=x-center.x;position[k+1]=yy-center.y;position[k+2]=zz-center.z;
   const line1=Math.exp(-Math.pow((yy-(.08-.70*(x-.37)))/.019,2)),line2=Math.exp(-Math.pow((yy-(-.135+.46*(x-.39)))/.017,2)),crease=inside*(.070*line1+.055*line2)*Math.exp(-Math.pow((x-.40)/.22,2));
   const n=.013*Math.sin(x*33+yy*19),warm=.025+inside*(.025+.05*thenar+.025*hypo);
   colors[k]=clamp(.98+n+warm*.55-crease*.5,.88,1);colors[k+1]=clamp(.985+n-warm*.65-crease,.82,1);colors[k+2]=clamp(.98+n-warm*.86-crease,.82,1);
  }
 }
 geometry.computeVertexNormals();geometry.computeBoundingSphere();const mesh=new THREE.Mesh(geometry,material);mesh.name='palm';mesh.position.copy(center);parent.add(mesh);return mesh;
}

// A closed-looking continuous cross-section sweep along an anatomical
// centreline. Smooth curved tangents keep the wrist and forearm from looking
// like hinged cylinders. The draped sleeve uses the same topology and
// physically raised/indented cloth folds; only its small vertex set is
// updated at the rig's existing pose cadence.
function makeSweep(parent,name,material,rings,sides,kind){
 const {geometry,attribute,position,colors}=indexedSurface(rings,sides),mesh=new THREE.Mesh(geometry,material);
 mesh.name=name;mesh.frustumCulled=false;parent.add(mesh);
 const p=V(),tangent=V(),up=V(),side=V(),q=V();
 const profiles={
  skin:[[.245,.139],[.180,.122],[.169,.121],[.188,.137],[.226,.155],[.258,.183],[.270,.202]],
  sleeve:[[.175,.132],[.213,.172],[.263,.209],[.30,.25],[.335,.283],[.35,.31],[.349,.325]],
  cuff:[[.158,.115],[.172,.125],[.169,.123],[.165,.125],[.179,.137],[.188,.145]]
 };
 const stations=profiles[kind],skin=kind==='skin',cuff=kind==='cuff';
 // UV follows the actual fabric's longitudinal direction, not scene axes.
 const uv=geometry.attributes.uv;for(let i=0;i<=rings;i++)for(let j=0;j<=sides;j++){const k=i*(sides+1)+j;uv.setXY(k,j/sides*(skin?2:3),i/rings*(skin?3:6));}
 function pose(points,flex=0){
  const curve=new THREE.CatmullRomCurve3(points,false,'centripetal');
  for(let i=0;i<=rings;i++){
   const t=i/rings,[ry,rz]=interpolateSections(stations,t);curve.getPoint(t,p);curve.getTangent(t,tangent);up.copy(Y).addScaledVector(tangent,-Y.dot(tangent)).normalize();if(up.lengthSq()<.01)up.copy(Z);side.crossVectors(tangent,up).normalize();
   for(let j=0;j<=sides;j++){
    const a=j/sides*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
    const axial=Math.sin(Math.PI*t),creases=skin?0:(cuff?.026*Math.cos(a*9+t*19):(.061*Math.sin(a*5.0+t*7.1)+.030*Math.sin(a*9.0-t*11)+.022*Math.cos(a*3+t*17))*Math.pow(Math.max(.12,axial),.6));
    const wristRidge=skin?.022*Math.exp(-Math.pow((t-.27)/.15,2))*(Math.pow(Math.max(0,Math.cos(a-.52)),7)+.65*Math.pow(Math.max(0,Math.cos(a-2.45)),9)):0;
    const fold=1+creases,bulge=skin?(.012*Math.sin(a*2+1)*Math.sin(t*Math.PI)):0;
    q.copy(p).addScaledVector(up,ca*(ry*fold+bulge)+(!skin&& !cuff?-.017*axial:0)).addScaledVector(side,sa*(rz*fold+wristRidge));
    const k=(i*(sides+1)+j)*3;position[k]=q.x;position[k+1]=q.y;position[k+2]=q.z;
    if(skin){const warm=.021*Math.max(0,sa)+.014*Math.exp(-Math.pow((t-.25)/.15,2)),vein=.014*Math.exp(-Math.pow((Math.sin(a*1.5+t*3)-.20)*4,2))*Math.sin(t*Math.PI),n=.009*Math.sin(a*13+t*37);colors[k]=clamp(.98+n+warm*.3-vein*.45,.85,1);colors[k+1]=clamp(.985+n-warm*.55,.86,1);colors[k+2]=clamp(.98+n-warm*.80+vein*.4,.84,1);}
    else{const seam=Math.exp(-Math.pow(Math.sin(a-.6)*24,2));const value=clamp(.90+creases*.92-.032*Math.max(0,-ca)+.012*Math.sin(a*13+t*31)-.052*seam,.77,1);colors[k]=value;colors[k+1]=clamp(value*.99,.8,1);colors[k+2]=clamp(value*.98,.8,1);}
   }
  }
  attribute.needsUpdate=true;geometry.attributes.color.needsUpdate=true;geometry.computeVertexNormals();
 }
 return {mesh,pose};
}

// Shallow curved fingernail plate, not a spherical stud. Its perimeter
// contacts the tapered distal skin and it moves along the final phalanx.
function makeNail(parent,material,thickness,length,name){
 const rings=5,sides=16,vertices=[],indices=[],uv=[];
 for(let i=0;i<=rings;i++)for(let j=0;j<sides;j++){const r=i/rings,a=j/sides*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),shape=sa<0?.89:1;vertices.push(thickness*.59*r*ca*shape,length*.082*r*sa,.004+.009*(1-r*r));uv.push(.5+.5*r*ca,.5+.5*r*sa);}
 for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=(i+1)*sides+j,d=(i+1)*sides+(j+1)%sides;indices.push(a,c,b,b,c,d);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 const mesh=new THREE.Mesh(geometry,material);mesh.name=name;parent.add(mesh);return mesh;
}

function createDigit(parent,skin,nailMat,name,thickness,length){
 const rings=18,sides=14,arr=new Float32Array((rings+1)*sides*3),colors=new Float32Array((rings+1)*sides*3),uv=new Float32Array((rings+1)*sides*2),indices=[];for(let i=0;i<=rings;i++)for(let j=0;j<sides;j++){const k=i*sides+j;uv[k*2]=j/sides;uv[k*2+1]=i/rings;}
 for(let i=0;i<=rings;i++){const t=i/rings;const crease=Math.exp(-Math.pow((t-.32)*31,2))*.15+Math.exp(-Math.pow((t-.62)*36,2))*.16;for(let j=0;j<sides;j++){const k=(i*sides+j)*3,d=1-crease*(.35+.65*Math.max(0,Math.cos(j/sides*Math.PI*2)));const warmth=.022*Math.exp(-Math.pow((t-.86)*7,2));colors[k]=Math.min(1,d+warmth);colors[k+1]=d*.985-warmth*.45;colors[k+2]=d*.975-warmth*.6;}}
 for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
  const a=i*sides+j,b=i*sides+(j+1)%sides,c=(i+1)*sides+j,d=(i+1)*sides+(j+1)%sides;
  indices.push(a,b,c,b,d,c);
 }
 const geo=new THREE.BufferGeometry();
 const attr=new THREE.BufferAttribute(arr,3);attr.setUsage(THREE.DynamicDrawUsage);
 geo.setAttribute('position',attr);geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setAttribute('color',new THREE.BufferAttribute(colors,3));geo.setIndex(indices);
 const mesh=new THREE.Mesh(geo,skin);mesh.name=name;
 mesh.frustumCulled=false;parent.add(mesh);
 const nail=makeNail(parent,nailMat,thickness,length,name+'-nail');
 const u=V(),v=V(),tangent=V(),p=V(),q=V(),nailDir=V(),up=V();
 const basis=new THREE.Matrix4();
 function pose(points,pressure=.6){
  const curve=new THREE.CatmullRomCurve3(points,false,'centripetal');
  // Rounded knuckles and softer, tapered distal tips. The tiny closed tip
  // ring creates a continuous silhouette with no exposed cylinder ends.
  for(let i=0;i<=rings;i++){
   const t=i/rings;curve.getPoint(t,p);curve.getTangent(t,tangent);
   u.crossVectors(tangent,Y);
   if(u.lengthSq()<.01)u.crossVectors(tangent,Z);
   u.normalize();v.crossVectors(tangent,u).normalize();
   const taper=t>.84?Math.max(.025,Math.sqrt(Math.max(0,1-Math.pow((t-.84)/.16,2)))):1;
   const bulges=1+.075*Math.exp(-Math.pow((t-.30)*9,2))+.06*Math.exp(-Math.pow((t-.59)*11,2))-.065*Math.exp(-Math.pow((t-.42)*12,2));
   const radius=thickness*(1-.29*t)*bulges*taper;
   for(let j=0;j<sides;j++){
    const a=j/sides*Math.PI*2;const k=(i*sides+j)*3;
    const compression=(t>.68?1-.075*pressure:1);q.copy(p).addScaledVector(u,Math.cos(a)*radius*compression*(.88+.12*Math.sin(t*Math.PI))).addScaledVector(v,Math.sin(a)*radius*(.91+.08*Math.sin(t*Math.PI)));
    arr[k]=q.x;arr[k+1]=q.y;arr[k+2]=q.z;
   }
  }
  attr.needsUpdate=true;geo.computeVertexNormals();
  curve.getPoint(.85,p);curve.getTangent(.85,tangent);
  nailDir.set(p.x,0,p.z).normalize();
  nailDir.addScaledVector(tangent,-nailDir.dot(tangent));
  if(nailDir.lengthSq()<.001)nailDir.copy(Z);
  nailDir.normalize();up.crossVectors(tangent,nailDir).normalize();
  nailDir.crossVectors(up,tangent).normalize();
  nail.position.copy(p).addScaledVector(nailDir,thickness*.746);
  basis.makeBasis(up,tangent,nailDir);nail.quaternion.setFromRotationMatrix(basis);
 }
 return {mesh,nail,pose};
}

export function createHandRig(parent){
 const root=new THREE.Group();root.name='tool-hand-rig';parent.add(root);const gripFrame=new THREE.Group();gripFrame.name='grip-pronation';root.add(gripFrame);
 const skinMap=materialGrain('skin'),clothMap=materialGrain('cloth');
 const skin=new THREE.MeshPhysicalMaterial({color:'#c5967e',map:skinMap,bumpMap:skinMap,bumpScale:.0032,roughness:.56,metalness:0,specularIntensity:.34,clearcoat:.031,clearcoatRoughness:.70,vertexColors:true});
 const fingerSkin=skin.clone();fingerSkin.color.set("#c79780");const nailMat=new THREE.MeshPhysicalMaterial({color:'#d7ad9c',roughness:.46,specularIntensity:.38,clearcoat:.055,clearcoatRoughness:.60});
 const cloth=new THREE.MeshStandardMaterial({color:'#b9ad91',map:clothMap,bumpMap:clothMap,bumpScale:.006,roughness:.97,vertexColors:true});
 const cuffMat=new THREE.MeshStandardMaterial({color:'#867c68',map:clothMap,bumpMap:clothMap,bumpScale:.005,roughness:.93,vertexColors:true});
 const palm=makePalm(gripFrame,skin);palm.visible=false;const human=createHumanHand(gripFrame);
 // Keep named rig landmarks without separate balloon-like skin primitives.
 for(const [name,pos] of [['thenar',[.304,.286,.15]],['hypothenar',[.325,-.225,.16]]]){const o=new THREE.Object3D();o.name=name;o.position.fromArray(pos);gripFrame.add(o);}
 const wrist=new THREE.Object3D();wrist.name='wrist-joint';gripFrame.add(wrist);
 const forearm=makeSweep(gripFrame,'forearm',skin,18,20,'skin');
 const sleeve=makeSweep(gripFrame,'sleeve',cloth,22,22,'sleeve');
 const cuff=makeSweep(gripFrame,'cuff',cuffMat,7,22,'cuff');
 const digits=[
  createDigit(gripFrame,fingerSkin,nailMat,'index',.077,.70),
  createDigit(gripFrame,fingerSkin,nailMat,'middle',.082,.75),
  createDigit(gripFrame,fingerSkin,nailMat,'ring',.073,.68),
  createDigit(gripFrame,fingerSkin,nailMat,'little',.061,.57),
  createDigit(gripFrame,fingerSkin,nailMat,'thumb',.088,.54)
 ];
 forearm.mesh.visible=false;for(const id of ["index","middle","ring","little","thumb"]){gripFrame.getObjectByName(id).visible=false;gripFrame.getObjectByName(id+"-nail").visible=false;}let tool='needle',targetClose=.72,closure=.72,pinch=1,targetPinch=1,
  targetSpeed=0,speed=0,targetLoading=0,loading=0,targetFlick=0,pulse=0,targetPressure=.6,pressure=.6,handedness='right',reduced=false;
 let lastPose='',poseElapsed=1;
 function setTarget({tool:id='needle',contact=false,loading:dip=false,speed:velocity=0,charge=1,flick=0,pressure:loadPressure=.6}={}){
  if(tool!==id)lastPose='';tool=id;const style=gripStyle[id]??gripStyle.needle;
  const a=anchor[id]??anchor.needle;root.position.fromArray(a);
  targetPressure=clamp(Number.isFinite(loadPressure)?loadPressure:.6);targetClose=clamp(style.close+(contact?.035+.10*targetPressure:0)+(dip?.045:0)+.035*(1-clamp(charge)));
  targetPinch=style.pinch;
  targetSpeed=reduced?0:clamp(velocity);
  targetLoading=dip?1:0;
  if(!reduced&&flick>targetFlick)targetFlick=clamp(flick);
 }
 function flick(force=1){if(!reduced)targetFlick=Math.max(targetFlick,clamp(force));}
 function setControls(settings={}){const next=settings.handedness==='left'?'left':'right';if(next!==handedness){handedness=next;root.scale.x=next==='left'?-1:1;lastPose='';}reduced=settings.reduceMotion===true;if(reduced){targetFlick=pulse=0;targetSpeed=speed=0;}return {handedness,reduceMotion:reduced};}
 function draw(){
  // Grip chain follows the shaft exactly. Only small wrist/squeeze degrees of
  // freedom are animated, so the painted tip and the hand never drift apart.
  const wrFlex=.11*speed-.19*loading+.16*pulse+.045*pressure;const pronation=.045+.10*pinch-.12*loading+.09*pulse;gripFrame.rotation.order='YXZ';gripFrame.rotation.y=pronation;gripFrame.rotation.x=tool==='comb'?Math.atan2(.40,.67):0;gripFrame.scale.setScalar(tool==='drop'?.84:tool==='comb'?.81:.77);
  human.pose({closure,pinch,pressure,loading});for(let i=0;i<4;i++)digits[i].pose(fingerJointPose(i,{closure,pinch,pressure,loading,speed}),pressure);
  // Opposable thumb grasps the far side of the shaft; pressure brings the tip
  // slightly closer to the index during dip, contact and dropper squeeze.
  digits[4].pose([
   V(.365,.301,.079),V(.275,.390,.021),V(.105,.346,-.122),
   V(.026+(1-closure)*.039,.257-.021*pinch,-.159+.018*pressure),
   V(-.034+.057*(1-closure),.229+.027*pinch,-.139+.015*pressure)
  ]);
  const w=V(.63,.035,.15),elbow=V(1.49,.27+wrFlex,.48+wrFlex*.38);
  wrist.position.copy(w);wrist.rotation.z=wrFlex;wrist.rotation.x=-.08*loading+.05*speed;
  forearm.pose([V(.535,.026,.139),w,V(.845,.080+wrFlex*.23,.230+wrFlex*.10),V(1.13,.166+wrFlex*.62,.348+wrFlex*.27),elbow],wrFlex);
  const cuffStart=V(.61,.035,.045),cuffMid=V(.69,.045+wrFlex*.12,.085),cuffEnd=V(.81,.065+wrFlex*.20,.14);
  cuff.pose([cuffStart,cuffMid,cuffEnd],wrFlex);
  const outer=V(2.66,.61+wrFlex*.85,1.04+wrFlex*.38);
  sleeve.pose([V(.78,.061+wrFlex*.20,.125),V(1.18,.14+wrFlex*.45,.30),V(1.63,.27+wrFlex*.75,.50),V(2.13,.44+wrFlex*.85,.77),outer],wrFlex);
 }
 function tick(dt=1/60){
  const alpha=1-Math.exp(-Math.max(.001,Math.min(.08,dt))*16);
  closure+=(targetClose-closure)*alpha;pinch+=(targetPinch-pinch)*alpha;pressure+=(targetPressure-pressure)*alpha;
  speed+=(targetSpeed-speed)*alpha;loading+=(targetLoading-loading)*alpha;
  pulse+=(targetFlick-pulse)*Math.min(1,alpha*1.8);
  targetFlick*=Math.exp(-Math.max(.001,dt)*13);
  poseElapsed+=Math.max(.001,dt);const key=[closure,pinch,speed,loading,pulse,pressure].map(n=>Math.round(n*240)).join(',');
  if(key!==lastPose&&(!lastPose||poseElapsed>=1/36)){lastPose=key;poseElapsed=0;draw();}
 }
 setTarget();draw();
 return {root,setTarget,tick,flick,setControls,setAppearance(colors){cloth.color.set(colors[0]);cuffMat.color.set(colors[1]);},get pose(){return {tool,closure,pinch,speed,loading,pulse,pressure,handedness,pronation:gripFrame.rotation.y};}};
}
