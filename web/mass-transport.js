// Positivity-preserving conservative donor-cell flux. A shared face
// transfers precisely the same signed amount out of one cell into the next.
// Occluded wall faces have zero flux. Additional donor limiter is a safety
// net for extreme divergence; substeps retain typical physical speed.
const cap=v=>Math.max(-220,Math.min(220,v));
export function massTransportSubsteps(dt,mobility){if(!Number.isFinite(dt)||dt<0||!Number.isFinite(mobility)||mobility<0)throw RangeError('invalid transport time');return Math.max(1,Math.ceil(dt*mobility*220/.75));}
export function conservativeMassStep(m,flow,w,h,dt){
 if(m.length!==w*h||flow.length!==w*h*2||!Number.isFinite(dt)||dt<0)throw RangeError('invalid field');
 const out=Float64Array.from(m),scale=new Float64Array(m.length);
 const at=(x,y,c)=>cap(flow[(y*w+x)*2+c]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const l=x?at(x,y,0):0,r=x<w-1?at(x+1,y,0):0,b=y?at(x,y,1):0,t=y<h-1?at(x,y+1,1):0;
  const rate=Math.max(0,-l)+Math.max(0,r)+Math.max(0,-b)+Math.max(0,t);
  scale[y*w+x]=Math.min(1,.9/Math.max(1e-12,dt*rate));
 }
 function face(i,j,v){const from=v>=0?i:j,to=v>=0?j:i,amount=dt*Math.abs(v)*m[from]*scale[from];out[from]-=amount;out[to]+=amount;}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;if(x<w-1)face(i,i+1,at(x+1,y,0));if(y<h-1)face(i,i+w,at(x,y+1,1));
 }
 return out;
}
export const MASS_FLUX_GLSL=`uniform sampler2D src,flow;uniform float dt;
vec4 faces(vec2 p){
 vec2 v=clamp(texture2D(flow,p).xy,vec2(-220.),vec2(220.));
 float r=clamp(texture2D(flow,p+vec2(cell.x,0.)).x,-220.,220.),t=clamp(texture2D(flow,p+vec2(0.,cell.y)).y,-220.,220.);
 if(p.x<cell.x)v.x=0.;if(p.x>1.-cell.x)r=0.;if(p.y<cell.y)v.y=0.;if(p.y>1.-cell.y)t=0.;
 return vec4(v.x,r,v.y,t);
}
float donor(vec2 p){vec4 f=faces(p);float rate=max(0.,-f.x)+max(0.,f.y)+max(0.,-f.z)+max(0.,f.w);return texture2D(src,p).a*min(1.,.9/max(1e-12,dt*rate));}
float flux(vec2 a,vec2 b,float v){if(abs(v)<1e-8)return 0.;return v*(v>=0.?donor(a):donor(b));}
void main(){vec4 m=texture2D(src,uv0),f=faces(uv0);vec2 ex=vec2(cell.x,0.),ey=vec2(0.,cell.y);
 float l=flux(uv0-ex,uv0,f.x),r=flux(uv0,uv0+ex,f.y),b=flux(uv0-ey,uv0,f.z),t=flux(uv0,uv0+ey,f.w);
 gl_FragColor=vec4(m.rgb,max(0.,m.a-dt*(r-l+t-b)));}`;
