import {boundedRadialInverse,trayRayBoundary} from './finite-film.js';

// Geometry helper for the artistic soap tool. No chemical simulation or
// measured surfactant constants are implied.
export function dispersionGeometry(px,py,r,w,h,previousRadius=0){
 if(![px,py,r,w,h,previousRadius].every(Number.isFinite)||w<=0||h<=0||px<0||px>=w||py<0||py>=h||r<=0||previousRadius<0)return null;
 const limit=Math.hypot(w,h),radius=Math.min(r,limit),previous=Math.min(previousRadius,radius);
 if(radius<=previous+1e-8)return null;
 return {x:px/w,y:1-py/h,aspect:w/h,rad:radius/h,previousRad:previous/h,seed:px*.0205+py*.0185};
}
export function soapInverse(x,y,dx,dy,aspect,radius,previous=0,seed=0){
 const d=Math.hypot(dx,dy),a=d>1e-8?Math.atan2(dy,dx):0;
 const boundary=trayRayBoundary(x,y,d>1e-8?dx:1,d>1e-8?dy:0,aspect);
 const scallop=1+.035*Math.sin(a*3+seed)+.022*Math.sin(a*7-seed)+.009*Math.sin(a*17+seed);
 const map=boundedRadialInverse(d,radius*scallop,previous*scallop,boundary,radius);
 return {...map,clear:map.radius>1e-9&&map.previous<=1e-9&&d<=map.radius};
}
export const SOAP_DISPERSION_GLSL=`uniform sampler2D src;uniform vec2 point,srcCell;uniform vec3 bath;uniform float aspect,rad,previousRad,seed,materialPass;
void main(){
 vec2 delta=(uv0-point)*vec2(aspect,1.);float dist=length(delta);vec4 map=filmRadial(delta,point,aspect,rad,previousRad,seed);
 if(map.x<=1e-8){gl_FragColor=texture2D(src,uv0);return;}
 // A new soap footprint is bare bath, not a new background-coloured pigment.
 if(dist<=map.x&&map.y<=1e-8){gl_FragColor=materialPass>.5?vec4(0.):vec4(bath,1.);return;}
 // Both channels sample exactly the same finite radial inverse. Progressive
 // growth also moves whatever actual film has entered the old footprint.
 vec2 source=point+(delta/vec2(aspect,1.))*(map.z/max(dist,1e-8));
 vec4 film=bl(src,source,srcCell);
 if(materialPass>.5){gl_FragColor=vec4(film.rgb,max(0.,film.a*map.w));}
 else{gl_FragColor=vec4(film.rgb,1.);}
}`;
