import {TIGER_GLSL} from './tiger-eye.js';
import {ACTIVE_TRAY_FORMAT,TRAY_WORLD} from './tray-formats.js';
import {RESOLUTION} from './engine.js';
import * as THREE from 'three';
import { FastFluidPasses } from './gpu-passes.js';
import { PAVEL_TRANSPORT,PAVEL_PIGMENT_TRANSPORT } from './pavel-advection.js';
import { normalizeFlowMode } from './flow-clock.js';
import {contactTailDecay,contactVorticityScale,opticalWaveLifetime} from './contact-flow.js';
import {THEMES} from './themes.js';
import {surfaceMotion,normalizePhysics,filmTraits,PHYSICS_DEFAULT,PHYSICS_PRESETS} from './film-flow.js';
import {waveParameters,waveImpulse,WAVE_LIMIT} from './surface-wave.js';
import {regionalPhysics} from './regional-physics.js';
import {RADIAL_FILM_GLSL,finiteDiskArea,displacementReach} from './finite-film.js';
import {FILM_RECONSTRUCTION_GLSL} from './film-reconstruction.js';
import {CENTERED_EDGE_GLSL,uniformBathPixels} from './film-edge.js';
import {MASS_FLUX_GLSL,massTransportSubsteps} from './mass-transport.js';
import {SOAP_DISPERSION_GLSL,dispersionGeometry} from './soap-dispersion.js';

const VERT=`varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.0,1.0);}`;
const HEAD=`precision highp float; varying vec2 uv0; uniform vec2 cell;`;
const COPY=HEAD+`uniform sampler2D src;void main(){gl_FragColor=texture2D(src,uv0);}`;
const ZERO=HEAD+`void main(){gl_FragColor=vec4(0.0,0.0,0.0,1.0);}`;
const BILERP=`vec4 bl(sampler2D s,vec2 p,vec2 t){
 p=clamp(p,t*.5,vec2(1.)-t*.5);vec2 g=p/t-.5;vec2 f=fract(g);vec2 q=(floor(g)+.5)*t;
 vec4 a=texture2D(s,q),b=texture2D(s,q+vec2(t.x,0.)),c=texture2D(s,q+vec2(0.,t.y)),d=texture2D(s,q+t);
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
`;
const TRACE=`vec2 trace(sampler2D flow,vec2 at,float dt,float mobility){vec2 v=bl(flow,at,cell).xy;vec2 mid=at-.5*dt*mobility*v*cell;return at-dt*mobility*bl(flow,mid,cell).xy*cell;}`;
const ADVECT=HEAD+BILERP+TRACE+`uniform sampler2D flow,src;uniform vec2 srcCell;uniform float dt,damp,mobility;
void main(){vec2 p=trace(flow,uv0,dt,mobility);vec4 a=bl(src,p,srcCell);gl_FragColor=vec4(a.rgb*damp,1.);}`;
const SPLAT=HEAD+`uniform sampler2D src;uniform vec2 point,force;uniform float aspect,rad,radial,swirl;
void main(){vec2 delta=(uv0-point)*vec2(aspect,1.);float d=length(delta);float w=exp(-dot(delta,delta)/max(rad*rad,1e-6));vec2 dir=delta/max(d,1e-4);
// Curl of a localized stream function: matched counter-rotating wakes rather than a pure divergent shove.
vec2 q=delta/max(rad,.001);float psi=force.x*q.y-force.y*q.x;vec2 wake=force+2.*psi*vec2(-q.y,q.x);
vec2 f=w*(wake+radial*dir+swirl*vec2(-dir.y,dir.x)*(1.-.25*min(2.,d/max(rad,.001))));vec2 v=texture2D(src,uv0).xy+f;gl_FragColor=vec4(clamp(v,vec2(-220.),vec2(220.)),0.,1.);}`;
const SPLAT_MANY=HEAD+`uniform sampler2D src;uniform vec4 points[19],effects[19];uniform float aspect,count,minRad;
void main(){vec2 v=texture2D(src,uv0).xy;
 for(int i=0;i<19;i++){
  if(float(i)>=count)break;vec4 a=points[i],b=effects[i];vec2 delta=(uv0-a.xy)*vec2(aspect,1.);
  float rad=max(minRad,b.x),sq=dot(delta,delta),r2=max(rad*rad,1e-6);
  if(sq>r2*25.)continue;float d=sqrt(sq),w=exp(-sq/r2);vec2 dir=delta/max(d,1e-4);
  vec2 q=delta/max(rad,.001),force=a.zw;float psi=force.x*q.y-force.y*q.x;
  vec2 wake=force+2.*psi*vec2(-q.y,q.x);
  vec2 f=w*(wake+b.y*dir+b.z*vec2(-dir.y,dir.x)*(1.-.25*min(2.,d/max(rad,.001))));
  v=clamp(v+f,vec2(-220.),vec2(220.));
 }gl_FragColor=vec4(v,0.,1.);
}`;
const DIFFUSE=HEAD+`uniform sampler2D src,film;uniform float smoothness,dt,stress;
void main(){vec2 c=texture2D(src,uv0).xy;vec2 v=(texture2D(src,uv0+vec2(cell.x,0)).xy+texture2D(src,uv0-vec2(cell.x,0)).xy+texture2D(src,uv0+vec2(0,cell.y)).xy+texture2D(src,uv0-vec2(0,cell.y)).xy)*.25;
vec2 result=mix(c,v,smoothness);if(stress>0.){vec3 m=texture2D(film,uv0).rgb;float l=texture2D(film,uv0-vec2(cell.x,0.)).y,r=texture2D(film,uv0+vec2(cell.x,0.)).y,b=texture2D(film,uv0-vec2(0.,cell.y)).y,t=texture2D(film,uv0+vec2(0.,cell.y)).y;result*=exp(-clamp(m.x,-.35,.8)*m.z*dt*1.65);result-=vec2(r-l,t-b)*dt*stress;}gl_FragColor=vec4(clamp(result,vec2(-220.),vec2(220.)),0.,1.);}`;
const CURL=HEAD+`uniform sampler2D src;
void main(){float l=texture2D(src,uv0-vec2(cell.x,0)).y,r=texture2D(src,uv0+vec2(cell.x,0)).y,b=texture2D(src,uv0-vec2(0,cell.y)).x,t=texture2D(src,uv0+vec2(0,cell.y)).x;
gl_FragColor=vec4(.5*(r-l-t+b),0.,0.,1.);}`;
const VORTEX=HEAD+`uniform sampler2D src,curl;uniform float dt,strength;
void main(){float l=abs(texture2D(curl,uv0-vec2(cell.x,0)).x),r=abs(texture2D(curl,uv0+vec2(cell.x,0)).x),b=abs(texture2D(curl,uv0-vec2(0,cell.y)).x),t=abs(texture2D(curl,uv0+vec2(0,cell.y)).x);
vec2 g=vec2(t-b,l-r);g/=length(g)+1e-4;g*=texture2D(curl,uv0).x*strength*dt;vec2 v=texture2D(src,uv0).xy+g;gl_FragColor=vec4(clamp(v,vec2(-220.),vec2(220.)),0.,1.);}`;
// A consistent face-flux divergence and backwards pressure gradient produce
// the same five-point Poisson stencil; no-through-flow at the tray walls.
const DIV=HEAD+`uniform sampler2D src;
void main(){vec2 c=texture2D(src,uv0).xy;float r=texture2D(src,uv0+vec2(cell.x,0)).x,t=texture2D(src,uv0+vec2(0,cell.y)).y;
if(uv0.x<cell.x)c.x=0.;if(uv0.x>1.-cell.x)r=0.;if(uv0.y<cell.y)c.y=0.;if(uv0.y>1.-cell.y)t=0.;gl_FragColor=vec4(r-c.x+t-c.y,0.,0.,1.);}`;
const JACOBI=HEAD+`uniform sampler2D pressure,div;
void main(){float l=texture2D(pressure,uv0-vec2(cell.x,0)).x,r=texture2D(pressure,uv0+vec2(cell.x,0)).x,b=texture2D(pressure,uv0-vec2(0,cell.y)).x,t=texture2D(pressure,uv0+vec2(0,cell.y)).x,c=texture2D(pressure,uv0).x;
gl_FragColor=vec4(mix(c,(l+r+b+t-texture2D(div,uv0).x)*.25,.8),0.,0.,1.);}`;
const RESIDUAL=HEAD+`uniform sampler2D pressure,div;
void main(){float l=texture2D(pressure,uv0-vec2(cell.x,0)).x,r=texture2D(pressure,uv0+vec2(cell.x,0)).x,b=texture2D(pressure,uv0-vec2(0,cell.y)).x,t=texture2D(pressure,uv0+vec2(0,cell.y)).x,c=texture2D(pressure,uv0).x;
gl_FragColor=vec4(texture2D(div,uv0).x-(l+r+b+t-4.*c),0.,0.,1.);}`;
const RESTRICT=HEAD+`uniform sampler2D src;uniform vec2 fineCell;
void main(){vec2 h=fineCell*.5;float a=texture2D(src,uv0+vec2(-h.x,-h.y)).x,b=texture2D(src,uv0+vec2(h.x,-h.y)).x,c=texture2D(src,uv0+vec2(-h.x,h.y)).x,d=texture2D(src,uv0+h).x;gl_FragColor=vec4(a+b+c+d,0.,0.,1.);}`;
const PROLONG=HEAD+BILERP+`uniform sampler2D fine,coarse;uniform vec2 coarseCell;
void main(){gl_FragColor=vec4(texture2D(fine,uv0).x+bl(coarse,uv0,coarseCell).x,0.,0.,1.);}`;
const GRAD=HEAD+`uniform sampler2D pressure,src;
void main(){float p=texture2D(pressure,uv0).x,l=texture2D(pressure,uv0-vec2(cell.x,0)).x,b=texture2D(pressure,uv0-vec2(0,cell.y)).x;
vec2 v=texture2D(src,uv0).xy-vec2(p-l,p-b);if(uv0.x<cell.x)v.x=0.;if(uv0.y<cell.y)v.y=0.;gl_FragColor=vec4(clamp(v,vec2(-220.),vec2(220.)),0.,1.);}`;
const DEPOSIT=HEAD+BILERP+FILM_RECONSTRUCTION_GLSL+CENTERED_EDGE_GLSL+RADIAL_FILM_GLSL+TIGER_GLSL+`uniform sampler2D src;uniform vec2 dyeCell,point;uniform vec3 pigment,bathRGB;uniform float edgeProtection,aspect,rad,previousRad,seed,blend,softness,opacity,grainGain,tigerEye,bareFilm;
void main(){vec2 delta=(uv0-point)*vec2(aspect,1.);float dist=length(delta);vec4 map=filmRadial(delta,point,aspect,rad,previousRad,seed);float radius=map.x,oldRadius=map.y;
if(radius<=1e-8){gl_FragColor=texture2D(src,uv0);return;}
vec2 source=point+(delta/vec2(aspect,1.))*(map.z/max(dist,1e-8));
float grain=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.019*grainGain;
float halfEdge=.5*max(dyeCell.y*(.35+softness*4.),.0003);if(dist<=radius||(bareFilm>.5&&oldRadius<=0.&&dist<radius+halfEdge)){float m=bareFilm>.5?filmEdgeCoverage(dist,radius,halfEdge):smoothstep(0.,2.*halfEdge,radius-dist);
 if(oldRadius>0.){gl_FragColor=vec4(filmReconstruct(src,source,dyeCell),1.);}
 else{vec3 under=dist<=radius?bl(src,uv0,dyeCell).rgb:filmReconstruct(src,source,dyeCell);vec3 fresh=clamp(pigment+grain,0.,1.);if(tigerEye>.5){float q=dist/max(radius,1e-8),a=dist>1e-8?atan(delta.y,delta.x):0.;float halo=tigerHalo(q,a,seed);vec3 iris=mix(vec3(.90,.82,.67),under,.24);fresh=clamp(mix(fresh,iris,halo)+grain*.8,0.,1.);}float k=clamp(blend*(.35+.65*(dist/max(radius,.0001))),0.,.85);k*=mix(1.,smoothstep(.035,.15,length(under-bathRGB)),edgeProtection);vec3 mixed=k==0.?fresh:exp(mix(log(max(fresh,vec3(.018))),log(max(under,vec3(.018))),k));gl_FragColor=vec4(mix(under,mixed,m*opacity),1.);}}
else {if(abs(map.z-dist)<dyeCell.y*.0001){gl_FragColor=texture2D(src,uv0);return;}gl_FragColor=vec4(filmReconstruct(src,source,dyeCell),1.);}}`;
// Artistic pigment interpenetration (a local, bounded diffusion approximation; not calibrated chemistry).
const DYE_MIX=HEAD+BILERP+`uniform sampler2D src,flow,materialField;uniform vec2 dyeCell;uniform vec3 bathRGB;uniform float amount,edgeProtection;
void main(){vec3 c=texture2D(src,uv0).rgb;vec2 v=texture2D(flow,uv0).xy;
vec2 gx=texture2D(flow,uv0+vec2(cell.x,0.)).xy-texture2D(flow,uv0-vec2(cell.x,0.)).xy;
vec2 gy=texture2D(flow,uv0+vec2(0.,cell.y)).xy-texture2D(flow,uv0-vec2(0.,cell.y)).xy;
float strain=clamp((length(gx)+length(gy))/24.,0.,1.);float speed=clamp(length(v)/35.,0.,1.);float localMix=clamp(amount*(1.+.65*texture2D(materialField,uv0).y),0.,1.);
vec2 n=normalize(vec2(-v.y,v.x)+vec2(.000001,0.));vec2 d=n*dyeCell*(1.+localMix*(1.5+strain*3.));
vec3 a=bl(src,uv0+d,dyeCell).rgb,b=bl(src,uv0-d,dyeCell).rgb;float k=localMix*(.025*speed+.16*strain);
float paintA=max(smoothstep(.035,.15,length(a-bathRGB)),smoothstep(.15,.70,bl(materialField,uv0+d,cell).z));
float paintB=max(smoothstep(.035,.15,length(b-bathRGB)),smoothstep(.15,.70,bl(materialField,uv0-d,cell).z));
float paintC=max(smoothstep(.035,.15,length(c-bathRGB)),smoothstep(.15,.70,texture2D(materialField,uv0).z));
k*=mix(1.,min(paintC,min(paintA,paintB)),edgeProtection);
vec3 ab=sqrt(max(a,vec3(.018))*max(b,vec3(.018)));vec3 m=mix((a+b)*.5,ab,.55*localMix);gl_FragColor=vec4(clamp(mix(c,m,k),0.,1.),1.);}`;
// Pigment-specific surface film: signed density and surfactant coefficients, plus coverage.
// Low-resolution field follows the same velocity, independent of the printed pigment texture.
// Material coefficients follow the same non-uniform ring inverse map as dye.
// This stores material/coverage, not yet measured areal mass or thickness.
const MATERIAL_CLEAR=HEAD+`void main(){gl_FragColor=vec4(0.);}`;
// The alpha channel is a normalized areal film-mass proxy. It follows the
// finite inverse map Jacobian at deposition; advection is not yet proven
// conservative and imported/legacy RGB cannot restore historical mass.
const MATERIAL_DEPOSIT=HEAD+BILERP+RADIAL_FILM_GLSL+`uniform sampler2D src;uniform vec2 point,dyeCell;uniform vec3 traits;uniform float aspect,rad,previousRad,seed,softness,freshMass;
void main(){vec2 delta=(uv0-point)*vec2(aspect,1.);float dist=length(delta);vec4 map=filmRadial(delta,point,aspect,rad,previousRad,seed);float radius=map.x,oldRadius=map.y;
if(radius<=1e-8){gl_FragColor=texture2D(src,uv0);return;}
vec2 source=point+(delta/vec2(aspect,1.))*(map.z/max(dist,1e-8));
if(dist<=radius){float m=smoothstep(0.,max(dyeCell.y*(1.25+softness*4.),.0003),radius-dist);vec4 edge=bl(src,uv0,cell);
 if(oldRadius>0.){vec4 film=bl(src,source,cell);film.a*=map.w;gl_FragColor=film;}
 else{gl_FragColor=mix(edge,vec4(traits,freshMass),m);}}
else{vec4 film=bl(src,source,cell);film.a*=map.w;gl_FragColor=film;}}`;
const SOAP_DISPERSION=HEAD+BILERP+RADIAL_FILM_GLSL+SOAP_DISPERSION_GLSL;
const MATERIAL_ADVECT=HEAD+BILERP+TRACE+`uniform sampler2D src,flow;uniform float dt,mobility;
void main(){vec4 m=bl(src,trace(flow,uv0,dt,mobility),cell);gl_FragColor=vec4(clamp(m.rgb,vec3(-.8,-.8,0.),vec3(.85,.85,1.)),texture2D(src,uv0).a);}`;
const MASS_FLUX=HEAD+MASS_FLUX_GLSL;
const MATERIAL_STRESS=HEAD+`uniform sampler2D src,film;uniform float dt,stress;
void main(){vec3 m=texture2D(film,uv0).rgb;vec2 v=texture2D(src,uv0).xy;float l=texture2D(film,uv0-vec2(cell.x,0.)).y,r=texture2D(film,uv0+vec2(cell.x,0.)).y,b=texture2D(film,uv0-vec2(0.,cell.y)).y,t=texture2D(film,uv0+vec2(0.,cell.y)).y;vec2 grad=vec2(r-l,t-b);
v*=exp(-clamp(m.x,-.35,.8)*m.z*dt*1.65);v-=grad*dt*stress;gl_FragColor=vec4(clamp(v,vec2(-220.),vec2(220.)),0.,1.);}`;
export function materialCoefficients(profile={}){const bounded=(n,d,lo,hi)=>Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d;return {density:bounded(profile.density,1,.35,1.85)-1,affinity:bounded(profile.affinity,1,.2,1.85)-1,coverage:bounded(profile.opacity,1,.1,1)};}
// Shallow, damped height-field waves, separate from horizontal pigment velocity.
const WAVE_STEP=HEAD+`uniform sampler2D src;uniform float dt,coeffX,coeffY,damping;
void main(){vec2 c=texture2D(src,uv0).xy;float l=texture2D(src,uv0-vec2(cell.x,0)).x,r=texture2D(src,uv0+vec2(cell.x,0)).x,b=texture2D(src,uv0-vec2(0,cell.y)).x,t=texture2D(src,uv0+vec2(0,cell.y)).x;
float h=c.x,v=c.y,q=dt*60.;vec2 wall=min(uv0,1.-uv0)/cell;float edge=1.-smoothstep(.5,3.0,min(wall.x,wall.y));
v=(v+q*(coeffX*(l+r-2.*h)+coeffY*(b+t-2.*h)-.003*h))*exp(-(damping+edge*2.)*dt);
float proposed=h+v*q;h=clamp(proposed,-.092,.092);if(abs(proposed)>.092)v*=.28;
gl_FragColor=vec4(h,clamp(v,-.18,.18),0.,1.);}`;
const WAVE_SPLAT=HEAD+`uniform sampler2D src;uniform vec2 point;uniform float aspect,rad,amplitude;
void main(){vec2 q=(uv0-point)*vec2(aspect,1.);float x=dot(q,q)/max(rad*rad,1e-6);vec2 hv=texture2D(src,uv0).xy;hv.y=clamp(hv.y-amplitude*exp(-x)*(1.-x),-.18,.18);gl_FragColor=vec4(hv,0.,1.);}`;
const WAVE_SPLAT_MANY=HEAD+`uniform sampler2D src;uniform vec4 points[19],effects[19];uniform float aspect,count,minRad;
void main(){vec2 hv=texture2D(src,uv0).xy;
 for(int i=0;i<19;i++){if(float(i)>=count)break;vec2 q=(uv0-points[i].xy)*vec2(aspect,1.);
  float rad=max(.014,effects[i].x*.55),x=dot(q,q)/max(rad*rad,1e-6);
  if(x>16.)continue;hv.y=clamp(hv.y-effects[i].w*exp(-x)*(1.-x),-.18,.18);
 }gl_FragColor=vec4(hv,0.,1.);
}`;
const CORRECT=HEAD+BILERP+TRACE+`uniform sampler2D flow,original,forwardTex,backwardTex; uniform vec2 dyeCell; uniform float dt,mobility,damp;
void main(){vec2 pos=clamp(trace(flow,uv0,dt,mobility),dyeCell*.5,vec2(1.)-dyeCell*.5);vec2 q=(floor(pos/dyeCell-.5)+.5)*dyeCell;
vec4 a=texture2D(original,q),b=texture2D(original,q+vec2(dyeCell.x,0)),c=texture2D(original,q+vec2(0,dyeCell.y)),d=texture2D(original,q+dyeCell);
vec4 lo=min(min(a,b),min(c,d)),hi=max(max(a,b),max(c,d));vec4 z=texture2D(forwardTex,uv0)+.5*(texture2D(original,uv0)-texture2D(backwardTex,uv0));
gl_FragColor=vec4(clamp(z.rgb,lo.rgb,hi.rgb)*damp,1.);}`;


// At most nineteen impulses: the largest current comb. Larger sequences are
// divided into ordered blocks; per-point position, stroke vector and radius
// are retained, even when neighboring teeth overlap.
export const MAX_SPLATS=19;
const boundedImpulse=value=>Number.isFinite(value)?Math.max(-220,Math.min(220,value)):0;
export function packSplats(list,w,h,gw,gh,motion,traits,kitre,trayWaveGain=1,offset=0){
 const points=new Float32Array(MAX_SPLATS*4),effects=new Float32Array(MAX_SPLATS*4);
 let count=0;
 for(let j=offset;j<Math.min(offset+MAX_SPLATS,list.length);j++){
  const s=list[j];if(!s||![s.px,s.py,s.dx,s.dy,s.radius].every(Number.isFinite))continue;
  let dx=s.dx*gw/w*23*motion.impulse,dy=-s.dy*gh/h*23*motion.impulse;
  const f=Math.hypot(dx,dy);if(f>220){dx*=220/f;dy*=220/f;}
  const radial=boundedImpulse(s.radial);
  const swirl=boundedImpulse(s.swirl);
  const r=Math.max(0,s.radius)/h,i=count*4;
  points.set([s.px/w,1-s.py/h,dx,dy],i);
  effects.set([r,radial,swirl*motion.impulse*traits.swirlGain,
   waveImpulse(s.dx,s.dy,s.radius,h,radial,kitre,trayWaveGain,traits)],i);
  count++;
 }
 return {points,effects,count};
}

// Exact affected area of DEPOSIT: maximal scalloped radius is 1.066*r,
// and its local displacement is identically zero beyond thirteen radii. Add
// three pixels for edge filtering/rounding. Rect uses WebGL bottom-left.
export function depositRect(px,py,r,w,h){
 if(![px,py,r,w,h].every(Number.isFinite)||w<=0||h<=0)return null;
 const span=Math.max(1,r)*1.066*displacementReach(Math.max(1,r)/h)+3;
 const x0=Math.max(0,Math.floor(px-span)),x1=Math.min(w,Math.ceil(px+span));
 const y0=Math.max(0,Math.floor(h-py-span)),y1=Math.min(h,Math.ceil(h-py+span));
 return x1>x0&&y1>y0?[x0,y0,x1-x0,y1-y0]:null;
}
export function bathProperties(kitre=.65,od=.50){const c=x=>Math.max(0,Math.min(1,x));kitre=c(kitre);od=c(od);
 return {kitre,od,damping:1.2+kitre*3.1,visc:.035+kitre*.22,mobility:.72+od*.65-kitre*.28,vorticity:7+(1-kitre)*13,spread:.78+od*.48-kitre*.24,settle:2.15-kitre*.9};
}
function target(w,h,type){return new THREE.WebGLRenderTarget(w,h,{type,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false,colorSpace:THREE.NoColorSpace});}
function pair(w,h,type){return {read:target(w,h,type),write:target(w,h,type),swap(){let q=this.read;this.read=this.write;this.write=q;}};}
export class FluidSurface{
 constructor(renderer,w,h){
  this.renderer=renderer;this.w=w;this.h=h;this.gw=ACTIVE_TRAY_FORMAT==='classic'?(w>=2880?384:w>=1920?288:240):Math.max(96,Math.round(w/7.5/16)*16);this.gh=ACTIVE_TRAY_FORMAT==='classic'?Math.round(this.gw*h/w):Math.max(96,Math.round(this.gw*h/w/16)*16);this.mixAmount=.12;this.cell=new THREE.Vector2(1/this.gw,1/this.gh);this.dyeCell=new THREE.Vector2(1/w,1/h);this.params=bathProperties();this.physics=normalizePhysics(PHYSICS_DEFAULT);this.flowMode='auto';this.regionalTheme='osmanli';this.bathRGB=new THREE.Vector3(236/255,229/255,211/255);this.edgeProtection=true;this.iterations=38;this.seconds=0;this.dirty=false;this.steps=0;this.slowFrames=0;this.fast=false;
  const gl=renderer.getContext();if(!gl.getExtension('EXT_color_buffer_float'))throw new Error('Float render target unavailable');
  const velocityType=w>=2880||(ACTIVE_TRAY_FORMAT!=='classic'&&RESOLUTION==='ultra')?THREE.FloatType:THREE.HalfFloatType;this.v=pair(this.gw,this.gh,velocityType);this.vForward=target(this.gw,this.gh,velocityType);this.vBackward=target(this.gw,this.gh,velocityType);this.pressure=pair(this.gw,this.gh,THREE.HalfFloatType);this.curl=target(this.gw,this.gh,THREE.HalfFloatType);this.div=target(this.gw,this.gh,THREE.HalfFloatType);
  this.materialFilm=pair(this.gw,this.gh,THREE.FloatType);this.materialActive=false;this.materialStressActive=false;this.wave=pair(this.gw,this.gh,THREE.HalfFloatType);if(gl.getExtension('OES_texture_float_linear'))for(const t of [this.wave.read,this.wave.write]){t.texture.minFilter=THREE.LinearFilter;t.texture.magFilter=THREE.LinearFilter;}this.levels=[{pressure:this.pressure,div:this.div,cell:this.cell,residual:target(this.gw,this.gh,THREE.HalfFloatType)}];for(let i=1;i<5;i++){const x=this.gw>>i,y=this.gh>>i;this.levels.push({pressure:pair(x,y,THREE.HalfFloatType),div:target(x,y,THREE.HalfFloatType),cell:new THREE.Vector2(1/x,1/y),residual:target(x,y,THREE.HalfFloatType)});}
  this.dye=pair(w,h,THREE.UnsignedByteType);this.forward=target(w,h,THREE.UnsignedByteType);this.backward=target(w,h,THREE.UnsignedByteType);this.dropBase=target(w,h,THREE.UnsignedByteType);for(const t of [this.dye.read,this.dye.write]){t.texture.minFilter=THREE.LinearFilter;t.texture.magFilter=THREE.LinearFilter;}
  this.qScene=new THREE.Scene();this.qCam=new THREE.Camera();this.qMesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial());this.qMesh.frustumCulled=false;this.qScene.add(this.qMesh);this.materials=new Map();
  this.uploadTexture=new THREE.DataTexture(new Uint8Array(w*h*4),w,h,THREE.RGBAFormat,THREE.UnsignedByteType);this.uploadTexture.colorSpace=THREE.NoColorSpace;this.uploadTexture.flipY=true;this.uploadTexture.unpackAlignment=1;this.uploadTexture.needsUpdate=true;this.readback=new Uint8Array(w*h*4);
  this.runner=null;try{const targets=[this.v.read,this.v.write,this.vForward,this.vBackward,this.pressure.read,this.pressure.write,this.curl,this.div,this.wave.read,this.wave.write,this.materialFilm.read,this.materialFilm.write,this.dye.read,this.dye.write,this.forward,this.backward,this.dropBase,...this.levels.flatMap(l=>[l.pressure.read,l.pressure.write,l.div,l.residual])];this.runner=new FastFluidPasses(renderer,[...new Set(targets)],this.uploadTexture);}catch(e){console.info('Fluid fast path unavailable',e.message);}
  this.clearMotion();this.resetMaterial();this.pass('zero',ZERO,{},this.dye.read);this.diagnostic=this.validateProjection();this.clearMotion();
 }
 beginDrop(){this.pass('copy',COPY,{src:this.dye.read.texture},this.dropBase);this.dropBaseUniform=this.uniformBath===true;}
 depositValues(px,py,r,color,fromBase=false,profile={},previousRadius=0){
  const rgb=new THREE.Vector3(parseInt(color.slice(1,3),16)/255,parseInt(color.slice(3,5),16)/255,parseInt(color.slice(5,7),16)/255);
  return {src:fromBase?this.dropBase.texture:this.dye.read.texture,dyeCell:this.dyeCell,point:new THREE.Vector2(px/this.w,1-py/this.h),pigment:rgb,bathRGB:this.bathRGB,edgeProtection:this.edgeProtection?1:0,aspect:this.w/this.h,rad:Math.max(1,r)/this.h,previousRad:Math.max(0,Math.min(r,previousRadius))/this.h,seed:px*.0205+py*.0185,blend:Math.min(.85,this.mixAmount*(profile.affinity??1)),softness:profile.softness??.15,opacity:profile.opacity??1,grainGain:profile.grain??1,tigerEye:profile.tigerEye===1?1:0,bareFilm:(fromBase?this.dropBaseUniform:this.uniformBath)===true?1:0};
 }
 deposit(px,py,r,color,fromBase=false,profile={},previousRadius=0,skipMaterial=false){
  this.pass('deposit',DEPOSIT,this.depositValues(px,py,r,color,fromBase,profile,previousRadius),this.dye.write);this.dye.swap();this.uniformBath=false;this.dirty=true;if(!skipMaterial)this.depositMaterial(px,py,r,profile,previousRadius);
 }
 depositMaterial(px,py,r,profile={},previousRadius=0){
  const p=materialCoefficients(profile),seed=px*.0205+py*.0185,rad=Math.max(1,r)/this.h;const freshArea=previousRadius>0?1:Math.max(1e-12,finiteDiskArea(rad,px/this.w,1-py/this.h,this.w/this.h,seed)),finalRad=Math.max(r,profile.filmMassRadius??r)/this.h;const freshMass=previousRadius>0?0:Math.PI*finalRad*finalRad*(1+p.density)*p.coverage/freshArea;
  this.materialActive=true;this.materialStressActive=!!this.materialStressActive||Math.abs(p.density)+Math.abs(p.affinity)>1e-4;this.pass('materialDeposit',MATERIAL_DEPOSIT,{src:this.materialFilm.read.texture,point:new THREE.Vector2(px/this.w,1-py/this.h),dyeCell:this.dyeCell??new THREE.Vector2(1/this.w,1/this.h),traits:new THREE.Vector3(p.density,p.affinity,p.coverage),aspect:this.w/this.h,rad:Math.max(1,r)/this.h,previousRad:Math.max(0,Math.min(r,previousRadius))/this.h,seed,softness:profile.softness??.15,freshMass},this.materialFilm.write);this.materialFilm.swap();
 }
 // Open a bare bath hole without depositing new pigment or material.
 disperse(px,py,r,bathColor='#ece5d3',previousRadius=0){
  const g=dispersionGeometry(px,py,r,this.w,this.h,previousRadius);if(!g||typeof bathColor!=='string'||!/^#[0-9a-f]{6}$/i.test(bathColor))return false;
  const bath=new THREE.Vector3(...[1,3,5].map(i=>parseInt(bathColor.slice(i,i+2),16)/255)),values={point:new THREE.Vector2(g.x,g.y),bath,aspect:g.aspect,rad:g.rad,previousRad:g.previousRad,seed:g.seed};
  return this.batch(()=>{this.pass('soapDispersion',SOAP_DISPERSION,{...values,src:this.dye.read.texture,srcCell:this.dyeCell,materialPass:0},this.dye.write);this.pass('soapDispersion',SOAP_DISPERSION,{...values,src:this.materialFilm.read.texture,srcCell:this.cell,materialPass:1},this.materialFilm.write);this.dye.swap();this.materialFilm.swap();this.uniformBath=false;this.dirty=true;return true;});
 }
 // Low-resolution sequential passes preserve the exact material warp
 // and order rather than overwrite unrelated material coefficients.
 depositMaterialBatch(list){if(!list.length)return;for(const d of list)FluidSurface.prototype.depositMaterial.call(this,d.px,d.py,d.r,d.profile,d.previousRadius??0);}
 resetMaterial(){this.batch(()=>{this.pass('materialClear',MATERIAL_CLEAR,{},this.materialFilm.read);this.pass('materialClear',MATERIAL_CLEAR,{},this.materialFilm.write);});this.materialActive=false;this.materialStressActive=false;}
 // Each stroke still deposits in order, sampling the actual pigment film
 // produced by the preceding droplet. No averaging of overlapping colors.
 // Scissored write/copy preserves the authoritative read target and bypasses
 // unnecessary full-resolution pixels (important at Ultra 2880x1920).
 depositMany(list){
  if(!Array.isArray(list)||!list.length)return {count:0,draws:0,scissored:0,pixels:0};
  return this.batch(()=>{let count=0,draws=0,scissored=0,pixels=0;const full=this.w*this.h,materialDrops=[];
   for(const d of list){
    if(!d||![d.px,d.py,d.r].every(Number.isFinite)||typeof d.color!=='string')continue;
    const {px,py,r,color,profile={},previousRadius=0,fromBase=false}=d,rect=depositRect(px,py,r,this.w,this.h);
    if(!rect&&!fromBase)continue;
    const area=rect?rect[2]*rect[3]:full,q=this.runner;
    // Two small render passes beat one full frame only if their aggregate
    // pixel footprint is smaller; big circles retain exactly the old path.
    if(q&&!fromBase&&rect&&area*2<full*.9){
     try{
      q.draw('deposit',DEPOSIT,{cell:this.cell,...this.depositValues(px,py,r,color,false,profile,previousRadius)},this.dye.write,rect);
      q.draw('copy',COPY,{cell:this.cell,src:this.dye.write.texture},this.dye.read,rect);
      this.uniformBath=false;this.dirty=true;count++;draws+=2;scissored++;pixels+=area*2;
     }catch(e){
      console.warn('Fluid regional deposit fallback',e.message);q.dispose();this.runner=null;
      // A failed write has not changed the authoritative read texture.
     }
     if(this.runner===q){materialDrops.push({px,py,r,profile,previousRadius});continue;}
    }
    this.deposit(px,py,r,color,fromBase,profile,previousRadius,true);materialDrops.push({px,py,r,profile,previousRadius});count++;draws++;pixels+=full;
   }this.depositMaterialBatch(materialDrops);return {count,draws,scissored,pixels};
  });
 }
 get texture(){return this.dye.read.texture;}
 get active(){return this.seconds>0||this.waveSeconds>0;} noteToolContact(){this.contactAge=0;} setEdgeProtection(value){this.edgeProtection=value!==false;}
 get transportMode(){return this.flowMode==='pavel'||(this.flowMode==='auto'&&this.fast)?'pavel':'detail';}
 setFlowMode(value){this.flowMode=normalizeFlowMode(value);this.fast=false;this.slowFrames=0;}
 get waveTexture(){return this.wave.read.texture;}
 samplePigment(px,py){if(!Number.isFinite(px)||!Number.isFinite(py))return null;const x=Math.max(0,Math.min(this.w-1,Math.round(px))),y=this.h-1-Math.max(0,Math.min(this.h-1,Math.round(py)));const b=new Uint8Array(4);try{this.renderer.readRenderTargetPixels(this.dye.read,x,y,1,1,b);return '#'+Array.from(b.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('');}catch{return null;}}
 async sampleSurfaceHeight(px,py){if(typeof this.renderer.readRenderTargetPixelsAsync!=='function'||!Number.isFinite(px)||!Number.isFinite(py))return null;const x=Math.max(0,Math.min(this.gw-1,Math.round(px/Math.max(1,this.w-1)*(this.gw-1)))),y=Math.max(0,Math.min(this.gh-1,Math.round((1-py/Math.max(1,this.h-1))*(this.gh-1))));try{const b=new Uint16Array(4);await this.renderer.readRenderTargetPixelsAsync(this.wave.read,x,y,1,1,b);const h=THREE.DataUtils.fromHalfFloat(b[0]);return Number.isFinite(h)?h:null;}catch{return null;}}
 get backend(){return this.runner?'WebGL2 batch':'Three.js passes';}
 dispose(){this.runner?.dispose();this.runner=null;const all=[this.v.read,this.v.write,this.vForward,this.vBackward,this.pressure.read,this.pressure.write,this.curl,this.div,this.wave.read,this.wave.write,this.materialFilm.read,this.materialFilm.write,this.dye.read,this.dye.write,this.forward,this.backward,this.dropBase,...this.levels.flatMap(l=>[l.pressure.read,l.pressure.write,l.div,l.residual])];for(const t of new Set(all))t.dispose();this.uploadTexture.dispose();for(const m of this.materials.values())m.dispose();this.qMesh.geometry.dispose();this.qMesh.material?.dispose();}
 batch(fn){const q=this.runner;if(!q||q.active)return fn();q.begin();try{return fn();}finally{if(q.active)q.end();}}
 setBath(k,o){this.params=bathProperties(k,o);} setRegionalTheme(theme){this.regionalTheme=theme;const c=THEMES[theme]?.base??'#ece5d3';this.bathRGB.set(parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255);} motion(){return regionalPhysics(this.regionalTheme,surfaceMotion(this.params,this.mixAmount,this.physics));} setPhysics(v){this.physics=normalizePhysics(v);} setMix(v){this.mixAmount=Math.min(1,Math.max(0,Number(v)||0));}
 pass(name,fragment,values,dst){
  if(this.runner){try{this.runner.draw(name,fragment,{cell:this.cell,...values},dst);return;}catch(e){console.warn('Fast pass fallback',e.message);this.runner.dispose();this.runner=null;}}
  let mat=this.materials.get(name);if(!mat){const uniforms={cell:{value:this.cell}};for(const [k,v] of Object.entries(values))uniforms[k]={value:v};mat=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:fragment,uniforms,depthWrite:false,depthTest:false,toneMapped:false});this.materials.set(name,mat);}else for(const [k,v] of Object.entries(values))mat.uniforms[k].value=v;
  this.qMesh.material=mat;const old=this.renderer.getRenderTarget();this.renderer.setRenderTarget(dst);this.renderer.render(this.qScene,this.qCam);this.renderer.setRenderTarget(old);
 }
 clearHorizontalMotion(){this.batch(()=>{for(const t of [this.v.read,this.v.write,this.vForward,this.vBackward,this.pressure.read,this.pressure.write,this.curl,this.div])this.pass('zero',ZERO,{},t);});this.seconds=0;this.contactAge=null;}
 clearOpticalMotion(){this.batch(()=>{for(const t of [this.wave.read,this.wave.write])this.pass('zero',ZERO,{},t);});this.waveSeconds=0;}
 clearMotion(){this.batch(()=>{this.clearHorizontalMotion();this.clearOpticalMotion();});}
 upload(pixels,clear=false){this.uniformBath=uniformBathPixels(pixels);this.dropBaseUniform=false;this.uploadTexture.image.data.set(pixels);this.uploadTexture.needsUpdate=true;if(this.runner)this.renderer.initTexture(this.uploadTexture);if(clear){this.clearMotion();this.resetMaterial();}this.pass('copy',COPY,{src:this.uploadTexture},this.dye.read);this.dirty=false;}
 read(pixels){if(!this.dirty)return false;this.renderer.readRenderTargetPixels(this.dye.read,0,0,this.w,this.h,this.readback);const n=this.w*4;for(let y=0;y<this.h;y++)pixels.set(this.readback.subarray((this.h-y-1)*n,(this.h-y)*n),y*n);this.dirty=false;return true;}
 splat(px,py,dx,dy,radius,radial=0,swirl=0,contact=false){
  if(![px,py,dx,dy,radius].every(Number.isFinite))return;
  this.contactAge=null;radial=boundedImpulse(radial);swirl=boundedImpulse(swirl);
  return this.batch(()=>{const p=this.params,m=this.motion();const force=new THREE.Vector2(dx*this.gw/this.w*23*m.impulse,-dy*this.gh/this.h*23*m.impulse);force.clampLength(0,220);
  this.pass('splat',SPLAT,{src:this.v.read.texture,point:new THREE.Vector2(px/this.w,1-py/this.h),force,aspect:this.w/this.h,rad:Math.max(contact?.006:.013,radius/this.h),radial,swirl:swirl*m.impulse*filmTraits(this.physics).swirlGain},this.v.write);this.v.swap();const amp=waveImpulse(dx,dy,radius,this.h,radial,p.kitre,this.trayWaveGain??1,filmTraits(this.physics));this.pass('waveSplat',WAVE_SPLAT,{src:this.wave.read.texture,point:new THREE.Vector2(px/this.w,1-py/this.h),aspect:this.w/this.h,rad:Math.max(.014,radius/this.h*.55),amplitude:amp},this.wave.write);this.wave.swap();this.seconds=Math.max(this.seconds,m.settle);this.waveSeconds=Math.max(this.waveSeconds,opticalWaveLifetime(p.kitre,filmTraits(this.physics)));});
 }
 splatMany(list,contact=false){
  if(!Array.isArray(list)||!list.length)return {count:0,groups:0,draws:0};this.contactAge=null;
  const p=this.params,m=this.motion(),traits=filmTraits(this.physics);
  return this.batch(()=>{let count=0,groups=0;
   for(let offset=0;offset<list.length;offset+=MAX_SPLATS){
    const batch=packSplats(list,this.w,this.h,this.gw,this.gh,m,traits,p.kitre,this.trayWaveGain??1,offset);
    if(!batch.count)continue;
    if(batch.count===1&&list.length===1){const s=list[0];this.splat(s.px,s.py,s.dx,s.dy,s.radius,s.radial??0,s.swirl??0,contact);}
    else{
     const values={points:batch.points,effects:batch.effects,aspect:this.w/this.h,count:batch.count,minRad:contact?.006:.013};
     this.pass('splatMany',SPLAT_MANY,{src:this.v.read.texture,...values},this.v.write);this.v.swap();
     this.pass('waveSplatMany',WAVE_SPLAT_MANY,{src:this.wave.read.texture,...values},this.wave.write);this.wave.swap();
     this.seconds=Math.max(this.seconds,m.settle);this.waveSeconds=Math.max(this.waveSeconds,opticalWaveLifetime(p.kitre,filmTraits(this.physics)));
    }count+=batch.count;groups++;
   }return {count,groups,draws:groups*2};
  });
 }
 smooth(level,n){for(let i=0;i<n;i++){this.pass('jacobi',JACOBI,{cell:level.cell,pressure:level.pressure.read.texture,div:level.div.texture},level.pressure.write);level.pressure.swap();}}
 cycle(i,fast=false){const l=this.levels[i];const n=fast?2:3;if(i===this.levels.length-1){this.smooth(l,fast?12:20);return;}this.smooth(l,n);
  const c=this.levels[i+1];this.pass('residual',RESIDUAL,{cell:l.cell,pressure:l.pressure.read.texture,div:l.div.texture},l.residual);
  this.pass('restrict',RESTRICT,{src:l.residual.texture,fineCell:l.cell},c.div);this.pass('zero',ZERO,{},c.pressure.read);
  this.cycle(i+1,fast);
  this.pass('prolong',PROLONG,{fine:l.pressure.read.texture,coarse:c.pressure.read.texture,coarseCell:c.cell},l.pressure.write);l.pressure.swap();this.smooth(l,n);
 }
 project(fast=false){return this.batch(()=>{const passes=!fast&&this.steps%12===0?2:1;for(let i=0;i<passes;i++){this.pass('div',DIV,{src:this.v.read.texture},this.div);this.pass('zero',ZERO,{},this.pressure.read);this.cycle(0,fast);if(!fast&&i===0)this.cycle(0,false);
  this.pass('grad',GRAD,{pressure:this.pressure.read.texture,src:this.v.read.texture},this.v.write);this.v.swap();}});
 }
 advanceWave(dt){const p=waveParameters(this.gw,this.gh,this.trayScale??1,this.params.kitre,filmTraits(this.physics),dt);for(let i=0;i<p.substeps;i++){this.pass('waveStep',WAVE_STEP,{src:this.wave.read.texture,dt:p.dt,coeffX:p.coeffX,coeffY:p.coeffY,damping:p.damping},this.wave.write);this.wave.swap();}return p;}
 step(dt,observedDt=dt){if(!this.active)return false;return this.batch(()=>{this.slowFrames=Math.max(0,Math.min(10,this.slowFrames+(observedDt>.026?1:-1)));if(this.slowFrames>=5)this.fast=true;else if(this.slowFrames<=1)this.fast=false;dt=Math.min(.05,Math.max(.009,dt));const p=this.params,m=this.motion();if(this.waveSeconds>0){this.advanceWave(dt);this.waveSeconds-=dt;if(this.waveSeconds<=0)this.clearOpticalMotion();}if(this.seconds<=0)return true;this.seconds-=dt;const life=Math.max(0,Math.min(1,this.seconds/m.settle));if(this.contactAge!==null)this.contactAge+=dt;const decay=m.damping+3.8*(1-life)*(1-life)+contactTailDecay(p.kitre,this.physics,this.contactAge);
  const vis=Math.min(.29,m.visc*dt*30),vel={flow:this.v.read.texture,src:this.v.read.texture,srcCell:this.cell,dt,damp:1,mobility:1};
  if(this.transportMode==='pavel')this.pass('pavelVelocity',PAVEL_TRANSPORT,{...vel,dissipation:decay},this.v.write);
  else{this.pass('advect',ADVECT,vel,this.vForward);this.pass('advect',ADVECT,{...vel,src:this.vForward.texture,dt:-dt},this.vBackward);this.pass('correct',CORRECT,{flow:this.v.read.texture,original:this.v.read.texture,forwardTex:this.vForward.texture,backwardTex:this.vBackward.texture,dyeCell:this.cell,dt,mobility:1,damp:Math.exp(-decay*dt)},this.v.write);}this.v.swap();
  this.pass('diffuse',DIFFUSE,{src:this.v.read.texture,film:this.materialFilm.read.texture,smoothness:vis,dt,stress:this.materialStressActive?28+35*this.params.od:0},this.v.write);this.v.swap();
  this.pass('curl',CURL,{src:this.v.read.texture},this.curl);this.pass('vortex',VORTEX,{src:this.v.read.texture,curl:this.curl.texture,dt,strength:m.vorticity*(.30+.70*life)*contactVorticityScale(p.kitre,this.physics,this.contactAge)},this.v.write);this.v.swap();const adapt=this.flowMode==='auto'&&this.fast;if(!adapt||this.steps%2===0)this.project(adapt);
  if(this.materialActive&&this.steps%2===0){this.pass('materialAdvect',MATERIAL_ADVECT,{src:this.materialFilm.read.texture,flow:this.v.read.texture,dt:dt*2,mobility:m.mobility},this.materialFilm.write);this.materialFilm.swap();const substeps=massTransportSubsteps(dt*2,m.mobility),massDt=dt*2*m.mobility/substeps;for(let j=0;j<substeps;j++){this.pass('massFlux',MASS_FLUX,{src:this.materialFilm.read.texture,flow:this.v.read.texture,dt:massDt},this.materialFilm.write);this.materialFilm.swap();}}
  const values={flow:this.v.read.texture,src:this.dye.read.texture,srcCell:this.dyeCell,dt,damp:1,mobility:m.mobility};
  if(this.transportMode==='pavel'){this.pass('pavelPigment',PAVEL_PIGMENT_TRANSPORT,{...values,dissipation:0},this.dye.write);}else{this.pass('advect',ADVECT,values,this.forward);this.pass('advect',ADVECT,{...values,src:this.forward.texture,dt:-dt},this.backward);
  this.pass('correct',CORRECT,{flow:this.v.read.texture,original:this.dye.read.texture,forwardTex:this.forward.texture,backwardTex:this.backward.texture,dyeCell:this.dyeCell,dt,mobility:m.mobility,damp:1},this.dye.write);}this.dye.swap();if(this.mixAmount>.015&&this.steps%2===0){this.pass('dyeMix',DYE_MIX,{src:this.dye.read.texture,flow:this.v.read.texture,materialField:this.materialFilm.read.texture,dyeCell:this.dyeCell,amount:this.mixAmount,bathRGB:this.bathRGB,edgeProtection:this.edgeProtection?1:0},this.dye.write);this.dye.swap();}this.dirty=true;this.steps++;if(this.seconds<=0)this.clearHorizontalMotion();return true;});
 }
 // Isolated diagnostic: synchronized GPU work, not inferred frames/sec.
 // Compare identical fixed 19-tooth rake + ordered dye drops, then restore
 // the provided artwork and an idle bath. Call only from explicit QA.
 compareBatch(pixels){
  const gl=this.renderer.getContext(),scale=this.h/640,teeth=Array.from({length:19},(_,i)=>{
   const offset=(i-9)*9*scale,ang=.71;
   return {px:this.w*.53+offset*Math.cos(ang),py:this.h*.48+offset*Math.sin(ang),dx:13*scale,dy:-7*scale,radius:8*scale,radial:0,swirl:0};
  }),drops=Array.from({length:12},(_,i)=>({px:(i<2?18:this.w*.48+(i%4-1.5)*20*scale),py:this.h*.43+(Math.floor(i/4)-1)*22*scale,r:8.4*scale+(i%3)*2*scale,color:i%3===0?'#244eb5':i%3===1?'#ce392c':'#447d42',profile:{opacity:.88,affinity:.7,softness:.27}}));
  const repeats=10,brushRepeats=6,out={};
  // Read real target pixels inside each timing interval. On some ANGLE
  // drivers gl.finish alone can be dominated by command submission; explicit
  // framebuffer readback is an observable synchronization point. The reported
  // milliseconds are wall-clock per sample, including amortized readback cost.
  const syncHalf=new Uint16Array(4),syncVelocity=this.v.read.texture.type===THREE.FloatType?new Float32Array(4):syncHalf,syncDye=new Uint8Array(4);
  const syncRake=()=>{this.renderer.readRenderTargetPixels(this.v.read,Math.floor(this.gw*.53),Math.floor(this.gh*.52),1,1,syncVelocity);this.renderer.readRenderTargetPixels(this.wave.read,Math.floor(this.gw*.53),Math.floor(this.gh*.52),1,1,syncHalf);gl.finish();};
  const syncBrush=()=>{this.renderer.readRenderTargetPixels(this.dye.read,Math.floor(this.w*.48),Math.floor(this.h*.57),1,1,syncDye);gl.finish();};
  const grab=t=>{const b=t.texture.type===THREE.FloatType?new Float32Array(this.gw*this.gh*4):new Uint16Array(this.gw*this.gh*4);this.renderer.readRenderTargetPixels(t,0,0,this.gw,this.gh,b);return b;};
  const delta=(a,b)=>{let e=0,n=0,max=0,finite=true;for(let i=0;i<a.length;i+=4)for(let j=0;j<2;j++){const x=a instanceof Float32Array?a[i+j]:THREE.DataUtils.fromHalfFloat(a[i+j]),y=b instanceof Float32Array?b[i+j]:THREE.DataUtils.fromHalfFloat(b[i+j]);if(!Number.isFinite(x)||!Number.isFinite(y)){finite=false;continue;}const d=Math.abs(x-y);e+=d*d;n+=x*x;max=Math.max(max,d);}return {relativeRms:Math.sqrt(e/Math.max(n,1e-12)),maxAbs:max,finite};};
  const paintDelta=(a,b)=>{let e=0,n=0,max=0,changedPixels=0,alphaOK=true;for(let i=0;i<a.length;i+=4){let changed=false;for(let j=0;j<3;j++){const d=Math.abs(a[i+j]-b[i+j]);e+=d;n++;max=Math.max(max,d);changed||=d>2;}if(changed)changedPixels++;if(a[i+3]!==b[i+3]||b[i+3]!==255)alphaOK=false;}return {meanAbs:e/n,maxAbs:max,changedPixels,alphaOK};};
  const sequentialSplat=()=>this.batch(()=>{for(const a of teeth)this.splat(a.px,a.py,a.dx,a.dy,a.radius,a.radial,a.swirl);return {count:teeth.length,draws:teeth.length*2};});
  const batchedSplat=()=>this.splatMany(teeth);
  const sequentialDeposit=()=>this.batch(()=>{for(const d of drops)this.deposit(d.px,d.py,d.r,d.color,false,d.profile);return {count:drops.length,draws:drops.length,scissored:0,pixels:drops.length*this.w*this.h};});
  const batchedDeposit=()=>this.depositMany(drops);
  const rakeRun=fn=>{this.clearMotion();fn();syncRake();this.clearMotion();syncRake();const start=performance.now();let labels;for(let i=0;i<repeats;i++)labels=fn();syncRake();const ms=(performance.now()-start)/repeats;return {...labels,ms,timedRepetitions:repeats,timer:'wall-clock + target readback',velocity:grab(this.v.read),wave:grab(this.wave.read)};};
  const brushRun=fn=>{this.upload(pixels,true);fn();syncBrush();this.upload(pixels,true);syncBrush();const start=performance.now();let labels;for(let i=0;i<brushRepeats;i++)labels=fn();syncBrush();const ms=(performance.now()-start)/brushRepeats,image=new Uint8ClampedArray(pixels.length);this.read(image);return {...labels,ms,timedRepetitions:brushRepeats,timer:'wall-clock + target readback',image,material:grab(this.materialFilm.read)};};
  try{
   const old=rakeRun(sequentialSplat),newer=rakeRun(batchedSplat);
   const {velocity:v0,wave:w0,...s0}=old,{velocity:v1,wave:w1,...s1}=newer;
   const vd=delta(v0,v1),wd=delta(w0,w1);
   out.rake={sequential:s0,batched:s1,velocity:vd,wave:wd,speedup:s0.ms/Math.max(.0001,s1.ms),pass:s1.count===19&&s1.draws===2&&vd.finite&&wd.finite&&vd.relativeRms<.025&&wd.relativeRms<.025};
   const b0=brushRun(sequentialDeposit),b1=brushRun(batchedDeposit),{image:a,material:m0,...p0}=b0,{image:b,material:m1,...p1}=b1,diff=paintDelta(a,b),fieldDiff=delta(m0,m1);
   out.brush={sequential:p0,batched:p1,quality:diff,materialField:fieldDiff,materialPasses:{sequential:drops.length,batched:drops.length},speedup:p0.ms/Math.max(.0001,p1.ms),pixelRatio:p1.pixels/p0.pixels,pass:p1.count===drops.length&&fieldDiff.finite&&fieldDiff.relativeRms<.025&&diff.alphaOK&&diff.meanAbs<.08&&diff.changedPixels<this.w*this.h*.004};
   return {...out,backend:this.backend,pass:out.rake.pass&&out.brush.pass};
  }catch(e){return {...out,pass:false,reason:String(e)};}finally{this.upload(pixels,true);}
 }
 compareDispersion(pixels){
  const savedMix=this.mixAmount,base=new Uint8ClampedArray(pixels.length),bath='#ece5d3',x=this.w*.5,y=this.h*.5,r=this.h*.08;
  const material=()=>{const b=new Float32Array(this.gw*this.gh*4);this.renderer.readRenderTargetPixels(this.materialFilm.read,0,0,this.gw,this.gh,b);let mass=0,coverage=0,finite=true;for(let i=0;i<b.length;i+=4){mass+=b[i+3];coverage+=b[i+2];finite&&=Number.isFinite(b[i+3])&&b[i+3]>=0;}return {mass:mass/(this.gw*this.gh),coverage:coverage/(this.gw*this.gh),finite};};
  const centerField=()=>{const c=new Float32Array(4);this.renderer.readRenderTargetPixels(this.materialFilm.read,Math.floor(this.gw*.5),Math.floor(this.gh*.5),1,1,c);return {coverage:c[2],mass:c[3]};};
  try{
   for(let i=0;i<base.length;i+=4){base[i]=236;base[i+1]=229;base[i+2]=211;base[i+3]=255;}
   this.setMix(0);this.upload(base,true);this.deposit(x,y,r,'#c12837');const before=material(),beforeOuter=this.samplePigment(x+r*1.22,y),beforeCenter=this.samplePigment(x,y);
   this.disperse(x,y,r*.5,bath,0);const stage=material(),stageCenter=this.samplePigment(x,y);this.disperse(x,y,r,bath,r*.5);const after=material(),field=centerField(),center=this.samplePigment(x,y),outer=this.samplePigment(x+r*1.22,y);
   const massDrift=before.mass>0?Math.abs(after.mass-before.mass)/before.mass:Infinity;
   return {pass:before.finite&&after.finite&&before.mass>0&&massDrift<.06&&stageCenter===bath&&center===bath&&field.coverage<.01&&field.mass<.01&&beforeOuter===bath&&outer!==bath&&beforeCenter!==bath,before,stage,after,massDrift,center,stageCenter,outer,beforeOuter,field};
  }catch(e){return {pass:false,error:String(e)};}finally{this.setMix(savedMix);this.upload(pixels,true);}
 }
 compareTransport(pixels){
 const previous=this.flowMode,gl=this.renderer.getContext();const results={};let images={};
 try{
  for(const mode of ['detail','pavel']){
   this.setFlowMode(mode);this.steps=0;this.fast=false;this.slowFrames=0;this.upload(pixels,true);
   this.splat(this.w*.47,this.h*.43,26*this.w/960,18*this.h/640,45*this.h/640,0,0);
   for(let i=0;i<3;i++)this.step(1/60,1/60);gl.finish();
   const start=performance.now();for(let i=0;i<12;i++)this.step(1/60,1/60);gl.finish();
   const ms=(performance.now()-start)/12,flowDivergence=this.rms(),out=new Uint8ClampedArray(pixels.length);
   this.read(out);let changed=0,alphaOK=true;for(let i=0;i<out.length;i+=4){if(out[i+3]!==255)alphaOK=false;if(Math.abs(out[i]-pixels[i])+Math.abs(out[i+1]-pixels[i+1])+Math.abs(out[i+2]-pixels[i+2])>2)changed++;}
   results[mode]={ms,flowDivergence,changedPixels:changed,alphaOK,pass:Number.isFinite(flowDivergence)&&changed>0&&alphaOK};images[mode]=out;
  }
  let mean=0;for(let i=0;i<pixels.length;i+=4)mean+=Math.abs(images.detail[i]-images.pavel[i])+Math.abs(images.detail[i+1]-images.pavel[i+1])+Math.abs(images.detail[i+2]-images.pavel[i+2]);
  results.meanRGBDifference=mean/(pixels.length/4*3);results.pass=results.detail.pass&&results.pavel.pass;
 }catch(e){results.pass=false;results.error=String(e);}
 finally{this.setFlowMode(previous);this.steps=0;this.fast=false;this.slowFrames=0;this.upload(pixels,true);}
 return results;
 }
 compareMix(pixels){const previous=this.mixAmount,out={};try{for(const amount of [0,1]){this.setMix(amount);this.upload(pixels,true);const x=this.w*.5,y=this.h*.5,r=this.h*.115;this.deposit(x-r*.31,y,r,'#e64535',false,{});this.deposit(x+r*.15,y,r,'#214be0',false,{});let buf=new Uint8ClampedArray(pixels.length);this.read(buf);const i=(Math.round(y)*this.w+Math.round(x))*4;const overlap=Array.from(buf.slice(i,i+4));this.splat(x,y,22*this.w/960,10*this.h/640,r,18,42);for(let k=0;k<8;k++)this.step(1/60);this.read(buf);let alpha=true,changed=0;for(let k=0;k<buf.length;k+=4){if(buf[k+3]!==255)alpha=false;if(Math.abs(buf[k]-pixels[k])+Math.abs(buf[k+1]-pixels[k+1])+Math.abs(buf[k+2]-pixels[k+2])>3)changed++;}out[amount===0?'separate':'blend']={overlap,alpha,changed};}
 const a=out.separate,b=out.blend;const diff=a.overlap.slice(0,3).reduce((sum,v,i)=>sum+Math.abs(v-b.overlap[i]),0);return {...out,overlapRGBDifference:diff,pass:diff>12&&a.alpha&&b.alpha&&a.changed>0&&b.changed>0};}catch(e){return {pass:false,error:String(e)}}finally{this.setMix(previous);this.upload(pixels,true);}}
 comparePhysics(pixels){const saved=this.physics,amount=this.mixAmount,mode=this.flowMode,out={};try{this.setMix(.5);this.setFlowMode('detail');for(const key of ['traditional','free']){this.setPhysics(PHYSICS_PRESETS[key]);this.upload(pixels,true);this.splat(this.w*.49,this.h*.48,55*this.w/960,20*this.h/640,70*this.h/640,0,45);for(let i=0;i<42;i++)this.step(1/60,1/60);out[key]={motion:this.motionStats(),wave:this.validateWave().peak,spread:filmTraits(this.physics).spread};}return {...out,pass:out.free.motion.rms>out.traditional.motion.rms*1.10&&out.free.wave>out.traditional.wave*1.1&&out.free.spread>out.traditional.spread};}catch(e){return {pass:false,reason:String(e)};}finally{this.setPhysics(saved);this.setMix(amount);this.setFlowMode(mode);this.steps=0;this.upload(pixels,true);}}
 motionStats(){const b=this.v.read.texture.type===THREE.FloatType?new Float32Array(this.gw*this.gh*4):new Uint16Array(this.gw*this.gh*4);this.renderer.readRenderTargetPixels(this.v.read,0,0,this.gw,this.gh,b);let sum=0,peak=0;for(let i=0;i<b.length;i+=4){const speed=b instanceof Float32Array?Math.hypot(b[i],b[i+1]):Math.hypot(THREE.DataUtils.fromHalfFloat(b[i]),THREE.DataUtils.fromHalfFloat(b[i+1]));if(!Number.isFinite(speed))return {rms:Infinity,peak:Infinity};sum+=speed*speed;peak=Math.max(peak,speed);}return {rms:Math.sqrt(sum/(b.length/4)),peak};}
 // Explicit P0 classical fixture. Distinct from free-flow smoke: no new force
 // during the one-second rest, and pigment readback precedes optical render.
 compareClassicalSettlement(pixels){
  const saved={mode:this.flowMode,mix:this.mixAmount,physics:this.physics},base=new Uint8ClampedArray(pixels.length),before=new Uint8ClampedArray(pixels.length),after=new Uint8ClampedArray(pixels.length);
  try{
   for(let i=0;i<base.length;i+=4){base[i]=240;base[i+1]=237;base[i+2]=227;base[i+3]=255;}
   this.setFlowMode('detail');this.setPhysics(PHYSICS_PRESETS.traditional);this.setMix(.12);this.upload(base,true);
   const x=this.w*.5,y=this.h*.5,r=this.h*.13;this.deposit(x-r*.55,y,r,'#b7463d');this.deposit(x+r*.55,y,r,'#315a81');this.dirty=true;this.read(before);
   this.splat(x,y,20*this.w/960,4*this.h/640,r*.9,0,0);
   for(let i=0;i<6;i++)this.step(1/60,1/60);const early=this.motionStats();
   for(let i=0;i<60;i++)this.step(1/60,1/60);const late=this.motionStats();this.dirty=true;this.read(after);
   let changed=0;for(let i=0;i<before.length;i+=4)if(Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])>12)changed++;
   const ratio=early.rms>0?late.rms/early.rms:Infinity;
   return {pass:early.rms>.1&&ratio<=.1&&changed>this.w*this.h*.001,early,late,ratio,changed,target:.1};
  }catch(e){return {pass:false,error:String(e)};}finally{this.setFlowMode(saved.mode);this.setMix(saved.mix);this.setPhysics(saved.physics);this.steps=0;this.upload(pixels,true);}
 }
 compareFilmDynamics(pixels){const previousMode=this.flowMode,previousMix=this.mixAmount,previousPhysics=this.physics;const cx=this.w*.5,cy=this.h*.5,r=this.h*.12,base=new Uint8ClampedArray(pixels.length),small=new Uint8ClampedArray(pixels.length),grown=new Uint8ClampedArray(pixels.length),after=new Uint8ClampedArray(pixels.length);
  const countRed=a=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]-a[i+2]>65&&a[i]-a[i+1]>55)n++;return n;};
  const diff=(a,b)=>{let changed=0,alpha=true;for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)changed++;if(b[i+3]!==255)alpha=false;}return {changed,alpha};};
  try{for(let i=0;i<base.length;i+=4){base[i]=240;base[i+1]=237;base[i+2]=227;base[i+3]=255;}this.setFlowMode('detail');this.setMix(.0);this.upload(base,true);this.deposit(cx,cy,r*.24,'#c12837');this.read(small);for(let k=1;k<=8;k++)this.deposit(cx,cy,r*(.24+.76*k/8),'#c12837',false,{},r*(.24+.76*(k-1)/8));this.read(grown);
   const initialRed=countRed(small),grownRed=countRed(grown),farUnchanged=base.slice(0,4).every((x,i)=>x===grown[i])&&base.slice(-4).every((x,i)=>x===grown[grown.length-4+i]);
   this.setPhysics(PHYSICS_PRESETS.free);this.setMix(.8);this.deposit(cx+r*.86,cy-r*.4,r*.92,'#2355a9');this.splat(cx,cy,76*this.w/960,24*this.h/640,r*1.3,0,58);
   for(let i=0;i<24;i++)this.step(1/60,1/60);this.read(grown);const early=this.motionStats();
   for(let i=0;i<72;i++)this.step(1/60,1/60);this.read(after);const late=this.motionStats(),pigment=diff(grown,after);
   const pass=initialRed>0&&grownRed>initialRed*8&&farUnchanged&&early.rms>0&&late.rms>early.rms*.06&&late.rms<early.rms*.95&&pigment.changed>this.w*this.h*.003&&pigment.alpha;
   return {pass,initialRed,grownRed,farUnchanged,early,late,remainingRatio:late.rms/early.rms,changedAfterRelease:pigment.changed,alpha:pigment.alpha};
  }catch(e){return {pass:false,error:String(e)};}finally{this.setFlowMode(previousMode);this.setMix(previousMix);this.setPhysics(previousPhysics);this.steps=0;this.upload(pixels,true);}
 }
 waveFieldStats(){const b=new Uint16Array(this.gw*this.gh*4);this.renderer.readRenderTargetPixels(this.wave.read,0,0,this.gw,this.gh,b);let peak=0,energy=0,moment=0,far=0;const scale=this.trayScale??1;for(let y=0;y<this.gh;y++)for(let x=0;x<this.gw;x++){const a=THREE.DataUtils.fromHalfFloat(b[(y*this.gw+x)*4]);if(!Number.isFinite(a))return {finite:false};const r=Math.hypot((x+.5-this.gw/2)*TRAY_WORLD.width*scale/this.gw,(y+.5-this.gh/2)*TRAY_WORLD.depth*scale/this.gh),e=a*a;peak=Math.max(peak,Math.abs(a));energy+=e;moment+=e*r;if(r>.55)far+=e;}return {finite:true,peak,rms:Math.sqrt(energy/(this.gw*this.gh)),radius:moment/Math.max(energy,1e-12),farFraction:far/Math.max(energy,1e-12)};}
 compareWavePropagation(){try{this.clearMotion();this.splat(this.w*.5,this.h*.5,0,0,17*this.h/640,25,0);for(let i=0;i<6;i++)this.advanceWave(1/60);const early=this.waveFieldStats();for(let i=0;i<36;i++)this.advanceWave(1/60);const late=this.waveFieldStats();for(let i=0;i<90;i++)this.advanceWave(1/60);const quiet=this.waveFieldStats();const pass=early.finite&&late.finite&&quiet.finite&&early.peak>0&&late.radius>early.radius*1.6&&late.farFraction>early.farFraction+.1&&quiet.rms<late.rms&&Math.max(early.peak,late.peak,quiet.peak)<=WAVE_LIMIT+.001;return {pass,early,late,quiet};}catch(e){return {pass:false,reason:String(e)};}finally{this.clearMotion();}}
 validateWave(){try{this.clearMotion();this.splat(this.w*.5,this.h*.5,0,0,44*this.h/640,40,0);this.advanceWave(1/60);const b=new Uint16Array(this.gw*this.gh*4);this.renderer.readRenderTargetPixels(this.wave.read,0,0,this.gw,this.gh,b);let peak=0;for(let i=0;i<b.length;i+=4)peak=Math.max(peak,Math.abs(THREE.DataUtils.fromHalfFloat(b[i])));return {peak,pass:Number.isFinite(peak)&&peak>.00001&&peak<WAVE_LIMIT+.001};}catch(e){return {pass:false,reason:e.message};}finally{this.clearMotion();}}
 benchmark(pixels){const previousMode=this.flowMode;this.setFlowMode('detail');const fast=this.runner,gl=this.renderer.getContext();const run=(backend)=>{this.runner=backend;this.slowFrames=0;this.fast=false;this.steps=0;this.upload(pixels,true);this.splat(this.w*.47,this.h*.43,20*this.w/960,15*this.h/640,45*this.h/640,0,0);for(let i=0;i<2;i++)this.step(.033);gl.finish();const start=performance.now();for(let i=0;i<8;i++)this.step(.033);gl.finish();return (performance.now()-start)/8;};let original=null,batched=null;try{if(fast){original=run(null);batched=run(fast);if(this.runner!==fast)batched=null;}}catch(e){console.info('Fluid bench unavailable',e.message);batched=null;}finally{if(fast&&batched!==null)this.runner=fast;else if(!batched)this.runner=null;this.steps=0;this.slowFrames=0;this.fast=false;this.upload(pixels,true);this.setFlowMode(previousMode);}return {threeMs:original,batchedMs:batched,speedup:original&&batched?original/batched:null,frameBudgetMs:33.3};}
 rms(){this.pass('div',DIV,{src:this.v.read.texture},this.div);const b=new Uint16Array(this.gw*this.gh*4);this.renderer.readRenderTargetPixels(this.div,0,0,this.gw,this.gh,b);let sq=0;for(let i=0;i<b.length;i+=4){const x=THREE.DataUtils.fromHalfFloat(b[i]);if(!Number.isFinite(x))return Infinity;sq+=x*x;}return Math.sqrt(sq/(b.length/4));}
 validateProjection(){try{this.splat(this.w*.47,this.h*.43,20*this.w/960,15*this.h/640,45*this.h/640,0,0);const before=this.rms();this.project();const after=this.rms();return {before,after,reduction:before>0?1-after/before:0,pass:Number.isFinite(after)&&before>0&&after<before};}catch(e){return {pass:false,reason:'GPU readback diagnostics unavailable: '+e.message};}}
}
