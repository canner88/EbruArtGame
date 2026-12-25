import * as THREE from 'three';

// Lightweight articulated right hand. Each digit's centerline is posed through
// metacarpal/phalange joints, with a continuous tapered skin surface and a nail.
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const Y=V(0,1,0),Z=V(0,0,1);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const anchor={
 needle:[0,.97,0],drop:[0,1.05,0],spray:[0,1.02,0],
 comb:[0,.92,.555],swirl:[0,.97,0]
};
const gripStyle={
 needle:{pinch:1,close:.72},drop:{pinch:.80,close:.79},
 spray:{pinch:0,close:.86},comb:{pinch:.15,close:.94},
 swirl:{pinch:.72,close:.79}
};


// Tool-centric finger chain around the shaft. Radial clearance keeps the
// articulated phalanges outside the handle as the knuckles flex. Each digit
// has a different opposition/curl; pressure, motion and dipping are analog.
export function fingerJointPose(i,{closure=.8,pinch=0,pressure=.6,loading=0,speed=0}={}){
 const y=[.30,.096,-.104,-.278][i],size=[1,1.055,.94,.85][i],flex=clamp(closure+.08*pressure+.05*loading);
 const tuck=i===0?0:pinch*[0,.16,.29,.44][i],spacing=(1-flex)*.035;
 const polar=(r,a,dy)=>V(r*Math.cos(a),y+dy,r*Math.sin(a));
 const points=[V(.37,y,.102)];
 // Joints are positioned around a minimum inner radius rather than allowing
 // the old straight interpolation to pass through the solid shaft.
 const angles=[.63+.08*flex,1.55+.16*flex,2.52+.23*flex,3.38+.27*flex];
 const radii=[.224,.181,.163,.154].map((r,j)=>r+spacing+(.055+.075*j)*tuck);
 // Index/thumb form a pinch; middle/ring/little tuck towards the palm.
 for(let j=0;j<4;j++){
  const a=angles[j]-(.13+.22*j)*tuck+.025*speed*(j-1);
  points.push(polar(radii[j]*Math.max(.91,size),a,.004*j+.009*Math.sin(j*.8)*flex-.012*tuck*j));
 }
 return points;
}


function applySkinVariation(geometry,kind){
 const positions=geometry.attributes.position,colors=new Float32Array(positions.count*3);
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
  // Deterministic subtle warm/cool skin variation from geometry, not a
  // copied photograph. Warmer pads/creases, cooler dorsal skin and soft
  // irregular micro variation at each vertex avoid flat plastic shading.
  const n=.035*Math.sin(x*12.91+y*21.74+z*15.82)+.014*Math.sin(x*62.7-y*58.2+z*31.4);
  const pad=Math.max(0,z)*.04,crease=kind==='palm'?.045*Math.exp(-Math.pow((y+.15)*7,2))*(.4+.6*Math.max(0,z)):0;
  colors[i*3]=clamp(.98+n+pad*.6-crease*.3,.8,1);
  colors[i*3+1]=clamp(.99+n-pad*.42-crease,.77,1);
  colors[i*3+2]=clamp(.98+n-pad*.70-crease*.8,.75,1);
 }
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
}

function ellipsoid(parent,mat,center,scale,name=''){
 const geo=new THREE.SphereGeometry(1,18,12);if(mat.vertexColors)applySkinVariation(geo,name);const o=new THREE.Mesh(geo,mat);
 o.position.fromArray(center);o.scale.fromArray(scale);o.name=name;
 parent.add(o);return o;
}
function adjustableRod(parent,mat,r1,r2,name){
 const geo=new THREE.CylinderGeometry(r2,r1,1,16,2);if(mat.vertexColors)applySkinVariation(geo,name);const o=new THREE.Mesh(geo,mat);
 o.name=name;parent.add(o);return o;
}
function fitRod(o,a,b){
 const v=b.clone().sub(a);const length=v.length();
 o.position.copy(a).addScaledVector(v,.5);
 o.scale.y=Math.max(.0001,length);o.quaternion.setFromUnitVectors(Y,v.normalize());
}
function createDigit(parent,skin,nailMat,name,thickness,length){
 const rings=14,sides=10,arr=new Float32Array((rings+1)*sides*3),colors=new Float32Array((rings+1)*sides*3),indices=[];
 for(let i=0;i<=rings;i++){const t=i/rings;const crease=Math.exp(-Math.pow((t-.32)*28,2))*.11+Math.exp(-Math.pow((t-.62)*32,2))*.12;for(let j=0;j<sides;j++){const k=(i*sides+j)*3,d=1-crease*(.35+.65*Math.max(0,Math.cos(j/sides*Math.PI*2)));const warmth=.022*Math.exp(-Math.pow((t-.86)*7,2));colors[k]=Math.min(1,d+warmth);colors[k+1]=d*.985-warmth*.45;colors[k+2]=d*.975-warmth*.6;}}
 for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
  const a=i*sides+j,b=i*sides+(j+1)%sides,c=(i+1)*sides+j,d=(i+1)*sides+(j+1)%sides;
  indices.push(a,b,c,b,d,c);
 }
 const geo=new THREE.BufferGeometry();
 const attr=new THREE.BufferAttribute(arr,3);attr.setUsage(THREE.DynamicDrawUsage);
 geo.setAttribute('position',attr);geo.setAttribute('color',new THREE.BufferAttribute(colors,3));geo.setIndex(indices);
 const mesh=new THREE.Mesh(geo,skin);mesh.name=name;
 mesh.frustumCulled=false;parent.add(mesh);
 const nail=ellipsoid(parent,nailMat,[0,0,0],[thickness*.61,length*.045,thickness*.18],name+'-nail');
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
   const radius=thickness*(1-.31*t)*bulges*taper;
   for(let j=0;j<sides;j++){
    const a=j/sides*Math.PI*2;const k=(i*sides+j)*3;
    const compression=(t>.68?1-.075*pressure:1);q.copy(p).addScaledVector(u,Math.cos(a)*radius*compression).addScaledVector(v,Math.sin(a)*radius);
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
  nail.position.copy(p).addScaledVector(nailDir,thickness*.70);
  basis.makeBasis(up,tangent,nailDir);nail.quaternion.setFromRotationMatrix(basis);
 }
 return {mesh,nail,pose};
}

export function createHandRig(parent){
 const root=new THREE.Group();root.name='tool-hand-rig';parent.add(root);const gripFrame=new THREE.Group();gripFrame.name='grip-pronation';root.add(gripFrame);
 const skin=new THREE.MeshPhysicalMaterial({color:'#d3a78c',roughness:.65,metalness:0,specularIntensity:.33,clearcoat:.035,clearcoatRoughness:.77,vertexColors:true});
 const palmShade=new THREE.MeshPhysicalMaterial({color:'#c9987b',roughness:.72,specularIntensity:.26,vertexColors:true});const fingerSkin=skin.clone();fingerSkin.vertexColors=true;
 const nailMat=new THREE.MeshPhysicalMaterial({color:'#dfb9a5',roughness:.38,specularIntensity:.48,clearcoat:.13,clearcoatRoughness:.54});
 const cloth=new THREE.MeshStandardMaterial({color:'#b9ad91',roughness:.9});
 const cuffMat=new THREE.MeshStandardMaterial({color:'#867c68',roughness:.9});
 const palm=ellipsoid(gripFrame,skin,[.36,.024,.124],[.34,.42,.183],'palm');
 palm.rotation.z=.10;
 const thumbPad=ellipsoid(gripFrame,skin,[.304,.286,.15],[.185,.192,.147],'thenar');
 thumbPad.rotation.z=-.35;
 ellipsoid(gripFrame,palmShade,[.325,-.225,.16],[.225,.19,.13],'hypothenar');
 const wrist=ellipsoid(gripFrame,skin,[.63,.03,.15],[.205,.255,.17],'wrist-joint');
 const forearm=adjustableRod(gripFrame,skin,.185,.265,'forearm');
 const sleeve=adjustableRod(gripFrame,cloth,.252,.30,'sleeve');
 const cuff=adjustableRod(gripFrame,cuffMat,.270,.270,'cuff');
 const digits=[
  createDigit(gripFrame,fingerSkin,nailMat,'index',.083,.71),
  createDigit(gripFrame,fingerSkin,nailMat,'middle',.088,.75),
  createDigit(gripFrame,fingerSkin,nailMat,'ring',.080,.69),
  createDigit(gripFrame,fingerSkin,nailMat,'little',.067,.58),
  createDigit(gripFrame,fingerSkin,nailMat,'thumb',.098,.54)
 ];
 let tool='needle',targetClose=.72,closure=.72,pinch=1,targetPinch=1,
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
  const wrFlex=.11*speed-.19*loading+.16*pulse+.045*pressure;const pronation=.045+.10*pinch-.12*loading+.09*pulse;gripFrame.rotation.y=pronation;
  for(let i=0;i<4;i++)digits[i].pose(fingerJointPose(i,{closure,pinch,pressure,loading,speed}),pressure);
  // Opposable thumb grasps the far side of the shaft; pressure brings the tip
  // slightly closer to the index during dip, contact and dropper squeeze.
  digits[4].pose([
   V(.38,.353,.095),V(.273,.42,.026),V(.115,.354,-.137),
   V(.012+(1-closure)*.045,.255-.021*pinch,-.176+.018*pressure),
   V(-.045+.066*(1-closure),.205+.035*pinch,-.152+.018*pressure)
  ]);
  const w=V(.63,.035,.15),elbow=V(1.45,.27+wrFlex,.47+wrFlex*.38);
  wrist.position.copy(w);wrist.rotation.z=wrFlex;wrist.rotation.x=-.08*loading+.05*speed;
  fitRod(forearm,w,elbow);
  const cuffStart=elbow.clone().lerp(w,.075);
  const outer=V(2.04,.39+wrFlex*.9,.72+wrFlex*.38);
  fitRod(sleeve,cuffStart,outer);
  fitRod(cuff,cuffStart.clone().lerp(outer,.02),cuffStart.clone().lerp(outer,.135));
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
