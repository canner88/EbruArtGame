import * as THREE from 'three';
import {HAND_DATA as D} from './hand-human-data.js';
// Continuous licensed textured human hand; CPU skinning 515 vertices.
const vec=(a)=>new THREE.Vector3(...a),scale=4.65,center=new THREE.Vector3(.625,.035,.045);
const rest=D.bones.map(a=>vec(a).multiplyScalar(scale).add(center));
const basePos=[];for(let i=0;i<D.pos.length;i+=3)basePos.push(vec(D.pos.slice(i,i+3)).multiplyScalar(scale).add(center));
const baseNor=[];for(let i=0;i<D.nor.length;i+=3)baseNor.push(vec(D.nor.slice(i,i+3)).normalize());
const dir=(angle,side=0)=>new THREE.Vector3(Math.cos(angle),side,Math.sin(angle)).normalize();
const rad=d=>d*Math.PI/180;
export function createHumanHand(parent){
 const geom=new THREE.BufferGeometry(),pos=new Float32Array(D.pos.length),normal=new Float32Array(D.nor.length);
 geom.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
 geom.setAttribute('normal',new THREE.BufferAttribute(normal,3).setUsage(THREE.DynamicDrawUsage));
 geom.setAttribute('uv',new THREE.Float32BufferAttribute(D.tex,2));geom.setIndex(D.indices);
 const mat=new THREE.MeshStandardMaterial({color:'#be9785',roughness:.78,metalness:0});
 if(typeof document!=='undefined'){
  new THREE.TextureLoader().load((import.meta.env?.BASE_URL??'./')+'ebru-hand-albedo.webp',t=>{t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=4;mat.map=t;mat.color.set('#e5d6ce');mat.needsUpdate=true;});
 }
 const mesh=new THREE.Mesh(geom,mat);mesh.name='human-skin';mesh.frustumCulled=false;parent.add(mesh);
 const rotations=rest.map(()=>new THREE.Quaternion()),targets=rest.map(x=>x.clone()),r=new THREE.Vector3(),n=new THREE.Vector3(),v=new THREE.Vector3(),q=new THREE.Vector3();
 const sourceDirection=(i,next)=>rest[next].clone().sub(rest[i]).normalize();
 function pose({closure=.8,pinch=.2,pressure=.6,loading=0}={}){
  rotations[0].identity();targets[0].copy(rest[0]);
  const squeeze=Math.max(0,Math.min(1,closure+.04*pressure+.025*loading));
  for(let f=0;f<5;f++){
   const k=1+f*3,thumb=f===4;targets[k].copy(rest[k]);
   const bend=thumb?[218+16*pinch,178-12*pinch,112-12*pinch]:
      [121+10*squeeze-3*f,180+13*squeeze-5*f,245+10*squeeze-7*f];
   for(let j=0;j<3;j++){
    const i=k+j,old=sourceDirection(j===2?i-1:i,j===2?i:i+1);
    const direction=dir(rad(bend[j]),thumb?(-.06-.10*pinch):(f===0?.04:-(f-1)*.015));
    rotations[i].setFromUnitVectors(old,direction);
    if(j<2)targets[i+1].copy(targets[i]).addScaledVector(direction,rest[i].distanceTo(rest[i+1]));
   }
  }
  for(let i=0;i<basePos.length;i++){
   r.set(0,0,0);n.set(0,0,0);
   for(let j=0;j<4;j++){const b=D.ji[i*4+j],w=D.we[i*4+j];if(w<.000001)continue;
    v.copy(basePos[i]).sub(rest[b]).applyQuaternion(rotations[b]).add(targets[b]);r.addScaledVector(v,w);
    q.copy(baseNor[i]).applyQuaternion(rotations[b]);n.addScaledVector(q,w);
   }
   n.normalize();pos.set(r.toArray(),i*3);normal.set(n.toArray(),i*3);
  }
  geom.attributes.position.needsUpdate=true;geom.attributes.normal.needsUpdate=true;geom.computeBoundingSphere();
 }
 pose();return {mesh,pose};
}