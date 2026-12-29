// Continuous wet flat-brush contact. Distances use the caller's pixel scale.
// The local X axis of the 3D brush aligns with (cos(angle),sin(angle)).
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finitePoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
export const BROAD_DABS_PER_ROW=5;
export const BROAD_MAX_DABS=48;
export function broadHalfWidth(radius,pressure=.6){
 return Math.max(0,Number.isFinite(radius)?radius:0)*(.70+.50*clamp(Number.isFinite(pressure)?pressure:.6,0,1));
}
export function sampleBroadBrush({point,previous=null,radius,pressure=.6,angle=0,carry=0,color,width=Infinity,height=Infinity,maxDisks=BROAD_MAX_DABS}={}){
 const half=broadHalfWidth(radius,pressure),r=half*.31,spacing=r*.95;
 const result={deposits:[],carry:0,spacing,bandWidth:half*2,truncated:false,rows:0};
 if(!finitePoint(point)||!(r>0)||!Number.isFinite(r))return result;
 const continuous=finitePoint(previous),dx=continuous?point.x-previous.x:0,dy=continuous?point.y-previous.y:0,distance=Math.hypot(dx,dy);
 if(!Number.isFinite(distance))return result;
 // Use an explicit brush orientation if present; otherwise align the edge
 // perpendicular to motion. Width changes with pressure; no random spray.
 const a=Number.isFinite(angle)?angle:distance>0?Math.atan2(dy,dx)+Math.PI/2:0,cos=Math.cos(a),sin=Math.sin(a);
 const cap=Math.max(1,Math.min(BROAD_MAX_DABS,Math.floor(Number.isFinite(maxDisks)?maxDisks:BROAD_MAX_DABS))),rowSize=Math.min(BROAD_DABS_PER_ROW,cap),maxRows=Math.floor(cap/rowSize);
 const widthLimit=Number.isFinite(width)?Math.max(0,width):Infinity,heightLimit=Number.isFinite(height)?Math.max(0,height):Infinity;
 function row(x,y){
  result.rows++;
  for(let i=0;i<rowSize;i++){
   const lateral=rowSize===1?0:half*.69*(2*i/(rowSize-1)-1);
   const px=x+lateral*cos,py=y+lateral*sin;
   if(px<0||py<0||px>widthLimit||py>heightLimit)continue;
   result.deposits.push({px,py,r,color});
  }
 }
 if(!continuous){row(point.x,point.y);return result;}
 const remainder=clamp(Number.isFinite(carry)?carry:0,0,spacing*(1-1e-8)),first=spacing-remainder;
 // Fixed length sampling, independent of pointer event subdivision. If an
 // extreme event exceeds our GPU budget, distribute the bounded rows across
 // the segment and include its end; caller can detect reduced coverage.
 const count=distance>=first?1+Math.floor((distance-first)/spacing+1e-9):0;
 const at=s=>row(previous.x+dx*s/distance,previous.y+dy*s/distance);
 if(count>maxRows){result.truncated=true;for(let i=1;i<=maxRows;i++)at(distance*i/maxRows);return result;}
 for(let i=0;i<count;i++)at(Math.min(distance,first+i*spacing));
 result.carry=clamp(remainder+distance-count*spacing,0,spacing*(1-1e-8));
 return result;
}
export const flatBrushDabs=(point,previous,options={})=>sampleBroadBrush({...options,point,previous});
