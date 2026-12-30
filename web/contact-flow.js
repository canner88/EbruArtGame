import {normalizePhysics} from './film-flow.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
/** A small overlapping footprint sampling step. The finite frame budget
 * prevents pointer teleports or tiny tips from monopolizing the GPU. */
export function contactSweepSamples(from,to,tipRadius,maxSamples=16){
 if(!from||!to||![from.x,from.y,to.x,to.y,tipRadius].every(Number.isFinite)||tipRadius<=0||!Number.isInteger(maxSamples)||maxSamples<1||maxSamples>32)throw RangeError('invalid contact path');
 const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);
 if(length<1e-8)return [];
 const spacing=Math.max(.6,tipRadius*.88),n=Math.min(maxSamples,Math.max(1,Math.ceil(length/spacing)));
 return Array.from({length:n},(_,i)=>({x:from.x+dx*(i+1)/n,y:from.y+dy*(i+1)/n}));
}
/** Additional horizontal velocity damping only after the last direct needle/
 * comb contact, not while the tip is pulling and not for drop impacts.
 * Qualitative low-Re engineering candidate, not a measured physical SI law.
 */
export function contactTailDecay(kitre,physics,age){
 if(!Number.isFinite(kitre)||!Number.isFinite(age)||age<0)return 0;
 const f=normalizePhysics(physics),u=clamp((age-.05)/.16,0,1),ramp=u*u*(3-2*u);
 return 7*clamp(kitre,0,1)*(1-f.fluidity)**2*ramp;
}
export function contactVorticityScale(kitre,physics,age){
 if(!Number.isFinite(kitre)||!Number.isFinite(age)||age<0)return 1;
 const f=normalizePhysics(physics);
 return Math.max(.35,1-1.10*clamp(kitre,0,1)*(1-f.fluidity));
}
// Enough time for the optical wave's damped envelope; cleanup is numerical,
// not a claim of measured physical settling. Independent of horizontal flow.
export function opticalWaveLifetime(kitre,traits){
 const damping=(1.15+2.35*clamp(kitre,0,1))*(traits?.waveDamping??1);
 return Math.max(2.5,Math.min(8,7/Math.max(.1,damping)));
}