import {growthRadius,filmTraits,PHYSICS_PRESETS} from './film-flow.js';
export const CONTACT_TIMES=Object.freeze([0,.1,.25,.5,.75,1,1.5,2,2.5,3]);
export function dropGrowthDuration(kitre,density,physics){
 if(!Number.isFinite(kitre)||kitre<0||kitre>1||!Number.isFinite(density)||density<=0)throw RangeError('invalid bath/density');
 return (300+kitre*480)*density*filmTraits(physics).growthTime/1000;
}
/** Initial engineering candidate derived from one manually measured spray drop.
 * The clip has an oblique view and later overlapping drops; do not call
 * this chemical calibration or generalize to all paint/brush combinations.
 */
export const NORMAL_DROP_GROWTH=Object.freeze({initial:.18,exponent:1.25});
// A separate single-biz/drop curve motivated by two close-up recordings with
// visible growth over 1.25-2 seconds. This remains a provisional engineering
// fit, not a universally calibrated duration; kits and pigment density vary.
export function normalDropGrowthDuration(kitre,density,physics){
 return Math.max(.45,Math.min(5,3.2*dropGrowthDuration(kitre,density,physics)));
}
export function sprayGrowthDuration(kitre,density,physics){
 const baseline=dropGrowthDuration(.65,1,PHYSICS_PRESETS.traditional);
 return Math.max(.18,Math.min(1.3,.58*dropGrowthDuration(kitre,density,physics)/baseline));
}
export function growthTrace(duration,times=CONTACT_TIMES){
 if(!Number.isFinite(duration)||duration<=0)throw RangeError('invalid duration');
 return times.map(t=>({t,radiusRatio:growthRadius(1,t/duration)}));
}
export function captureMilestones(samples){
 if(!Array.isArray(samples)||samples.length<2||samples.some((s,i)=>!Number.isFinite(s.t)||s.t<0||!Number.isFinite(s.radiusRatio)||s.radiusRatio<0||(i>0&&s.t<=samples[i-1].t)))throw RangeError('invalid samples');
 const crossing=target=>{
  if(samples[0].radiusRatio>=target)return samples[0].t;
  for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i];if(a.radiusRatio<target&&b.radiusRatio>=target)return a.t+(target-a.radiusRatio)*(b.t-a.t)/(b.radiusRatio-a.radiusRatio);}
  return null;
 };
 return {t50:crossing(.5),t90:crossing(.9),finalRatio:samples.at(-1).radiusRatio};
}
/** Reference samples must be tray-rectified, time relative to pigment contact,
 * and normalized by independently measured stable final radius. No numeric
 * reference is generated from a video label or from a model trace.
 */
export function fitRecordedGrowth(reference,{baselineDuration}={}){
 if(reference?.kind!=='video-measured'||typeof reference.url!=='string'||!Number.isFinite(reference.contactSeconds)||typeof reference.method!=='string'||!reference.method.trim())throw Error('measured reference evidence required');
 const s=reference.samples;
 captureMilestones(s);
 if(s.length<6||s[0].t>.05||s.at(-1).radiusRatio<.95||s.at(-1).radiusRatio>1.05||s.at(-2).radiusRatio<.9||s.at(-2).radiusRatio>1.1)throw Error('needs contact, growth and stable endpoint measurements');
 if(!Number.isFinite(baselineDuration)||baselineDuration<0)throw RangeError('invalid baseline');
 const error=duration=>Math.sqrt(s.reduce((acc,x)=>acc+((duration===0?1:growthRadius(1,x.t/duration))-x.radiusRatio)**2,0)/s.length);
 let best={duration:baselineDuration,rmse:error(baselineDuration)};
 for(let i=1;i<=800;i++){const duration=i*.005,rmse=error(duration);if(rmse<best.rmse)best={duration,rmse};}
 const baseline={duration:baselineDuration,rmse:error(baselineDuration)};
 const expected=captureMilestones(s),modeled=captureMilestones(growthTrace(best.duration,s.map(x=>x.t)));
 return {baseline,candidate:best,reference:expected,candidateMilestones:modeled,pass:best.rmse<=.10&&expected.t90!==null&&modeled.t90!==null&&Math.abs(modeled.t90-expected.t90)<=.15*Math.max(expected.t90,.05)};
}