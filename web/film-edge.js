// Coverage of a subpixel interface should be centered on the geometric
// boundary (rather than fading only inside it). This is raster sampling;
// the bath, pressure solve, declared pigment load and mass field do not change.
export function edgeCoverage(distance,radius,halfWidth){
 if(![distance,radius,halfWidth].every(Number.isFinite)||distance<0||radius<0||halfWidth<=0)throw RangeError('invalid edge coverage');
 const t=Math.max(0,Math.min(1,.5+(radius-distance)/(2*halfWidth)));
 return t*t*(3-2*t);
}
export const CENTERED_EDGE_GLSL=`float filmEdgeCoverage(float distance,float radius,float h){
 return smoothstep(-h,h,radius-distance);
}`;
// The clear-film rendering optimization must not apply over existing artwork.
// Check all uploaded pixels; never infer emptiness from an RGB probe or QA flag.
export function uniformBathPixels(pixels){
 if(!pixels||pixels.length<4||pixels.length%4!==0)return false;
 for(let i=4;i<pixels.length;i+=4)
  if(pixels[i]!==pixels[0]||pixels[i+1]!==pixels[1]||pixels[i+2]!==pixels[2]||pixels[i+3]!==pixels[3])return false;
 return pixels[3]===255;
}