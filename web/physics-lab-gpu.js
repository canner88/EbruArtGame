import * as THREE from 'three';
import {FluidSurface,bathProperties} from './fluid.js';
import {filmTraits,growthRadius,normalizePhysics} from './film-flow.js';
import {tigerProfile} from './tiger-eye.js';
const clamp=(v,a,b,d)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
const BASE=[236,229,211],BATH='#ece5d3';
export const LAB_SCENARIOS=['soap-dispersion','tiger-eye','radial-growth','pressure-flow','film-retention'];
export const normalizeLabRequest=(r={})=>{const p=r.params??{},size=r.resolution==='ultra'?[1440,960]:r.resolution==='hd'?[960,640]:[480,320];return {scenarioId:LAB_SCENARIOS.includes(r.scenarioId)?r.scenarioId:'radial-growth',seed:(Number(r.seed)||1)>>>0,params:{...normalizePhysics(p),kitre:clamp(p.kitre,0,1,.65),od:clamp(p.od,0,1,.5),mix:clamp(p.mix,0,1,.12),soap:clamp(p.soap,0,1,.55),dropRadius:clamp(p.dropRadius,10,180,78),steps:Math.round(clamp(p.steps,1,300,30)),force:clamp(p.force,0,120,32)},width:size[0],height:size[1]};};
function blank(w,h){const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<data.length;i+=4){data[i]=BASE[0];data[i+1]=BASE[1];data[i+2]=BASE[2];data[i+3]=255;}return data;}
function occupied(pixels,base){let n=0;for(let i=0;i<pixels.length;i+=4)if(Math.abs(pixels[i]-base[i])+Math.abs(pixels[i+1]-base[i+1])+Math.abs(pixels[i+2]-base[i+2])>28)n++;return n;}
function mass(surface){const r=new Float32Array(surface.gw*surface.gh*4);surface.renderer.readRenderTargetPixels(surface.materialFilm.read,0,0,surface.gw,surface.gh,r);let s=0;for(let i=3;i<r.length;i+=4)s+=r[i];return s/(surface.gw*surface.gh);}
function read(surface){const result=new Uint8ClampedArray(surface.w*surface.h*4);surface.dirty=true;surface.read(result);return result;}
const frameURL=(pixels,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(pixels,w,h),0,0);return c.toDataURL('image/png');};
export async function runPhysicsLabGPU(request={}){
 const r=normalizeLabRequest(request),{width:w,height:h,params:p}=r;const start=performance.now(),canvas=document.createElement('canvas');
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});renderer.setSize(w,h,false);let lab;
 try{
  lab=new FluidSurface(renderer,w,h);lab.setBath(p.kitre,p.od);lab.setMix(p.mix);lab.setPhysics(p);lab.setFlowMode('detail');const base=blank(w,h);lab.upload(base,true);
  const x=w*.50+(((r.seed%17)-8)*.4),y=h*.50,rad=clamp(p.dropRadius*h/640*bathProperties(p.kitre,p.od).spread*filmTraits(p).spread,5,h*.28,h*.1),metrics={};let notes=[];
  if(r.scenarioId==='soap-dispersion'){
   lab.setMix(0);lab.deposit(x,y,rad,'#b6313f');lab.deposit(x-rad*1.45,y+rad*.38,rad*.63,'#254e88');const before=mass(lab),beforeImage=read(lab),soapRad=rad*(.65+1.55*p.soap);
   lab.disperse(x,y,soapRad*.45,BATH,0);lab.disperse(x,y,soapRad,BATH,soapRad*.45);
   const after=mass(lab);Object.assign(metrics,{soapMassBefore:before,soapMassAfter:after,soapMassDriftPercent:before?100*Math.abs(after-before)/before:0,clearAreaGainPx:occupied(beforeImage,base)-occupied(read(lab),base),soapRadiusPx:soapRad});notes.push('Deneysel yüzey gerilimi; gerçek kimyasal doz ölçümü değil.');
  }else if(r.scenarioId==='tiger-eye'){
   lab.deposit(x,y,rad,'#202527',false,tigerProfile({opacity:1},true));const core=lab.samplePigment(x,y);let halo=0;for(let i=1;i<=17;i++){const c=lab.samplePigment(x+rad*i/20,y);if(/^#[0-9a-f]{6}$/i.test(c??'')){const [a,b,d]=[1,3,5].map(k=>parseInt(c.slice(k,k+2),16));halo=Math.max(halo,(a+b+d)/3);}}metrics.eyeHaloPeak=halo;notes.push('Koyu merkez '+core+'; özel damlanın görsel yaklaşımı.');
  }else if(r.scenarioId==='pressure-flow'){
   lab.deposit(x,y,rad,'#316885');lab.splat(x,y,p.force,.4*p.force,rad,0,0);const before=lab.rms();lab.project();const after=lab.rms();Object.assign(metrics,{pressureBefore:before,pressureAfter:after,pressureReductionPercent:before?100*(1-after/before):0});
   for(let i=0;i<p.steps;i++)lab.step(1/60,1/60);
  }else if(r.scenarioId==='film-retention'){
   lab.deposit(x-rad*.4,y,rad,'#b6313f');lab.deposit(x+rad*.4,y,rad*.75,'#254e88');const before=mass(lab),image=read(lab);lab.splat(x,y,p.force,.45*p.force,rad,0,8);for(let i=0;i<p.steps;i++)lab.step(1/60,1/60);const after=mass(lab);Object.assign(metrics,{filmMassBefore:before,filmMassAfter:after,filmMassDriftPercent:before?100*Math.abs(after-before)/before:0,changedPixels:occupied(read(lab),image)});
  }else{
   let last=0;const segments=Math.max(4,Math.min(24,Math.round(p.steps/6)));for(let i=0;i<=segments;i++){const current=growthRadius(rad,i/segments);if(current>last)lab.deposit(x,y,current,'#b6313f',false,{filmMassRadius:rad},last);last=current;if(i===0){const area0=occupied(read(lab),base);metrics.initialAreaPx=area0;metrics.initialRadiusPx=Math.sqrt(area0/Math.PI);}}metrics.requestedDropRadiusPx=rad;metrics.paintMass=mass(lab);
  }
  const image=read(lab),area=occupied(image,base),motion=lab.motionStats();Object.assign(metrics,{totalPixels:w*h,dropAreaPx:area,dropRadiusPx:Math.sqrt(area/Math.PI),flowRms:motion.rms,elapsedMs:performance.now()-start});
  return {source:'Ayrı WebGL2 GPU deneyi',metrics,notes,resolution:[w,h],previewUrl:frameURL(image,w,h)};
 }finally{try{lab?.dispose();}finally{renderer.dispose();renderer.forceContextLoss();}}
}
