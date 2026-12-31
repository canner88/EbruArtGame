// Optical print renderer, not a model of capillary absorption.  The actual
// pigment and film coverage are supplied by the Blood core without modification.
export const PAPER_TYPES=Object.freeze([
 {name:'Âherli kâğıt',base:[247,236,210],grain:1.5,relief:.8,ink:.98},
 {name:'Pamuklu sanat kâğıdı',base:[249,245,232],grain:3.0,relief:1.1,ink:.96},
 {name:'El yapımı lifli kâğıt',base:[241,229,204],grain:5.5,relief:1.8,ink:.93},
 {name:'İnce pirinç kâğıdı',base:[247,243,222],grain:2.0,relief:1.4,ink:.94},
 {name:'Keten dokulu kâğıt',base:[241,235,219],grain:3.7,relief:2.7,ink:.95}
]);
function noise(x,y,seed){
 let n=(Math.imul(x+1,374761393)+Math.imul(y+1,668265263)+Math.imul(seed|0,1274126177))|0;
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295-.5
}
export function printPaper(raw,mask,w,h,type=0,seed=1428,mirror=false){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>2048||h>2048||raw.length!==w*h*4||mask.length!==w*h||!PAPER_TYPES[type])throw Error('Geçersiz kâğıt verisi');
 const p=PAPER_TYPES[type],out=new Uint8ClampedArray(raw.length);
 const sx=1500/w,sy=1000/h;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const src=y*w+(mirror?w-1-x:x),dst=(y*w+x)*4,alpha=mask[src]/255;
  const ix=Math.floor(x*sx),iy=Math.floor(y*sy);
  const fine=noise(ix,iy,seed)*p.grain*2,thread=noise(Math.floor(ix/13),Math.floor(iy/2),seed^53)*p.relief*2;
  const weave=type===4?(Math.sin(ix*1.55)+Math.sin(iy*1.43))*.65:0;
  for(let c=0;c<3;c++){
   const base=p.base[c]+fine+thread+weave;
   const ink=raw[src*4+c]*p.ink+base*(1-p.ink);
   out[dst+c]=base*(1-alpha)+ink*alpha;
  }
  out[dst+3]=255;
 }
 return out;
}
