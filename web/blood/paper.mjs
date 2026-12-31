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

// R5 optional paper transfer. A small conservative diffusion stencil models
// lateral capillary transport through a fixed sheet, not water simulation.
// Parameters are illustrative relative differences (not measured properties).
// Covered pigment is transported as premultiplied mass, never bath RGB.
export const PAPER_TRANSFER=Object.freeze([
 Object.freeze({along:.035,across:.025,retention:.99}),
 Object.freeze({along:.15,across:.12,retention:.96}),
 Object.freeze({along:.22,across:.18,retention:.92}),
 Object.freeze({along:.10,across:.065,retention:.94}),
 Object.freeze({along:.24,across:.09,retention:.95})
]);
export function paperTransferField(raw,mask,w,h,type=0){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>2048||h>2048||raw.length!==w*h*4||mask.length!==w*h||!PAPER_TRANSFER[type])throw Error('Geçersiz emilim verisi');
 const p=PAPER_TRANSFER[type],size=w*h;
 let a=new Float32Array(size*4),b=new Float32Array(a.length);
 for(let i=0;i<size;i++){const k=i*4,m=mask[i]/255;a[k]=m;a[k+1]=m*raw[k];a[k+2]=m*raw[k+1];a[k+3]=m*raw[k+2]}
 // Define coefficients relative to a 1500 x 1000 reference print. Square pixel
 // spacing is normalized by the shorter dimension; reflect/no-flux edges.
 const scale=Math.min(1.4,Math.min(w,h)/1000)**2;
 const ax=p.along*scale,ay=p.across*scale;
 const steps=Math.max(1,Math.ceil(2*(ax+ay)/.9))*3;
 for(let s=0;s<steps;s++){
  const dx=ax*3/steps,dy=ay*3/steps;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=(y*w+x)*4,l=x?k-4:k,r=x+1<w?k+4:k,u=y?k-w*4:k,d=y+1<h?k+w*4:k;
   for(let c=0;c<4;c++){const v=a[k+c];b[k+c]=v+dx*(a[l+c]+a[r+c]-2*v)+dy*(a[u+c]+a[d+c]-2*v)}
  }
  [a,b]=[b,a];
 }
 return a;
}
export function printTransferredPaper(raw,mask,w,h,type=0,seed=1428,mirror=false){
 const a=paperTransferField(raw,mask,w,h,type),rgb=new Uint8ClampedArray(raw.length),coverage=new Uint8Array(mask.length),p=PAPER_TRANSFER[type];
 for(let i=0;i<coverage.length;i++){
  const j=i*4,m=a[j];
  coverage[i]=Math.round(Math.max(0,Math.min(1,m*p.retention))*255);
  if(m>1e-8){rgb[j]=a[j+1]/m;rgb[j+1]=a[j+2]/m;rgb[j+2]=a[j+3]/m}
  rgb[j+3]=255;
 }
 return printPaper(rgb,coverage,w,h,type,seed,mirror);
}
