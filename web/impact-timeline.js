import {growthRadius} from './film-flow.js';
// Fixed simulation timeline; independent air flight, pigment contact and
// growth. The renderer consumes events on its own fixed physics clock.
export class ImpactTimeline {
 constructor({maxPending=256}={}){if(!Number.isInteger(maxPending)||maxPending<1||maxPending>1024)throw RangeError('impact limit');this.maxPending=maxPending;this.time=0;this.pending=[];this.sequence=0}
 get size(){return this.pending.length}
 hasCapacity(n=1){return Number.isInteger(n)&&n>=0&&this.size+n<=this.maxPending}
 enqueue(records){
  if(!Array.isArray(records)||!this.hasCapacity(records.length))throw RangeError('impact capacity');
  const ok=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
  const normalized=records.map(d=>{
   if(!d||!ok(d.x,0,1e5)||!ok(d.y,0,1e5)||!ok(d.radius,.01,1e5)||!ok(d.flight,0,2)||!ok(d.duration,0,60)||!/^#[0-9a-f]{6}$/i.test(d.color))throw Error('invalid impact');
   if(d.motion&&![d.motion.px,d.motion.py,d.motion.dx,d.motion.dy,d.motion.radius,d.motion.radial,d.motion.swirl].every(Number.isFinite))throw Error('invalid impact motion');
   if(d.growth&&(!ok(d.growth.initial,0,.5)||!ok(d.growth.exponent,.5,4)))throw Error('invalid growth profile');
   return {x:d.x,y:d.y,radius:d.radius,color:d.color,flight:d.flight,duration:d.duration,profile:{...(d.profile??{})},growth:d.growth?{...d.growth}:null,motion:d.motion?{...d.motion}:null};
  });
  const created=normalized.map(d=>({...d,id:++this.sequence,landAt:this.time+d.flight,simStart:this.time,grown:0,lastAt:-Infinity}));
  this.pending.push(...created);this.pending.sort((a,b)=>Math.abs(a.landAt-b.landAt)<1e-9?a.id-b.id:a.landAt-b.landAt);
  return created.map(({id,flight,simStart})=>({id,flight,simStart}));
 }
 advance(dt){
  if(!Number.isFinite(dt)||dt<0||dt>.1)throw RangeError('invalid simulation step');
  this.time+=dt;return this.collect(false);
 }
 collect(flush){
  const result=[];
  for(const d of this.pending){
   if(!flush&&this.time+1e-9<d.landAt)break;
   const elapsed=Math.max(0,this.time-d.landAt),complete=flush||d.duration===0||elapsed+1e-9>=d.duration;
   if(!complete&&d.grown&&this.time-d.lastAt+1e-9<1/30)continue;
   const radius=complete?d.radius:growthRadius(d.radius,elapsed/d.duration,d.growth??{});
   if(radius<=d.grown+1e-8)continue;
   result.push({id:d.id,x:d.x,y:d.y,color:d.color,profile:{...d.profile},motion:d.grown===0&&d.motion?{...d.motion}:null,kind:d.grown===0?'land':'grow',previousRadius:d.grown,radius,finalRadius:d.radius});
   d.grown=radius;d.lastAt=this.time;
  }
  this.pending=this.pending.filter(d=>d.grown<d.radius-1e-8);
  return result;
 }
 flush(){return this.collect(true)}
 clear(){this.pending.length=0}
 snapshot(){return {time:this.time,records:this.pending.map(d=>({...d,profile:{...d.profile},motion:d.motion?{...d.motion}:null}))}}
 restore(snapshot){
   if(!snapshot||!Array.isArray(snapshot.records)||!Number.isFinite(snapshot.time)||snapshot.records.length>this.maxPending)throw Error('invalid timeline checkpoint');
   const shift=this.time-snapshot.time;
   this.pending=snapshot.records.map(d=>({...d,landAt:d.landAt+shift,simStart:d.simStart+shift,lastAt:d.lastAt+shift,profile:{...d.profile},motion:d.motion?{...d.motion}:null}));
   for(const d of this.pending)this.sequence=Math.max(this.sequence,d.id);
 }
}
