import * as THREE from 'three';
export const TRAY_WIDTH=9.03,TRAY_DEPTH=6.06,WORKBENCH_WIDTH=16.2,WORKBENCH_DEPTH=7.05;
export const PRECISION_MIN_ZOOM=1,PRECISION_MAX_ZOOM=2.5;
export const DEFAULT_PRECISION=Object.freeze({zoom:1,panX:0,panZ:0});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=(n,fallback)=>typeof n==='number'&&Number.isFinite(n)?n:fallback;
export const precisionAvailable=mode=>mode==='top'||mode==='perspective';

// Pan is stored in tray fractions, not CSS pixels or pigment resolution. As
// zoom grows, a proportional bounded pan exposes tray edges, but prevents
// losing the work surface. A reset/1× restores the exact original framing.
export function precisionLimits(zoom=1){const z=clamp(finite(zoom,1),PRECISION_MIN_ZOOM,PRECISION_MAX_ZOOM);const limit=.52*(1-1/z);return {x:limit,z:limit};}
export function normalizePrecision(state=DEFAULT_PRECISION){
 const zoom=clamp(finite(state?.zoom,1),PRECISION_MIN_ZOOM,PRECISION_MAX_ZOOM),limits=precisionLimits(zoom);
 return {zoom,panX:clamp(finite(state?.panX,0),-limits.x,limits.x)||0,panZ:clamp(finite(state?.panZ,0),-limits.z,limits.z)||0};
}
export function worldPan(state,trayScale=1){
 const s=normalizePrecision(state),scale=clamp(finite(trayScale,1),.65,1.35);
 return {x:s.panX*TRAY_WIDTH*scale,z:s.panZ*TRAY_DEPTH*scale};
}
export function shiftPrecision(state,dx,dz,trayScale=1){
 const s=normalizePrecision(state),scale=clamp(finite(trayScale,1),.65,1.35);
 return normalizePrecision({...s,panX:s.panX+finite(dx,0)/(TRAY_WIDTH*scale),panZ:s.panZ+finite(dz,0)/(TRAY_DEPTH*scale)});
}
export function fitTopCamera(camera,aspect,{padding=.58,trayScale=1,room=false,precision=DEFAULT_PRECISION}={}){
 aspect=Math.max(.1,Number(aspect)||1);const extent=Math.max(.65,Math.min(1.35,trayScale));const wbWidth=Math.max(room?28:0,WORKBENCH_WIDTH+9.6*(extent-1)),wbDepth=Math.max(room?17:0,WORKBENCH_DEPTH,TRAY_DEPTH*extent+.66);const h=Math.max(wbDepth+padding,(wbWidth+padding)/aspect),w=h*aspect;
 const state=normalizePrecision(room?DEFAULT_PRECISION:precision),pan=worldPan(state,extent);
 camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.near=.05;camera.far=100;camera.zoom=state.zoom;
 camera.position.set(pan.x,room?22:15,pan.z);camera.up.set(0,0,-1);camera.lookAt(pan.x,0,pan.z);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return camera;
}
export function createTopCamera(aspect=1){return fitTopCamera(new THREE.OrthographicCamera(-5,5,4,-4,.05,100),aspect);}

// Same base perspective used by the game. Lens zoom changes only apparent
// scale, while camera and look target translate together in world XZ. No
// perspective distortion shift, roll, or stale projection matrix.
export function fitPerspectiveCamera(camera,aspect,{trayScale=1,mode='perspective',precision=DEFAULT_PRECISION}={}){
 aspect=Math.max(.1,Number(aspect)||1);const scale=clamp(finite(trayScale,1),.65,1.35),f=Math.max(1.045,1.42/aspect)*Math.max(.80,scale);
 const state=normalizePrecision(mode==='workshop'?DEFAULT_PRECISION:precision),pan=worldPan(state,scale);
 camera.aspect=aspect;camera.fov=mode==='workshop'?45:40;camera.zoom=state.zoom;camera.up.set(0,1,0);
 if(mode==='workshop'){camera.position.set(5.8*f,5.7*f,16.4*f);camera.lookAt(0,.30,-2.6);}else{camera.position.set(-.15+pan.x,8.65*f,6.25*f+pan.z);camera.lookAt(-.15+pan.x,0,-.08+pan.z);}
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return camera;
}

// Intersect the actual camera ray and the horizontal pigment surface. The
// CSS rect (not GPU framebuffer size/DPR) is what PointerEvent clientX/Y uses.
export function planePointFromPointer(camera,point,rect,surfaceY=.258){
 const x=point?.clientX??point?.x,y=point?.clientY??point?.y;
 if(!camera||![x,y,rect?.left,rect?.top,rect?.width,rect?.height,surfaceY].every(Number.isFinite)||rect.width<=0||rect.height<=0)return null;
 camera.updateMatrixWorld(true);
 const ndc=new THREE.Vector2((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);
 const raycaster=new THREE.Raycaster();raycaster.setFromCamera(ndc,camera);
 return raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-surfaceY),new THREE.Vector3());
}
export function panPrecisionFromScreen(state,from,to,{camera,rect,trayScale=1,surfaceY=.258}={}){
 const a=planePointFromPointer(camera,from,rect,surfaceY),b=planePointFromPointer(camera,to,rect,surfaceY);
 return a&&b?shiftPrecision(state,a.x-b.x,a.z-b.z,trayScale):normalizePrecision(state);
}
// Lens zoom around cursor, when possible. A temporary camera computes the
// new ray without mutating the actual render camera; world translation puts
// the old pigment point under that same screen coordinate, bounded at edges.
export function zoomPrecisionAtPointer(state,zoom,point,{camera,rect,trayScale=1,surfaceY=.258}={}){
 const current=normalizePrecision(state),next=normalizePrecision({...current,zoom});
 if(!camera||!point||!rect||next.zoom===current.zoom)return next;
 const old=planePointFromPointer(camera,point,rect,surfaceY);if(!old)return next;
 const probe=camera.clone();probe.zoom=next.zoom;probe.updateProjectionMatrix();probe.updateMatrixWorld(true);
 const changed=planePointFromPointer(probe,point,rect,surfaceY);if(!changed)return next;
 // Base shift on the OLD pan, because the probe uses the old eye position.
 const scale=clamp(finite(trayScale,1),.65,1.35);return normalizePrecision({zoom:next.zoom,panX:current.panX+(old.x-changed.x)/(TRAY_WIDTH*scale),panZ:current.panZ+(old.z-changed.z)/(TRAY_DEPTH*scale)});
}
