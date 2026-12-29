import {ACTIVE_TRAY_FORMAT,formatPixels} from './tray-formats.js';
// Pixel-space marbling approximation. It is an artistic deformation, not a CFD solver.
export const RESOLUTIONS={balanced:[1440,960],hd:[1920,1280],ultra:[2880,1920]};
export function normalizeResolution(value){return Object.hasOwn(RESOLUTIONS,value)?value:'hd';}
let requested='hd';try{if(typeof location!=='undefined')requested=new URLSearchParams(location.search).get('resolution')||localStorage.getItem('ebru-resolution-v1')||'hd';}catch{}
export const RESOLUTION=normalizeResolution(requested);
export const [WIDTH,HEIGHT]=formatPixels(ACTIVE_TRAY_FORMAT,RESOLUTIONS[RESOLUTION]);
export const RES_SCALE=WIDTH/960;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function hexRgb(hex) {
  if(!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error('Invalid hex color');
  return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
}
function hash(x,y) { let h=(x*374761393+y*668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295; }
export class Marble {
  constructor(w=WIDTH,h=HEIGHT){this.w=w;this.h=h;this.pixels=new Uint8ClampedArray(w*h*4);this.reset();}
  reset(background='#ece5d3'){const {w,h,pixels:p}=this,[r,g,b]=hexRgb(background);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(y*w+x)*4;const n=(hash(x,y)-.5)*7;p[i]=r+n;p[i+1]=g+n;p[i+2]=b+n;p[i+3]=255;}}
  snapshot(){return this.pixels.slice();}
  restore(data){if(data.length!==this.pixels.length)throw new Error('Invalid snapshot');this.pixels.set(data);}
  sample(src,x,y,out,i){const w=this.w,h=this.h;x=clamp(x,0,w-1);y=clamp(y,0,h-1);let x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(x0+1,w-1),y1=Math.min(y0+1,h-1),a=x-x0,b=y-y0,j=(y0*w+x0)*4,k=(y0*w+x1)*4,l=(y1*w+x0)*4,m=(y1*w+x1)*4;for(let c=0;c<3;c++)out[i+c]=(src[j+c]*(1-a)+src[k+c]*a)*(1-b)+(src[l+c]*(1-a)+src[m+c]*a)*b;out[i+3]=255;}
  // Synthetic pigment substrate with domain-warped veins and fine suspended grains.
  liquidGround(colors,seed=42,intensity=1){
    const rgb=colors.map(hexRgb),{w,h,pixels:p}=this,ph=(seed%997)*.071,tw=Math.PI*2;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x/w*tw,v=y/h*tw;
      const a=u+1.35*intensity*Math.sin(v*1.25+ph)+.45*Math.sin(v*3.8+u*.8+ph*.7);
      const b=v+1.26*intensity*Math.sin(a*1.3+ph*.57)+.31*Math.sin(u*4.2-v*2.5);
      const f=(a*1.49+b*.58+1.12*Math.sin(b*1.8+ph)+.23*Math.sin(a*6.3+b*3.5))*2.4;
      const k=Math.floor(f),t=f-k,n=rgb.length,base=rgb[((k%n)+n)%n],next=rgb[(((k+1)%n)+n)%n];
      let c=base;if(t<.06)c=rgb[n-1];else if(t<.14)c=rgb[(n-2+n)%n];else if(t>.90)c=next;
      const f2=(hash(x,y)-.5)*9+2.1*Math.sin(x*.13+y*.09)+1.7*Math.sin(a*21+b*8);
      const i=(y*w+x)*4;p[i]=c[0]+f2;p[i+1]=c[1]+f2;p[i+2]=c[2]+f2;p[i+3]=255;
    }
  }
  // Approximate surface tension: the expanding droplet radially displaces earlier pigment.
  // Irregular spreading front, fine pigment texture and a narrow washed boundary.
  drop(cx,cy,r,color){
    r=clamp(r,1,Math.min(this.w,this.h));const rgb=typeof color==='string'?hexRgb(color):color;const {w,h,pixels:p}=this,src=p.slice(),r2=r*r,phase=(cx*.041+cy*.037),grainStrength=5.5;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const dx=x-cx,dy=y-cy,d2=dx*dx+dy*dy,i=(y*w+x)*4;let rr=r;
      if(d2>r2*.55&&d2<r2*1.8){const a=Math.atan2(dy,dx),wobble=.034*Math.sin(a*3+phase)+.024*Math.sin(a*7-phase*.8)+.009*Math.sin(a*19+phase);rr=r*(1+wobble);}
      if(d2<=rr*rr){
        const d=Math.sqrt(d2),edge=clamp((rr-d)/1.3,0,1),grain=d<r*.12?0:(hash(x,y)-.5)*grainStrength+1.7*Math.sin((x+phase)*.16+(y-phase)*.13);
        if(edge<1){this.sample(src,cx,cy,p,i);for(let c=0;c<3;c++)p[i+c]=p[i+c]*(1-edge)+(rgb[c]+grain)*edge;}
        else{p[i]=rgb[0]+grain;p[i+1]=rgb[1]+grain;p[i+2]=rgb[2]+grain;p[i+3]=255;}
      }else{const f=Math.sqrt(Math.max(0,1-rr*rr/d2));this.sample(src,cx+dx*f,cy+dy*f,p,i);}
    }
  }
  // Nonpareil comb: every tooth stretches pigment along a smooth narrow channel.
  combWhole(axis='vertical',spacing=26,amplitude=105,phase=0){
    const {w,h,pixels:p}=this,src=p.slice();spacing=Math.max(4,spacing);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const q=(axis==='vertical'?x:y)+phase,cell=Math.floor(q/spacing),frac=q/spacing-cell-.5,sign=cell%2===0?1:-1;
      const pull=sign*amplitude*Math.exp(-Math.pow(frac/.25,2));const wave=amplitude*.13*Math.sin(q/spacing*Math.PI*2);
      this.sample(src,axis==='vertical'?x:x-pull-wave,axis==='vertical'?y-pull-wave:y,p,(y*w+x)*4);
    }
  }
  stroke(x0,y0,x1,y1,r,mode='needle',strength=.6){let dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);if(len<.5)return;const {w,h,pixels:p}=this,src=p.slice(),ux=dx/len,uy=dy/len,pad=r*2.6,loX=Math.max(0,Math.floor(Math.min(x0,x1)-pad)),hiX=Math.min(w-1,Math.ceil(Math.max(x0,x1)+pad)),loY=Math.max(0,Math.floor(Math.min(y0,y1)-pad)),hiY=Math.min(h-1,Math.ceil(Math.max(y0,y1)+pad)),sigma=Math.max(1,r*.72),spacing=Math.max(8,r*.75);
   for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){const vx=x-x0,vy=y-y0,t=clamp(vx*ux+vy*uy,0,len),sx=vx-ux*t,sy=vy-uy*t,dist2=sx*sx+sy*sy;let weight=Math.exp(-dist2/(2*sigma*sigma));if(mode==='comb'){const cross=-vx*uy+vy*ux;weight*=.20+.80*Math.pow((1+Math.cos(cross/spacing*2*Math.PI))/2,5);}if(weight<.012)continue;const f=weight*(.25+strength*1.45);this.sample(src,x-dx*f,y-dy*f,p,(y*w+x)*4);}
  }
  swirl(cx,cy,r,strength=.6){const {w,h,pixels:p}=this,src=p.slice();r=Math.max(2,r);const minX=Math.max(0,Math.floor(cx-r)),maxX=Math.min(w-1,Math.ceil(cx+r)),minY=Math.max(0,Math.floor(cy-r)),maxY=Math.min(h-1,Math.ceil(cy+r));for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);if(d>=r)continue;const a=-Math.PI*strength*Math.pow(1-d/r,2),c=Math.cos(a),s=Math.sin(a);this.sample(src,cx+dx*c-dy*s,cy+dx*s+dy*c,p,(y*w+x)*4);}}
  rake(axis='horizontal',spacing=45,amplitude=36){const {w,h,pixels:p}=this,src=p.slice();for(let y=0;y<h;y++)for(let x=0;x<w;x++){const wave=Math.sin((axis==='horizontal'?y:x)/spacing*Math.PI)*amplitude;this.sample(src,axis==='horizontal'?x-wave:x,axis==='horizontal'?y:y-wave,p,(y*w+x)*4);}}
}
export class History {
  constructor(limit=RESOLUTION==='ultra'?6:RESOLUTION==='balanced'?13:10){this.limit=limit;this.past=[];this.future=[];}
  record(snapshot){this.past.push(snapshot);if(this.past.length>this.limit)this.past.shift();this.future=[];}
  undo(current){if(!this.past.length)return null;this.future.push(current);return this.past.pop();}
  redo(current){if(!this.future.length)return null;this.past.push(current);return this.future.pop();}
  clear(){this.past=[];this.future=[];}
}
export function makeBattal(m,seed=1){let s=seed>>>0;const rnd=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};const colors=['#153f57','#a34b35','#c6a46a','#35777d','#f2e5cb','#719b8a'];m.reset();for(let k=0;k<19;k++){const x=m.w*(.05+rnd()*.9),y=m.h*(.06+rnd()*.88),r=m.h*(.045+rnd()*.075);m.drop(x,y,r,colors[k%colors.length]);if(k%3!==1)m.drop(x,y,r*.48,colors[(k+2)%colors.length]);}return m;}
