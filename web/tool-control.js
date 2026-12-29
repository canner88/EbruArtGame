// Logical tool controls are independent of rendering and resolution.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const valid=(n,fallback)=>typeof n==='number'&&Number.isFinite(n)?n:fallback;
export const wrapAngle=a=>((a%360)+360)%360;
export const DEFAULT_HAND_CONTROLS=Object.freeze({handedness:'right',speedGain:1,pressureGain:1,rotationGain:1,tiltGain:1,velocityPressure:.18,smoothing:52,reduceMotion:false});
export function normalizeHandControls(v={}){
 const d=DEFAULT_HAND_CONTROLS;
 return {handedness:v.handedness==='left'?'left':'right',
  speedGain:clamp(valid(v.speedGain,d.speedGain),.45,2.2),
  pressureGain:clamp(valid(v.pressureGain,d.pressureGain),.45,1.7),
  rotationGain:clamp(valid(v.rotationGain,d.rotationGain),.35,2),
  tiltGain:clamp(valid(v.tiltGain,d.tiltGain),.35,2),
  velocityPressure:clamp(valid(v.velocityPressure,d.velocityPressure),0,.5),
  smoothing:clamp(valid(v.smoothing,d.smoothing),0,150),
  reduceMotion:v.reduceMotion===true};
}
export class ToolControl{
 constructor(settings=DEFAULT_HAND_CONTROLS){this.angle=0;this.tilt=28;this.contact=false;this.rotating=false;this.settings=normalizeHandControls(settings);this.speed=0;this.motion=null;this.penPressure=null;}
 configure(settings={}){this.settings=normalizeHandControls({...this.settings,...settings});return {...this.settings};}
 rotate(delta){this.angle=wrapAngle(this.angle+valid(delta,0)*this.settings.rotationGain);return this.angle;}
 incline(delta){this.tilt=clamp(this.tilt+valid(delta,0)*this.settings.tiltGain,0,65);return this.tilt;}
 beginMotion(point,time=performance.now(),resolutionScale=1,nativePressure=null){this.motion=null;this.speed=0;this.penPressure=null;return this.sampleMotion(point,time,resolutionScale,nativePressure);}
 sampleMotion(point,time=performance.now(),resolutionScale=1,nativePressure=null){
  if(!point||![point.x,point.y,time].every(Number.isFinite))return {speed:this.speed,pressure:this.pressure};
  const scale=Math.max(.01,valid(resolutionScale,1));const p={x:point.x/scale,y:point.y/scale,time};
  if(Number.isFinite(nativePressure))this.penPressure=clamp(nativePressure,0,1);else this.penPressure=null;
  if(this.motion){
   const elapsed=p.time-this.motion.time,dt=clamp(elapsed,8,200);
   // Physical input is in original logical pigment pixels per second. This
   // does not change with 1440/1920/2880 render resolution or pointer rate.
   const raw=clamp(Math.hypot(p.x-this.motion.x,p.y-this.motion.y)*1000/dt/1350*this.settings.speedGain,0,1);
   const blend=this.settings.smoothing===0?1:1-Math.exp(-dt/this.settings.smoothing);
   this.speed=elapsed>220?raw:this.speed+(raw-this.speed)*blend;
  }else this.speed=0;
  this.motion=p;return {speed:this.speed,pressure:this.pressure};
 }
 endMotion(){this.motion=null;this.speed=0;this.penPressure=null;}
 get radians(){return this.angle*Math.PI/180;}
 get pressure(){
  const tiltPressure=1-.55*this.tilt/65;
  const pen=this.penPressure===null?1:.35+.65*this.penPressure;
  return clamp((tiltPressure+this.speed*this.settings.velocityPressure)*this.settings.pressureGain*pen,.13,1);
 }
 get pose(){return {angle:this.radians,tilt:this.tilt,pressure:this.pressure,speed:this.speed,handedness:this.settings.handedness};}
}
export function rotateOffset(x,y,angle){const c=Math.cos(angle),s=Math.sin(angle);return {x:x*c-y*s,y:x*s+y*c};}
export function combOffsets(profile,radius,angle){return Array.from({length:profile.teeth},(_,i)=>{const t=profile.teeth>1?i/(profile.teeth-1)*2-1:0;return rotateOffset((i-(profile.teeth-1)/2)*radius*profile.spacing,((i%2?1:-1)*(profile.stagger??0)+(profile.curve??0)*t*t+(profile.wave??0)*Math.sin(i*Math.PI/2))*radius,angle);});}
export function brushOffset(angle,distance,shape,heading){return rotateOffset(Math.cos(angle)*distance,Math.sin(angle)*distance*(shape==='fan'?.27:shape==='point'?.7:1),heading);}
export function strokeSamples(from,to,spacing,max=6){const d=Math.hypot(to.x-from.x,to.y-from.y);if(d<spacing)return [];const n=Math.min(max,Math.max(1,Math.ceil(d/spacing)));return Array.from({length:n},(_,i)=>({x:from.x+(to.x-from.x)*(i+1)/n,y:from.y+(to.y-from.y)*(i+1)/n}));}
