// Validation bridge from culturally authored logical plans to actual simulation pixels.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function normalizeRegionalOps(plan,scale=1){
 if(!plan?.ok||!Array.isArray(plan.ops)||!Number.isFinite(scale)||scale<=0)return [];
 const out=[];for(const o of plan.ops.slice(0,64)){
  if(o.type==='reserve'&&o.mask){out.push({type:'reserve',mask:o.mask});continue;}
  if(!Number.isFinite(o.x)||!Number.isFinite(o.y)||!Number.isFinite(o.r)||o.x<0||o.x>960||o.y<0||o.y>640||o.r<=0)continue;
  const pos={x:o.x*scale,y:o.y*scale,r:clamp(o.r,1,260)*scale};
  if(o.type==='deposit'&&/^#[0-9a-f]{6}$/i.test(o.color)){out.push({...o,...pos,profile:o.profile&&typeof o.profile==='object'?o.profile:{}});}
  else if(o.type==='flow'){out.push({type:'flow',...pos,dx:clamp(Number(o.dx)||0,-180,180)*scale,dy:clamp(Number(o.dy)||0,-180,180)*scale,radial:clamp(Number(o.radial)||0,-150,150),swirl:clamp(Number(o.swirl)||0,-200,200)});}
 }
 return out;
}
export function combineRegionalPigment(base={},special={}){
 const bounded=(n,f,a,b)=>Number.isFinite(n)?clamp(n,a,b):f;
 return {...base,...special,opacity:clamp((base.opacity??1)*bounded(special.opacity,1,.05,1),.035,1),density:clamp((base.density??1)*bounded(special.density,1,.35,1.85),.35,1.85),affinity:clamp((base.affinity??1)*bounded(special.affinity,1,.2,1.85),.2,1.85),softness:bounded(special.softness,base.softness??.15,0,1),grain:bounded(special.grain,base.grain??1,0,3)};
}
