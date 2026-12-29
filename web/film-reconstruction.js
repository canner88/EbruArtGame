// Bounded separable cubic reconstruction for the transported pigment texture.
// The same shared-channel limiter as the native Unreal film fixture: no
// channel exceeds the four neighboring samples; this is reconstruction, not
// chemical mixing or a post-effect on the final image.
export const FILM_RECONSTRUCTION_STRENGTH=.25; const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const cubic=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
export function limitedCubicRGB(samples,x,y,sharpness=FILM_RECONSTRUCTION_STRENGTH){
 if(!Array.isArray(samples)||samples.length!==16||samples.some(s=>!Array.isArray(s)||s.length!==3||s.some(v=>!Number.isFinite(v)||v<0||v>1))||![x,y,sharpness].every(Number.isFinite)||x<0||x>1||y<0||y>1||sharpness<0||sharpness>1)throw RangeError('invalid reconstruction samples');
 const core=[samples[5],samples[6],samples[9],samples[10]];
 const base=[0,1,2].map(c=>lerp(lerp(core[0][c],core[1][c],x),lerp(core[2][c],core[3][c],x),y));
 const delta=[0,1,2].map(c=>{const rows=[0,1,2,3].map(r=>cubic(...samples.slice(4*r,4*r+4).map(v=>v[c]),x));return (cubic(...rows,y)-base[c])*sharpness});
 let limiter=1;
 for(let c=0;c<3;c++){
  const lo=Math.min(...core.map(v=>v[c])),hi=Math.max(...core.map(v=>v[c]));
  if(delta[c]>1e-12)limiter=Math.min(limiter,clamp((hi-base[c])/delta[c]));
  else if(delta[c]<-1e-12)limiter=Math.min(limiter,clamp((lo-base[c])/delta[c]));
 }
 return base.map((v,c)=>clamp(v+limiter*delta[c],Math.min(...core.map(q=>q[c])),Math.max(...core.map(q=>q[c]))));
}

export const FILM_RECONSTRUCTION_GLSL=`
vec3 filmFetch(sampler2D s,vec2 q,vec2 t){return texture2D(s,clamp(q,t*.5,vec2(1.)-t*.5)).rgb;}
vec3 filmCubic(vec3 a,vec3 b,vec3 c,vec3 d,float x){return .5*((2.*b)+(-a+c)*x+(2.*a-5.*b+4.*c-d)*x*x+(-a+3.*b-3.*c+d)*x*x*x);}
float filmLimit(float base,float delta,float low,float high){
 if(delta>1e-8)return clamp((high-base)/delta,0.,1.);
 if(delta<-1e-8)return clamp((low-base)/delta,0.,1.);
 return 1.;
}
vec3 filmReconstruct(sampler2D s,vec2 p,vec2 t){
 p=clamp(p,t*.5,vec2(1.)-t*.5);
 vec2 g=p/t-.5,f=fract(g),q=(floor(g)+.5)*t;
 vec2 dx=vec2(t.x,0.),dy=vec2(0.,t.y);
 vec3 a=filmFetch(s,q,t),b=filmFetch(s,q+dx,t),c=filmFetch(s,q+dy,t),d=filmFetch(s,q+t,t);
 vec3 base=mix(mix(a,b,f.x),mix(c,d,f.x),f.y),lo=min(min(a,b),min(c,d)),hi=max(max(a,b),max(c,d));
 // Skip the additional taps for flat regions, preserving color and performance.
 if(max(max(hi.r-lo.r,hi.g-lo.g),hi.b-lo.b)<.001)return base;
 vec3 row0=filmCubic(filmFetch(s,q-dy-dx,t),filmFetch(s,q-dy,t),filmFetch(s,q-dy+dx,t),filmFetch(s,q-dy+2.*dx,t),f.x);
 vec3 row1=filmCubic(filmFetch(s,q-dx,t),a,b,filmFetch(s,q+2.*dx,t),f.x);
 vec3 row2=filmCubic(filmFetch(s,q+dy-dx,t),c,d,filmFetch(s,q+dy+2.*dx,t),f.x);
 vec3 row3=filmCubic(filmFetch(s,q+2.*dy-dx,t),filmFetch(s,q+2.*dy,t),filmFetch(s,q+2.*dy+dx,t),filmFetch(s,q+2.*dy+2.*dx,t),f.x);
 vec3 delta=(filmCubic(row0,row1,row2,row3,f.y)-base)*${FILM_RECONSTRUCTION_STRENGTH};
 float limiter=min(filmLimit(base.r,delta.r,lo.r,hi.r),min(filmLimit(base.g,delta.g,lo.g,hi.g),filmLimit(base.b,delta.b,lo.b,hi.b)));
 return clamp(base+limiter*delta,lo,hi);
}`;