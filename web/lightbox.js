// Display-only optical model. Never modify original pigment, solver or print.
export const normalizeLightbox=(v=0,w=.65)=>({strength:Number.isFinite(v)?Math.max(0,Math.min(1,v)):0,warmth:Number.isFinite(w)?Math.max(0,Math.min(1,w)):.65});
export function transmittedPigment(rgb,strength,warmth=.65,bare=0){
 const L=normalizeLightbox(strength,warmth),tint=[.94+.16*L.warmth,1+.02*L.warmth,1.10-.24*L.warmth],t=rgb.map((x,i)=>Math.pow(Math.max(.001,x),.84)*tint[i]*(1.15+.18*bare)),lum=.2126*t[0]+.7152*t[1]+.0722*t[2];
 return rgb.map((x,i)=>x*(1-.88*L.strength)+Math.max(0,lum+(t[i]-lum)*(1+.26*L.strength))*.88*L.strength);
}
