import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTopCamera,fitTopCamera,fitPerspectiveCamera,TRAY_WIDTH,TRAY_DEPTH,normalizePrecision,precisionLimits,worldPan,planePointFromPointer,panPrecisionFromScreen,zoomPrecisionAtPointer} from './drawing-view.js';
import {createPrecisionView} from './precision-view.js';
const close=(a,b,e=1e-5)=>assert(Math.abs(a-b)<e,`${a} != ${b}`);
const rect={left:47,top:83,width:1200,height:720},aspect=rect.width/rect.height,surfaceY=.258;
const pointerFor=(camera,point)=>{const s=point.clone().project(camera);return {clientX:rect.left+(s.x+1)*rect.width/2,clientY:rect.top+(1-s.y)*rect.height/2};};
function setup(mode,state={},scale=1,ar=aspect){
 if(mode==='top'||mode==='roomTop')return fitTopCamera(createTopCamera(ar),ar,{trayScale:scale,room:mode==='roomTop',precision:state});
 return fitPerspectiveCamera(new THREE.PerspectiveCamera(40,ar,.05,100),ar,{trayScale:scale,mode,precision:state});
}
test('old 1× 90 degree top and wide modes are preserved; zoom and pan are bounded',()=>{
 const state=normalizePrecision({zoom:100,panX:999,panZ:-999}),lim=precisionLimits(2.5);assert.equal(state.zoom,2.5);close(state.panX,lim.x);close(state.panZ,-lim.z);
 assert.deepEqual(normalizePrecision({zoom:1,panX:.2,panZ:.3}),{zoom:1,panX:0,panZ:0});
 const c=setup('top',{zoom:2.1,panX:.15,panZ:-.13});const dir=c.getWorldDirection(new THREE.Vector3());close(dir.x,0);close(dir.y,-1);close(dir.z,0);
 const p=worldPan({zoom:2.1,panX:.15,panZ:-.13});close(c.position.x,p.x);close(c.position.z,p.z);
 for(const mode of ['workshop','roomTop']){const base=setup(mode),other=setup(mode,state);close(base.position.distanceTo(other.position),0);close(other.zoom,1);close(base.quaternion.angleTo(other.quaternion),0);}
 for(const ar of [16/9,1,9/16]){const old=createTopCamera(ar);for(const x of [-TRAY_WIDTH/2,TRAY_WIDTH/2])for(const z of [-TRAY_DEPTH/2,TRAY_DEPTH/2]){const q=new THREE.Vector3(x,surfaceY,z).project(old);assert(Math.abs(q.x)<1&&Math.abs(q.y)<1);}}
});
test('top and drawing perspective camera ray points remain correct at zoom/pan and resized aspect',()=>{
 for(const mode of ['top','perspective'])for(const scale of [.667,1,1.333]){
  const c=setup(mode,{zoom:2.2,panX:.13,panZ:-.08},scale),p=new THREE.Vector3(.8*scale,surfaceY,-.5*scale),e=pointerFor(c,p),hit=planePointFromPointer(c,e,rect,surfaceY);
  assert(hit);close(hit.distanceTo(p),0);
  // A high-DPI display uses the same CSS pointer position, not render pixels.
  const double={left:rect.left,top:rect.top,width:rect.width*2,height:rect.height*2};
  const e2={clientX:rect.left+2*(e.clientX-rect.left),clientY:rect.top+2*(e.clientY-rect.top)};
  close(planePointFromPointer(c,e2,double,surfaceY).distanceTo(p),0);
  const a=setup(mode,{zoom:1},scale),b=setup(mode,{zoom:2},scale);const pa=p.clone().project(a),pb=p.clone().project(b);
  close(pb.x,pa.x*2,.00002);close(pb.y,pa.y*2,.00002);
 }
});
test('cursor anchored zoom and ray-based Alt drag keep selected pigment exactly under cursor',()=>{
 for(const mode of ['top','perspective']){
  const st={zoom:1.4,panX:.025,panZ:-.035},c=setup(mode,st),e={clientX:rect.left+rect.width*.57,clientY:rect.top+rect.height*.44};
  const old=planePointFromPointer(c,e,rect,surfaceY);
  const zoomed=zoomPrecisionAtPointer(st,2.0,e,{camera:c,rect,trayScale:1,surfaceY}),zcam=setup(mode,zoomed);
  const newer=planePointFromPointer(zcam,e,rect,surfaceY);close(old.distanceTo(newer),0,.00005);
  const end={clientX:e.clientX+35,clientY:e.clientY-28};
  const panned=panPrecisionFromScreen(zoomed,e,end,{camera:zcam,rect,trayScale:1,surfaceY}),pcam=setup(mode,panned);
  close(planePointFromPointer(pcam,end,rect,surfaceY).distanceTo(old),0,.00005);
  const extreme=panPrecisionFromScreen(panned,e,{clientX:200000,clientY:-200000},{camera:pcam,rect,trayScale:1,surfaceY});const lim=precisionLimits(panned.zoom);assert(Math.abs(extreme.panX)<=lim.x&&Math.abs(extreme.panZ)<=lim.z);
 }
});
test('zooming out from a shifted drawing retains anchor if within new clamp, 1× always centers',()=>{
 const mode='top',st={zoom:2.1,panX:.10,panZ:.08},c=setup(mode,st),e={clientX:rect.left+rect.width*.57,clientY:rect.top+rect.height*.48};
 const original=planePointFromPointer(c,e,rect,surfaceY),out=zoomPrecisionAtPointer(st,1.8,e,{camera:c,rect,trayScale:1,surfaceY}),other=setup(mode,out);
 close(planePointFromPointer(other,e,rect,surfaceY).distanceTo(original),0,.00005);
 assert.deepEqual(zoomPrecisionAtPointer(st,1,e,{camera:c,rect,trayScale:1,surfaceY}),{zoom:1,panX:0,panZ:0});
});
test('precision gesture controller consumes only Alt+wheel and captured Alt+left drag, preserving drawing contacts',()=>{
 let mode='top',cam=setup(mode),changes=0;const v=createPrecisionView({getMode:()=>mode,onChange:s=>{cam=setup(mode,s);changes++;}});
 const ctx=()=>({camera:cam,rect,trayScale:1,surfaceY});
 let prevented=0;const e=(props={})=>({clientX:rect.left+rect.width*.56,clientY:rect.top+rect.height*.5,pointerId:5,button:0,preventDefault(){prevented++;},...props});
 assert.equal(v.wheel(e({deltaY:-100}),ctx()),false);assert.equal(v.beginPan(e(),ctx()),false);assert.equal(v.beginPan(e({altKey:true,button:2}),ctx()),false);assert.equal(prevented,0);
 assert(v.wheel(e({altKey:true,deltaY:-100}),ctx()));assert(v.getState().zoom>1);assert(changes>0);
 v.setZoom(2);assert(v.beginPan(e({altKey:true}),ctx()));assert(v.dragging);
 assert.equal(v.movePan(e({pointerId:8,clientX:500}),ctx()),false);
 const before=v.getState();assert(v.movePan(e({clientX:600,clientY:350}),ctx()));assert.notDeepEqual(v.getState(),before);assert(v.endPan(e()));assert(!v.dragging);
 assert(v.key(e({altKey:true,key:'ArrowUp'})));assert(v.key(e({altKey:true,key:'0'})));assert.deepEqual(v.getState(),{zoom:1,panX:0,panZ:0});
 mode='roomTop';v.syncMode();assert(!v.active);assert.equal(v.wheel(e({altKey:true,deltaY:-100}),ctx()),false);assert.equal(v.beginPan(e({altKey:true}),ctx()),false);
});

test('close framing fits 90 percent of limiting screen dimension, preserves rotation and zoom-out',()=>{
 for(const ar of [16/9,1,9/16])for(const quarter of [0,1])for(const mode of ['top','perspective']){
  const opts={quarter,closeTray:true,precision:{zoom:1}};
  const c=mode==='top'?fitTopCamera(createTopCamera(ar),ar,opts):fitPerspectiveCamera(new THREE.PerspectiveCamera(),ar,opts);
  const w=quarter?TRAY_DEPTH:TRAY_WIDTH,d=quarter?TRAY_WIDTH:TRAY_DEPTH;
  const corners=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([x,z])=>new THREE.Vector3(x*w/2,surfaceY,z*d/2).project(c));
  close(Math.max(...corners.flatMap(q=>[Math.abs(q.x),Math.abs(q.y)])),.9,.0001);
 }
 assert.deepEqual(normalizePrecision({zoom:.1,panX:3,panZ:-3}),{zoom:.65,panX:0,panZ:0});
 const v=createPrecisionView();assert(v.wheel({deltaY:-100,preventDefault(){}},{plainWheel:true}));assert(v.getState().zoom>1);
});
