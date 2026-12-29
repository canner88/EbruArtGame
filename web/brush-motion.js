import * as THREE from 'three';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

// Each visible bristle is a separate small elastic rod with its own
// compliance, damping and rest geometry. Root rings are attached to the
// ferrule; free tip displacement varies quadratically along the strand.
export function createBristleFlex(mesh,index){
 const geometry=mesh.geometry,position=geometry.attributes.position,len=geometry.parameters.height,rest=Float32Array.from(position.array);
 position.setUsage(THREE.DynamicDrawUsage);
 const spring={x:0,z:0,vx:0,vz:0},stiffness=145+(index%5)*19,damping=16+(index%3)*1.5;
 let oldX=0,oldZ=0;
 function reset(){spring.x=spring.z=spring.vx=spring.vz=0;position.array.set(rest);position.needsUpdate=true;geometry.computeVertexNormals();oldX=oldZ=0;}
 function tick(dt,{flick=0,pressure=.6,speed=0,contact=false,loading=false,reduced=false}={}){
  dt=clamp(Number.isFinite(dt)?dt:1/60,.001,.08);
  const mid=Math.max(1,((mesh.userData.bundleCount??11)-1)/2),fan=(index-mid)/mid,phase=.79+.22*Math.cos(index*1.4);
  const targetX=(contact?.026*pressure*fan:0)+(loading?.009*fan:0)+(reduced?0:flick*.022*Math.sin(index*1.27));
  const targetZ=(contact?.035*pressure:0)+(loading?.030:0)+(reduced?0:.105*flick*phase+.024*speed*phase);
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
  for(let j=0;j<n;j++){spring.vx+=(stiffness*(targetX-spring.x)-damping*spring.vx)*h;spring.vz+=(stiffness*(targetZ-spring.z)-damping*spring.vz)*h;spring.x=clamp(spring.x+spring.vx*h,-.10,.10);spring.z=clamp(spring.z+spring.vz*h,-.16,.16);}
  if(Math.abs(spring.x-oldX)+Math.abs(spring.z-oldZ)<.00028)return false;
  for(let i=0;i<rest.length;i+=3){const u=clamp((len*.5-rest[i+1])/len),bend=u*u;position.array[i]=rest[i]+spring.x*bend;position.array[i+1]=rest[i+1];position.array[i+2]=rest[i+2]+spring.z*bend;}
  oldX=spring.x;oldZ=spring.z;position.needsUpdate=true;geometry.computeVertexNormals();return true;
 }
 return {tick,reset,tip(out=V()){return out.set(spring.x,-len*.5,spring.z);},get deflection(){return {x:spring.x,z:spring.z};}};
}

export const PARTICLE_LIMIT=28;
// A pooled visual-only droplet flight, in world coordinates. Real pigment
// deposition remains owned by the fluid engine. Optional impact targets
// permit the gameplay stamp to provide its actual paint drop positions.
export function createPaintParticles(scene,limit=PARTICLE_LIMIT){
 limit=Math.max(1,Math.min(PARTICLE_LIMIT,Math.floor(limit)));
 const root=new THREE.Group();root.name='paint-drop-effects';scene.add(root);
 const body=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,5),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.28,metalness:0}),limit);
 body.name='airborne-pigment';body.frustumCulled=false;body.count=0;root.add(body);
 const hit=new THREE.InstancedMesh(new THREE.RingGeometry(.54,1,14),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.46,depthWrite:false,side:THREE.DoubleSide}),limit);
 hit.name='pigment-impact';hit.frustumCulled=false;hit.count=0;hit.renderOrder=6;root.add(hit);
 const obj=new THREE.Object3D(),color=new THREE.Color(),particles=[];let seed=7,reduced=false;
 function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
 function spawn({source,sources,targets=[],center,surfaceY=.258,strength=1,pressure=.6,charge=1,dropCount=1,color:ink='#174f71',tool='spray'}={}){
  if(reduced||!source||!source.isVector3||!Number.isFinite(charge)||charge<=.012)return 0;
  const n=Math.min(limit,Math.max(1,Math.floor(Number.isFinite(dropCount)?dropCount:1)),tool==='drop'?1:limit);
  strength=clamp(strength);pressure=clamp(pressure);charge=clamp(charge);
  for(let i=0;i<n;i++){
   const start=(sources?.length?sources[i%sources.length]:source).clone();
   const actual=targets[i],cx=center?.x??start.x,cz=center?.z??start.z;
   const a=random()*Math.PI*2,r=tool==='drop'?0:(.035+random()*.31)*(.65+.5*strength);
   const x=Number.isFinite(actual?.x)?actual.x:cx+Math.cos(a)*r,z=Number.isFinite(actual?.z)?actual.z:cz+Math.sin(a)*r;
   const y=Number.isFinite(actual?.surfaceY)?actual.surfaceY:surfaceY,flight=Number.isFinite(actual?.flight)?clamp(actual.flight,.001,2):tool==='drop'?.15+.05*random():.12+.135*random();
   const size=(tool==='drop'?.025:.014+.009*random())*(.7+.45*charge)*(.83+.25*pressure);
   particles.push({start,x,z,y,ink,size,age:0,flight,simStart:Number.isFinite(actual?.simStart)?actual.simStart:null,apex:(tool==='drop'?.045:.06+.10*strength)*(.4+.6*random()),ringLife:.13+.05*random()});
   if(particles.length>limit)particles.shift();
  }return n;
 }
 function tick(dt,simTime=null){
  if(!particles.length){body.count=hit.count=0;return 0;}
  dt=clamp(Number.isFinite(dt)?dt:1/60,.001,.08);let nb=0,nh=0;
  for(let i=particles.length-1;i>=0;i--){
   const p=particles[i];p.age=p.simStart!==null&&Number.isFinite(simTime)?Math.max(0,simTime-p.simStart):p.age+dt;const t=(p.age+1e-9)/p.flight;color.set(p.ink);
   if(t<1){
    obj.position.set(p.start.x+(p.x-p.start.x)*t,p.y+(p.start.y-p.y)*(1-t*t)+Math.sin(Math.PI*t)*p.apex,p.start.z+(p.z-p.start.z)*t);
    const flatten=1+.40*t;obj.rotation.set(0,0,0);obj.scale.set(p.size/Math.sqrt(flatten),p.size*flatten,p.size/Math.sqrt(flatten));obj.updateMatrix();
    body.setMatrixAt(nb,obj.matrix);body.setColorAt(nb++,color);
   }else{
    const age=Math.max(0,p.age-p.flight);if(age>=p.ringLife){particles.splice(i,1);continue;}
    const u=age/p.ringLife,r=p.size*(1+3.6*u);
    obj.position.set(p.x,p.y+.005,p.z);obj.rotation.set(-Math.PI/2,0,0);obj.scale.set(r,r,1);obj.updateMatrix();
    hit.setMatrixAt(nh,obj.matrix);hit.setColorAt(nh++,color);
   }
  }
  body.count=nb;hit.count=nh;body.instanceMatrix.needsUpdate=hit.instanceMatrix.needsUpdate=true;
  if(body.instanceColor)body.instanceColor.needsUpdate=true;if(hit.instanceColor)hit.instanceColor.needsUpdate=true;
  return particles.length;
 }
 function clear(){particles.length=0;body.count=hit.count=0;}
 return {root,body,hit,spawn,tick,clear,setReduced(value){reduced=value===true;if(reduced)clear();},get count(){return particles.length;}};
}

// Low-cost, procedural contact shading. This is purely a visual shadow on the
// bath, never part of the pigment texture. The soft radial texture is made
// from a Gaussian alpha field, so there is no external photograph/asset.
export function createContactShadow(parent){
 const n=48,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,r2=((x+.5-n/2)/(n/2))**2+((y+.5-n/2)/(n/2))**2;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*Math.max(0,(Math.exp(-r2*4)-Math.exp(-4))/(1-Math.exp(-4))));}
 const texture=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
 const root=new THREE.Group();root.name='hand-contact-shading';root.visible=false;parent.add(root);
 function plane(name){const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:texture,color:'#423631',transparent:true,opacity:.20,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));mesh.name=name;mesh.rotation.x=-Math.PI/2;mesh.renderOrder=5;root.add(mesh);return mesh;}
 const tip=plane('tool-contact-shadow'),hand=plane('palm-contact-shadow');
 function place({tipPosition,palmPosition,surfaceY=.258,contact=false,loading=false,scale=1,bounds=null,handVisible=true}){
  root.visible=!loading&&!!tipPosition&&!!palmPosition;if(!root.visible)return;
  const width=(bounds?.width??9.03)*scale/2,depth=(bounds?.depth??6.06)*scale/2;
  const t=Math.max(0,tipPosition.y-surfaceY),h=Math.max(0,palmPosition.y-surfaceY);
  const p=(mesh,x,z,size,opacity)=>{const border=Math.min(width-Math.abs(x),depth-Math.abs(z)),fade=clamp(border/(size*.45));mesh.visible=border>0;mesh.position.set(x,surfaceY+.006,z);mesh.scale.set(size,size*.80,1);mesh.material.opacity=opacity*fade;};
  p(tip,tipPosition.x+.12*t,tipPosition.z-.08*t,.34+.24*t,contact?.30:.16/(1+t));
  if(handVisible)p(hand,palmPosition.x+.12*h,palmPosition.z-.075*h,.91+.22*h,.14/(1+.63*h));else hand.visible=false;
 }
 return {root,tip,hand,place,hide(){root.visible=false;}};
}

// Thin rectangular brush bundle with a buckling bow on wet contact.
// The top ring remains attached to the ferrule; the centre of the lower
// edge stays at the contact origin even when the bristle bundle bends.
export function createFlatBristleFlex(mesh){
 const g=mesh.geometry,p=g.attributes.position,len=g.parameters.height,rest=Float32Array.from(p.array);
 p.setUsage(THREE.DynamicDrawUsage);
 let bend=0,velocity=0,last=0;
 function tick(dt,{contact=false,loading=false,pressure=.6,speed=0,reduced=false}={}){
  dt=clamp(Number.isFinite(dt)?dt:1/60,.001,.08);
  const target=loading?.024:contact?.055*clamp(pressure)+.035*clamp(speed):0;
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
  for(let i=0;i<n;i++){velocity+=(175*(target-bend)-22*velocity)*h;bend=clamp(bend+velocity*h,-.02,.105);}
  if(reduced)bend=target;
  if(Math.abs(bend-last)<.00025)return false;
  for(let i=0;i<rest.length;i+=3){const u=clamp((rest[i+1]+len*.5)/len);p.array[i]=rest[i];p.array[i+1]=rest[i+1];p.array[i+2]=rest[i+2]+Math.sin(Math.PI*u)*bend;}
  last=bend;p.needsUpdate=true;g.computeVertexNormals();return true;
 }
 return {tick,get deflection(){return bend;},tip(out=V()){return out.set(0,-len*.5,0);}};
}
