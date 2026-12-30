import * as THREE from 'three';
import {FluidSurface,bathProperties} from './fluid.js';
import {filmTraits,flowEnergy,normalizePhysics,PHYSICS_PRESETS} from './film-flow.js';
import {contactSweepSamples} from './contact-flow.js';
import {ImpactTimeline} from './impact-timeline.js';
import {CONTACT_TIMES,normalDropGrowthDuration,NORMAL_DROP_GROWTH,sprayGrowthDuration,captureMilestones} from './video-flow-calibration.js';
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
   const changed=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>20)n++;return n;};
   for(const [label,tail] of [['contactOld',false],['contactNew',true]]){
    lab.upload(base,true);lab.setBath(.65,.5);lab.setPhysics(PHYSICS_PRESETS.traditional);lab.setMix(0);
    lab.deposit(x,y,rad*1.25,'#c42d49');lab.deposit(x+rad*.55,y-rad*.22,rad*.57,'#19499c');
    const tip=Math.max(3,h/100),start={x:x-rad*1.35,y:y-rad*.3},end={x:x+rad*1.35,y:y-rad*.3};let prev=start;
    for(const q of contactSweepSamples(start,end,tip)){const dx=q.x-prev.x,dy=q.y-prev.y;lab.splatMany(Array.from({length:7},(_,i)=>({px:q.x,py:q.y+(i-3)*tip*2.8,dx:dx*.9,dy:dy*.9,radius:tip})),tail);if(tail)lab.noteToolContact();lab.step(1/60,1/60);prev=q;}
    const atRelease=read(lab),massBefore=mass(lab);metrics[label+'RmsAtRelease']=lab.motionStats().rms;
    for(let i=1;i<=60;i++){lab.step(1/60,1/60);if([15,30,60].includes(i)){metrics[label+'Rms'+Math.round(i/60*1000)+'ms']=lab.motionStats().rms;metrics[label+'DriftPixels'+Math.round(i/60*1000)+'ms']=changed(atRelease,read(lab));}}
    metrics[label+'MassDriftPercent']=100*Math.abs(mass(lab)-massBefore)/Math.max(1e-9,massBefore);let ticks=0,waveOnly=0;while(lab.active&&ticks++<720){
      if(lab.seconds>0&&lab.seconds<=1/60+1e-9)metrics[label+'PreVelocityCleanupRms']=lab.motionStats().rms;
      if(lab.seconds<=0&&lab.waveSeconds>0)waveOnly++;
      if(lab.waveSeconds>0&&lab.waveSeconds<=1/60+1e-9)metrics[label+'PreWaveCleanupPeak']=lab.waveFieldStats().peak;
      lab.step(1/60,1/60);
    }if(lab.active)throw new Error('Contact flow failed to settle');metrics[label+'FinalRms']=lab.motionStats().rms;metrics[label+'SettledSteps']=60+ticks;metrics[label+'WaveOnlySteps']=waveOnly;
   }
   lab.upload(base,true);lab.setBath(p.kitre,p.od);lab.setPhysics(p);lab.setMix(p.mix);
   lab.deposit(x,y,rad,'#316885');lab.splat(x,y,p.force,.4*p.force,rad,0,0);const before=lab.rms();lab.project();const after=lab.rms();Object.assign(metrics,{pressureBefore:before,pressureAfter:after,pressureReductionPercent:before?100*(1-after/before):0});
   for(let i=0;i<p.steps;i++)lab.step(1/60,1/60);
  }else if(r.scenarioId==='film-retention'){
   const pure=[182,49,63],refDist=Math.hypot(...pure.map((v,i)=>v-BASE[i]));
   const edgeMeasure=img=>{let fringe=0,strong=0;for(let i=0;i<img.length;i+=4){const dist=Math.hypot(img[i]-BASE[0],img[i+1]-BASE[1],img[i+2]-BASE[2])/refDist;if(dist>.06&&dist<.75)fringe++;else if(dist>=.75)strong++;}return {fringe,strong,ratio:fringe/Math.max(1,fringe+strong)};};
   for(const [label,guard] of [['edgeOld',false],['edgeNew',true]]){
    lab.upload(base,true);lab.setEdgeProtection(guard);lab.setMix(.3);lab.deposit(x,y,rad,'#b6313f',false,{opacity:1,density:1,grain:0,softness:.06});
    const first=edgeMeasure(read(lab)),center=lab.samplePigment(x,y);metrics[label+'InitialFringeRatio']=first.ratio;metrics[label+'InitialStrongPixels']=first.strong;metrics[label+'CenterRed']=parseInt(center.slice(1,3),16);metrics[label+'CenterGreen']=parseInt(center.slice(3,5),16);
    lab.splat(x,y,p.force,.45*p.force,rad*.8,0,0);lab.noteToolContact();for(let i=0;i<60;i++)lab.step(1/60,1/60);
    const end=edgeMeasure(read(lab));metrics[label+'FringeRatioAt1s']=end.ratio;metrics[label+'StrongPixelsAt1s']=end.strong;
   }
   lab.upload(base,true);lab.setEdgeProtection(true);lab.setMix(p.mix);
   lab.deposit(x-rad*.4,y,rad,'#b6313f');lab.deposit(x+rad*.4,y,rad*.75,'#254e88');const before=mass(lab),image=read(lab);lab.splat(x,y,p.force,.45*p.force,rad,0,8);for(let i=0;i<p.steps;i++)lab.step(1/60,1/60);const after=mass(lab);Object.assign(metrics,{filmMassBefore:before,filmMassAfter:after,filmMassDriftPercent:before?100*Math.abs(after-before)/before:0,changedPixels:occupied(read(lab),image)});
  }else{
   const sprayRadius=Math.max(12,rad*.65),sprayReference=[4,7,9,11,12,13,13].map(v=>v/13);
   // Reproduce instantaneous historical spray and the proposed animated spray on identical GPU fields.
   // Approximate projected video widths, not rectified absolute radii; no mixing/force in this isolated comparison.
   for(const [name,period] of [['sprayInstant',0],['sprayCandidate',sprayGrowthDuration(.65,1,{fluidity:.23,eddy:.23,tension:.75,wave:.30})]]){
    lab.upload(base,true);const track=new ImpactTimeline();track.enqueue([{x,y,radius:sprayRadius,color:'#b6313f',flight:0,duration:period,profile:{density:1},motion:null}]);
    const emit=events=>{if(events.length)lab.depositMany(events.map(e=>({px:e.x,py:e.y,r:e.radius,color:e.color,profile:{...e.profile,filmMassRadius:e.finalRadius},previousRadius:e.previousRadius})));};
    const rs=[];emit(track.advance(0));rs.push(Math.sqrt(occupied(read(lab),base)/Math.PI));
    for(let f=1;f<=36;f++){emit(track.advance(1/60));if(f%6===0)rs.push(Math.sqrt(occupied(read(lab),base)/Math.PI));}
    const final=rs.at(-1);if(final>0){rs.forEach((r,i)=>metrics[name+'Radius'+i*100+'msRatio']=r/final);metrics[name+'ReferenceRmse']=Math.sqrt(rs.reduce((sum,r,i)=>sum+(r/final-sprayReference[i])**2,0)/rs.length);}
   }
   lab.upload(base,true);
   const duration=normalDropGrowthDuration(p.kitre,1,p),timeline=new ImpactTimeline();
   timeline.enqueue([{x,y,radius:rad,color:'#b6313f',flight:0,duration,growth:NORMAL_DROP_GROWTH,profile:{density:1},motion:{px:x,py:y,dx:0,dy:0,radius:rad*.82,radial:8+p.od*10+flowEnergy(p)*13,swirl:0}}]);
   const apply=events=>{for(const e of events){lab.deposit(e.x,e.y,e.radius,e.color,false,{...e.profile,filmMassRadius:e.finalRadius},e.previousRadius);if(e.motion){const m=e.motion;lab.splat(m.px,m.py,m.dx,m.dy,m.radius,m.radial,m.swirl);}}};
   const frames=new Set(CONTACT_TIMES.map(t=>Math.round(t*60))),samples=[];
   const capture=t=>{const area=occupied(read(lab),base),radius=Math.sqrt(area/Math.PI),motion=lab.motionStats();samples.push({t,radiusRatio:radius/rad});metrics['radiusAt'+Math.round(t*1000)+'msPx']=radius;metrics['flowAt'+Math.round(t*1000)+'ms']=motion.rms;if(t===0){metrics.initialAreaPx=area;metrics.initialRadiusPx=radius;}};
   apply(timeline.advance(0));capture(0);
   for(let frame=1;frame<=Math.round(CONTACT_TIMES.at(-1)*60);frame++){apply(timeline.advance(1/60));lab.step(1/60,1/60);if(frames.has(frame))capture(frame/60);if(frame%30===0)await new Promise(resolve=>setTimeout(resolve,0));}
   const milestones=captureMilestones(samples);if(milestones.t50!==null)metrics.radiusT50Seconds=milestones.t50;if(milestones.t90!==null)metrics.radiusT90Seconds=milestones.t90;
   metrics.requestedDropRadiusPx=rad;metrics.configuredGrowthSeconds=duration;metrics.paintMass=mass(lab);
   notes.push('Actual GPU radius and RMS at fixed seconds after contact. Reference is the requested final radius, not a measured real video yet.');
  }
  const image=read(lab),area=occupied(image,base),motion=lab.motionStats();Object.assign(metrics,{totalPixels:w*h,dropAreaPx:area,dropRadiusPx:Math.sqrt(area/Math.PI),flowRms:motion.rms,elapsedMs:performance.now()-start});
  return {source:'Ayrı WebGL2 GPU deneyi',metrics,notes,resolution:[w,h],previewUrl:frameURL(image,w,h)};
 }finally{try{lab?.dispose();}finally{renderer.dispose();renderer.forceContextLoss();}}
}
