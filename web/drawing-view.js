import * as THREE from 'three';
export const TRAY_WIDTH=9.03,TRAY_DEPTH=6.06,WORKBENCH_WIDTH=16.2,WORKBENCH_DEPTH=7.05;
export function fitTopCamera(camera,aspect,{padding=.58,trayScale=1,room=false}={}){
 aspect=Math.max(.1,Number(aspect)||1);const extent=Math.max(.65,Math.min(1.35,trayScale));const wbWidth=Math.max(room?28:0,WORKBENCH_WIDTH+9.6*(extent-1)),wbDepth=Math.max(room?17:0,WORKBENCH_DEPTH,TRAY_DEPTH*extent+.66);const h=Math.max(wbDepth+padding,(wbWidth+padding)/aspect),w=h*aspect;
 camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.near=.05;camera.far=100;
 camera.position.set(0,room?22:15,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return camera;
}
export function createTopCamera(aspect=1){return fitTopCamera(new THREE.OrthographicCamera(-5,5,4,-4,.05,100),aspect);}
