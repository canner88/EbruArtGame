// Finite tray analogue of the analytic radial marbling map. The ray ends
// at the physical rectangular wall, so source distance never wraps or
// leaves the tray. A 2% strip remains to compress old pigment near the wall.
// This is a bounded artistic contact model, not measured capillary chemistry.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function trayRayBoundary(x,y,dx,dy,aspect){
 const norm=Math.hypot(dx,dy);
 if(![x,y,dx,dy,aspect].every(Number.isFinite)||aspect<=0||!norm||x<0||x>1||y<0||y>1)throw RangeError('invalid ray');
 const u=dx/norm/aspect,v=dy/norm;
 const bx=u===0?Infinity:(u>0?(1-x)/u:x/-u),by=v===0?Infinity:(v>0?(1-y)/v:y/-v);
 return Math.max(0,Math.min(bx,by));
}
export function displacementReach(normalizedRadius){
 const t=clamp((normalizedRadius-.01)/.014);
 return 5+8*t*t*(3-2*t);
}
export function boundedRadialInverse(distance,newRadius,oldRadius,boundary,normalizedRadius=newRadius){
 if(![distance,newRadius,oldRadius,boundary].every(Number.isFinite)||distance<0||newRadius<0||oldRadius<0||oldRadius>newRadius||boundary<0)throw RangeError('invalid radial map');
 const radius=Math.min(newRadius,.98*boundary),previous=Math.min(oldRadius,radius);
 if(radius<=1e-9)return {radius,previous,source:distance,jacobian:1};
 if(distance<=radius){const ratio=previous/radius;return {radius,previous,source:distance*ratio,jacobian:ratio*ratio};}
 // Keep interior displacement area-preserving. Compress only in the outer annulus.
 const end=Math.min(displacementReach(normalizedRadius)*radius,boundary),start=radius+.68*clamp((boundary/radius-4)/4)*(end-radius);
 if(distance>=end||end<=radius)return {radius,previous,source:distance,jacobian:1};
 const u=clamp((distance-start)/(end-start)),w=1-u*u*(3-2*u),area=radius*radius-previous*previous;
 return {radius,previous,source:Math.sqrt(Math.max(0,distance*distance-area*w)),jacobian:1+area*6*u*(1-u)/(2*distance*(end-start))};
}
// Both pigment and material shaders use these identical ray equations.
// xy point is unit UV, delta is scaled in vertical physical units.
export const RADIAL_FILM_GLSL=`
vec4 filmRadial(vec2 delta,vec2 point,float aspect,float rad,float previousRad,float seed){
 float d=length(delta);vec2 direction=d>1e-8?delta/d:vec2(1.,0.);
 vec2 uvdir=direction/vec2(aspect,1.);
 float bx=abs(uvdir.x)<1e-7?1e6:(uvdir.x>0.?(1.-point.x)/uvdir.x:point.x/(-uvdir.x));
 float by=abs(uvdir.y)<1e-7?1e6:(uvdir.y>0.?(1.-point.y)/uvdir.y:point.y/(-uvdir.y));
 float boundary=max(0.,min(bx,by)),angle=d>1e-8?atan(delta.y,delta.x):0.;
 float scallop=1.+.035*sin(angle*3.+seed)+.022*sin(angle*7.-seed)+.009*sin(angle*17.+seed);
 float radius=min(rad*scallop,.98*boundary),oldRadius=min(previousRad*scallop,radius);
 if(radius<=1e-8)return vec4(radius,oldRadius,d,1.);
 if(d<=radius){float q=oldRadius/radius;return vec4(radius,oldRadius,d*q,q*q);}
 float reach=mix(5.,13.,smoothstep(.01,.024,rad));
 float end=min(reach*radius,boundary),start=radius+.68*clamp((boundary/radius-4.)/4.,0.,1.)*(end-radius);
 if(d>=end||end<=radius)return vec4(radius,oldRadius,d,1.);
 float u=clamp((d-start)/(end-start),0.,1.),area=radius*radius-oldRadius*oldRadius;
 float w=1.-u*u*(3.-2.*u),source=sqrt(max(0.,d*d-area*w));
 float jac=1.+area*6.*u*(1.-u)/(2.*d*(end-start));
 return vec4(radius,oldRadius,source,jac);
}`;

// Polar quadrature for clipped, scalloped fresh footprint in height units.
// This lets initial film thickness carry the declared final-radius volume.
export function finiteDiskArea(radius,x,y,aspect,seed=0){
 if(![radius,x,y,aspect,seed].every(Number.isFinite)||radius<=0||aspect<=0)return 0;
 const steps=128;let sum=0;
 for(let i=0;i<steps;i++){const a=(i+.5)*2*Math.PI/steps,s=1+.035*Math.sin(a*3+seed)+.022*Math.sin(a*7-seed)+.009*Math.sin(a*17+seed);const limit=trayRayBoundary(x,y,Math.cos(a),Math.sin(a),aspect);const r=Math.min(radius*s,.98*limit);sum+=r*r;}
 return Math.PI*sum/steps;
}
