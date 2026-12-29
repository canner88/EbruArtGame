// Artistic approximation of differential spreading within a special pigment.
// It is not a chemical formula. The existing film deposition and transport remain authoritative.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
export function tigerMask(q,angle,seed=0){
 const rays=.070*Math.sin(angle*29+seed)+.044*Math.sin(angle*47-seed*.71)+.027*Math.sin(angle*71+seed*.37);
 const core=1-smooth(.30+rays,.52+rays,q);
 const feather=(.5+.5*Math.sin(angle*39+seed+4*q))*(1-smooth(.45,.83,q))*smooth(.28,.44,q);
 const rim=1-smooth(.85,.99,q),halo=clamp((1-core)*rim-.30*feather);
 return halo;
}
export const TIGER_GLSL=[
'float tigerHalo(float q,float angle,float seed){',
'float rays=.070*sin(angle*29.+seed)+.044*sin(angle*47.-seed*.71)+.027*sin(angle*71.+seed*.37);',
'float core=1.-smoothstep(.30+rays,.52+rays,q);',
'float feather=(.5+.5*sin(angle*39.+seed+4.*q))*(1.-smoothstep(.45,.83,q))*smoothstep(.28,.44,q);',
'float rim=1.-smoothstep(.85,.99,q);return clamp((1.-core)*rim-.30*feather,0.,1.);}',
].join('\n');
export function tigerProfile(profile={},active=false){return active?{...profile,tigerEye:1,affinity:.10,softness:.10,grain:1.8,density:1.18,opacity:1}:profile;}

export const dropTigerEnabled=(tool,mode,automatic=false)=>tool==='drop'&&mode==='tiger'&&!automatic;
