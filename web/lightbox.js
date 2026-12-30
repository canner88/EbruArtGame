// Display-only optical model. Never modify original pigment, solver or print.
export const normalizeLightbox=(v=0,w=.65)=>({strength:Number.isFinite(v)?Math.max(0,Math.min(1,v)):0,warmth:Number.isFinite(w)?Math.max(0,Math.min(1,w)):.65});
const clamp=v=>Math.max(0,Math.min(1,v));
const luminance=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
// Inputs are linear-light values. Use a gentle spectral tint and a hue-preserving shoulder,
// not additive white emission: dense blue/black stays dark even under maximum backlight.
export function transmittedPigment(rgb,strength,warmth=.65,bare=0,opacity=1){
 const L=normalizeLightbox(strength,warmth),op=clamp(Number.isFinite(opacity)?opacity:1),b=clamp(Number.isFinite(bare)?bare:0);
 const tint=[.98+.10*L.warmth,1+.02*L.warmth,1.04-.14*L.warmth];
 const t=rgb.map((x,i)=>Math.pow(Math.max(0,x),.94-.04*op)*tint[i]*(1.18+.10*op+.12*b));
 const lum=luminance(t),available=lum/Math.max(lum-Math.min(...t),.0001);
 const saturation=Math.max(1,Math.min(1+.55*L.strength*(.75+.25*op),available));
 const chroma=t.map(x=>Math.max(0,lum+(x-lum)*saturation));
 const shoulder=Math.max(1,Math.max(...chroma)/.98),amount=.88*L.strength;
 return rgb.map((x,i)=>x*(1-amount)+chroma[i]/shoulder*amount);
}
export const PIGMENT_TRANSMISSION_GLSL=`
    vec3 transmittedFilm(vec3 film,float lamp,float warmth,float bare,float opticalOpacity){
      vec3 lampTint=mix(vec3(.98,1.,1.04),vec3(1.08,1.02,.90),warmth);
      vec3 trans=pow(max(film,vec3(0.)),vec3(.94-.04*opticalOpacity))*lampTint*(1.18+.10*opticalOpacity+.12*bare);
      float lum=dot(trans,vec3(.2126,.7152,.0722));
      float available=lum/max(lum-min(min(trans.r,trans.g),trans.b),.0001);
      float saturation=max(1.,min(1.+.55*lamp*(.75+.25*opticalOpacity),available));
      vec3 chroma=max(vec3(0.),vec3(lum)+(trans-vec3(lum))*saturation);
      return chroma/max(1.,max(max(chroma.r,chroma.g),chroma.b)/.98);
    }
`;