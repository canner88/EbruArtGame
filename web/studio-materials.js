import * as THREE from 'three';
// Original procedural PBR detail, referencing actual studio photos, without copying photographs.
const rand=seed=>{let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;}};
export function surfaceScalar(kind,x,y,seed=1){
 const n=Math.sin((x*12.9898+y*78.233+seed*17.17))*43758.5453,f=n-Math.floor(n)-.5;
 if(kind==='linen')return 128+13*Math.sin(x*Math.PI*.5)*Math.cos(y*Math.PI*.5)+10*Math.cos(y*Math.PI*.67)+7*f;
 if(kind==='paper')return 128+5*Math.sin(x*.93+y*.13)+5*Math.cos(y*.74-x*.07)+12*f;
 if(kind==='steel')return 163+8*Math.sin(y*.52)+5*Math.sin(y*2.21+x*.008)+5*Math.sin(x*.022+y*.035)+14*f;
 return 128+7*Math.sin(x*.38+y*.12)+5*Math.cos(x*.06-y*.13)+8*f;
}
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function tex(canvas,srgb=false,repeat=[1,1]){const t=new THREE.CanvasTexture(canvas);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);t.anisotropy=8;return t;}
export function detailTexture(kind,size=512,repeat=[1,1],seed=1){
 const c=makeCanvas(size,size),g=c.getContext('2d'),im=g.createImageData(size,size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,v=surfaceScalar(kind,x,y,seed);im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}g.putImageData(im,0,0);
 if(kind==='steel'){const r=rand(seed);for(let k=0;k<220;k++){const x=r()*size,y=r()*size;g.strokeStyle=k%3?'rgba(35,38,39,.085)':'rgba(255,255,255,.12)';g.lineWidth=.4+r()*.75;g.beginPath();g.moveTo(x,y);g.lineTo(x+8+r()*110,y+(r()-.5)*2);g.stroke();}}
 return tex(c,false,repeat);
}
export function ceramicTexture(hex,seed=1){
 const c=makeCanvas(256,256),g=c.getContext('2d'),r=rand(seed);g.fillStyle='#dedbd0';g.fillRect(0,0,256,256);
 for(let i=0;i<2100;i++){g.fillStyle=r()<.6?'rgba(75,66,54,.035)':'rgba(255,255,255,.15)';g.fillRect(r()*256,r()*256,1+r()*2,1+r()*3);}
 // Pigment splash marks along the pot body and neck, not a repeating decoration.
 g.globalAlpha=.35;g.fillStyle=hex;for(let j=0;j<18;j++){let x=r()*256,y=35+r()*140;g.beginPath();g.ellipse(x,y,1+r()*4,2+r()*12,(r()-.5)*.3,0,Math.PI*2);g.fill();}g.globalAlpha=1;return tex(c,true);
}
export function contactShadowTexture(){const c=makeCanvas(128,128),g=c.getContext('2d'),rad=g.createRadialGradient(64,64,4,64,64,64);rad.addColorStop(0,'rgba(9,12,10,.54)');rad.addColorStop(.48,'rgba(9,12,10,.36)');rad.addColorStop(.85,'rgba(9,12,10,.06)');rad.addColorStop(1,'rgba(9,12,10,0)');g.fillStyle=rad;g.fillRect(0,0,128,128);return tex(c,true);}
export function pigmentSpillTexture(palette){
 const c=makeCanvas(160,640),g=c.getContext('2d'),r=rand(183);for(let i=0;i<7;i++){const hex=palette[i%palette.length][1],cy=40+i*93;g.fillStyle=hex;g.globalAlpha=.16;g.beginPath();g.ellipse(76,cy,26+r()*9,27+r()*7,r()*Math.PI,0,Math.PI*2);g.fill();for(let k=0;k<9;k++){g.globalAlpha=.11+r()*.15;g.beginPath();g.ellipse(28+r()*99,cy+(r()-.5)*80,1+r()*4,1+r()*3,r()*Math.PI,0,Math.PI*2);g.fill();}}g.globalAlpha=1;return tex(c,true);
}
