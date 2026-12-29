import * as THREE from 'three';
import {combOffsets} from './tool-control.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Non-destructive pointer overlay: tool-specific footprints, independent of pigment.
export function createToolCursor(){
 const root=new THREE.Group();root.name='precision-tool-cursor';root.visible=false;
 function mat(color,opacity=.75){return new THREE.MeshBasicMaterial({color,opacity,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide});}
 const ink=mat('#f4efe3',.77),shadow=mat('#172627',.83),accent=mat('#d3bd8c',.85);
 const plane=(geo,m,name)=>{const o=new THREE.Mesh(geo,m);o.name=name;o.rotation.x=-Math.PI/2;o.renderOrder=8;root.add(o);return o;};
 const ringShadow=plane(new THREE.RingGeometry(.963,1.012,96),shadow,'outline-shadow'),ring=plane(new THREE.RingGeometry(.981,1.002,96),ink,'outline-light');ring.position.y=.002;
 const centerShadow=plane(new THREE.CircleGeometry(1,24),shadow,'center-shadow'),center=plane(new THREE.CircleGeometry(.55,24),accent,'center-aim');center.position.y=.004;
 const dots=new THREE.InstancedMesh(new THREE.CircleGeometry(1,12),ink,24);dots.name='tool-footprint';dots.frustumCulled=false;dots.renderOrder=9;root.add(dots);dots.count=0;
 const q=new THREE.Object3D();const points=[];
 function setPose({tool='drop',position={x:0,y:.284,z:0},radius=.20,angle=0,contact=false,color='#ffffff',comb={},brush={}}={}){
  const r=clamp(Number.isFinite(radius)?radius:.20,.012,4);root.position.set(position.x,position.y,position.z);root.visible=true;
  const rr=tool==='needle'?Math.max(.027,r*.3):r;ringShadow.visible=ring.visible=!['comb','spray','air','broad'].includes(tool);ringShadow.scale.set(rr,rr,1);ring.scale.copy(ringShadow.scale);
  ink.color.set(contact?'#f4d79a':'#f5f1e6');accent.color.set(tool==='drop'?color:contact?'#f6d29a':'#f6f1e5');ink.opacity=contact?.86:.62;
  const aim=clamp(r*.065,.018,.038);centerShadow.scale.set(aim,aim,1);center.scale.copy(centerShadow.scale);
  points.length=0;
  if(tool==='comb'){const count=clamp(Math.round(comb.teeth??7),2,19);for(const o of combOffsets({...comb,teeth:count,spacing:comb.spacing??.39},r,angle))points.push({x:o.x,z:o.y,s:clamp(r*.045,.012,.028)});}
  if(tool==='spray'){const count=10,dist=r*Math.min(1.8,brush.scatter??1.25)*.68,w=brush.shape==='fan'?.32:brush.shape==='point'?.6:1;for(let i=0;i<count;i++){const a=i/count*Math.PI*2,x=Math.cos(a)*dist,z=Math.sin(a)*dist*w;points.push({x:x*Math.cos(angle)-z*Math.sin(angle),z:x*Math.sin(angle)+z*Math.cos(angle),s:clamp(r*.035,.011,.025)});}}
  if(tool==='broad'){for(let i=0;i<9;i++){const d=(i-4)*r/4;points.push({x:d*Math.cos(angle),z:d*Math.sin(angle),s:clamp(r*.075,.014,.035)});}}
  if(tool==='air'){for(let i=1;i<=4;i++){const d=r*i/4;points.push({x:Math.sin(angle)*d,z:-Math.cos(angle)*d,s:clamp(r*(.020+.012*i),.013,.035)});}}
  let count=0;for(const o of points){q.position.set(o.x,.004,o.z);q.rotation.x=-Math.PI/2;q.scale.set(o.s,o.s,1);q.updateMatrix();dots.setMatrixAt(count++,q.matrix);}dots.count=count;dots.instanceMatrix.needsUpdate=true;root.userData.tool=tool;root.userData.footprintCount=count;root.userData.center={...position};
 }
 root.setPose=setPose;return root;
}
