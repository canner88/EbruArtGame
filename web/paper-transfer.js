import {printPixels} from './shop.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const finite=(v,f=1)=>Number.isFinite(v)?clamp(v):f;
export const DRY_COLS=5,DRY_ROWS=3,DRY_COUNT=DRY_COLS*DRY_ROWS;
const hash=(x,y,s=173)=>{let n=Math.imul(x+1,73856093)^Math.imul(y+1,19349663)^Math.imul(s+1,83492791);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
export class PaperTransferSession{
 constructor(){this.phase='place';this.progress=0;this.tilt=0;this.metrics={place:{distance:0,penalty:0,elapsed:0},lift:{distance:0,penalty:0,elapsed:0}};this.dryCovered=new Set();this.dryFast=0;this.dryDistance=0;this.dryTime=0;this.lastTime=null;this.lastDry=null;}
 sample(delta,elapsedMs=80,tilt=0){
  if(this.phase!=='place'&&this.phase!=='lift')return false;
  if(!Number.isFinite(delta))return false;
  const elapsed=clamp(Number(elapsedMs)||16,16,1000),m=this.metrics[this.phase],previous=this.progress;
  this.progress=clamp(previous+delta);this.tilt=clamp(Number(tilt)||0,-1,1);
  const movement=this.progress-previous,dist=Math.abs(movement);if(!dist)return false;
  m.elapsed+=elapsed;m.distance+=dist;
  const rate=dist/elapsed*1000,ideal=this.phase==='place'?.47:.57;
  const speed=clamp((rate-ideal)/1.55),jerk=clamp((dist-.17)*1.8);
  m.penalty+=dist*clamp(speed*.67+Math.abs(this.tilt)*.38+jerk*.18+(movement<0?.5:0));
  if(this.progress>=.999){this.progress=0;this.tilt=0;this.phase=this.phase==='place'?'lift':'dry';this.lastDry=null;}return true;
 }
 advanceSlowly(){if(this.phase==='place'||this.phase==='lift')return this.sample(.1,235,0);if(this.phase==='dry'){for(let i=0;i<DRY_COUNT;i++)if(!this.dryCovered.has(i)){this.dryCovered.add(i);this.dryTime+=220;return true;}}return false;}
 dryAt(x,y,elapsedMs=80){
  if(this.phase!=='dry'||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1||y<0||y>1){this.endGesture();return false;}
  x=clamp(x,0,1-1e-6);y=clamp(y,0,1-1e-6);const p={x,y};const prev=this.lastDry;const dt=clamp(Number(elapsedMs)||16,16,1000);this.dryTime+=dt;
  const mark=(xx,yy)=>{const cell=Math.floor(yy*DRY_ROWS)*DRY_COLS+Math.floor(xx*DRY_COLS);this.dryCovered.add(cell);};
  if(prev){const dist=Math.hypot(x-prev.x,y-prev.y);const samples=Math.min(12,Math.max(1,Math.ceil(dist*18)));for(let i=1;i<=samples;i++){const f=i/samples;mark(prev.x+(x-prev.x)*f,prev.y+(y-prev.y)*f);}this.dryDistance+=dist;this.dryFast+=dist*clamp((dist/dt*1000-.9)/3);}
  else mark(x,y);this.lastDry=p;return true;
 }
 endGesture(){this.lastDry=null;}
 get coverage(){return this.dryCovered.size/DRY_COUNT;}
 get canFinish(){return this.phase==='dry'&&this.coverage>=4/DRY_COUNT;}
 finish(){if(!this.canFinish)return false;this.phase='complete';return true;}
 get stats(){const q=k=>{const m=this.metrics[k];return m.distance>0?clamp(1-m.penalty/m.distance):0;};return {placementQuality:q('place'),liftQuality:q('lift'),dryQuality:clamp(this.coverage*(1-.43*(this.dryDistance?this.dryFast/this.dryDistance:0))),placementMs:Math.round(this.metrics.place.elapsed),liftMs:Math.round(this.metrics.lift.elapsed),dryMs:Math.round(this.dryTime)};}
 get provisionalQuality(){const s=this.stats;return Math.round((s.placementQuality*.42+s.liftQuality*.34+s.dryQuality*.24)*100);}
}
function paperTone(paper){const hex=paper.effect?.tone??'#f4eddf';return hex.match(/[0-9a-f]{2}/gi).slice(0,3).map(x=>parseInt(x,16));}
export function simulatePaperTransfer({pixels,width,height,paper,stats={},seed=173}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||pixels?.length!==width*height*4||!paper?.effect)throw new TypeError('Geçersiz kâğıt aktarım verisi');
 const normalized={...stats,placementQuality:finite(stats.placementQuality),liftQuality:finite(stats.liftQuality),dryQuality:finite(stats.dryQuality)};
 const p=1-normalized.placementQuality,l=1-normalized.liftQuality,d=1-normalized.dryQuality;
 const quality=Math.round((1-(p*.42+l*.34+d*.24))*100),defects=[];
 const register=(code,label,amount)=>{if(amount>.075)defects.push({code,label,severity:Math.round(amount*100)});};
 register('bubbles','Hava kabarcıkları',p);register('smear','Kaldırma izi ve katlanma',l);register('stains','Düzensiz kuruma izleri',d);
 const out=printPixels(pixels,paper,width);
 const mapWidth=Math.min(128,width),mapHeight=Math.max(1,Math.round(mapWidth*height/width)),heat=new Uint8Array(mapWidth*mapHeight),counts=new Uint32Array(heat.length),sums=new Float64Array(heat.length);let affected=0,totalDelta=0,peakDelta=0;
 const proof={width:mapWidth,height:mapHeight,heat,affectedPixels:0,affectedPercent:0,meanDelta:0,peakDelta:0};
 if(!defects.length)return {pixels:out,quality,defects,stats:normalized,proof};
 const tone=paperTone(paper),fiber=clamp((paper.effect.fiber??.7)/2.5,.15,1);
 // Marks are in normalized paper coordinates; defect seed is reproducible at different resolutions.
 const bubbles=Array.from({length:Math.round(p*12)},(_,i)=>({x:.1+.8*hash(i,1,seed),y:.08+.84*hash(i,2,seed),r:.009+.025*p*hash(i,3,seed)}));
 const creases=Array.from({length:Math.round(l*4)},(_,i)=>({y:.12+.76*hash(i,4,seed),a:(hash(i,5,seed)-.5)*.65,w:.005+.015*l}));
 const stains=Array.from({length:Math.round(d*7)},(_,i)=>({x:hash(i,6,seed),y:hash(i,7,seed),r:.08+.16*hash(i,8,seed)}));
 // Print quality is computed once; keep a single copy only if lifting damage needs to read historical pixels.
 const source=creases.length?new Uint8ClampedArray(out):null,aspect=width/height;
 for(let y=0;y<height;y++){const v=(y+.5)/height;for(let x=0;x<width;x++){const u=(x+.5)/width;const i=(y*width+x)*4;let bubble=0,fold=0,stain=0;
  for(const b of bubbles){const dx=(u-b.x)*aspect,dy=v-b.y,r2=(dx*dx+dy*dy)/(b.r*b.r);if(r2<1)bubble=Math.max(bubble,(1-r2)**.45*.92*p);}
  for(const c of creases){const f=Math.abs(v-c.y-(u-.5)*c.a);if(f<c.w)fold=Math.max(fold,(1-f/c.w)*l);}
  for(const s of stains){const dx=(u-s.x)*aspect,dy=v-s.y,r2=(dx*dx+dy*dy)/(s.r*s.r);if(r2<1)stain=Math.max(stain,(1-r2)*d*(.35+.3*fiber));}
  if(!bubble&&!fold&&!stain)continue;
  const sx=clamp(Math.round(x+fold*width*.014),0,width-1),si=(y*width+sx)*4;
  const orig0=out[i],orig1=out[i+1],orig2=out[i+2];
  for(let c=0;c<3;c++){let col=fold?source[si+c]*(1-.25*fold)+tone[c]*.25*fold:out[i+c];col=col*(1-bubble)+tone[c]*bubble;const tint=c===2?-.08:-.035;col=col*(1-stain*.19)+tone[c]*stain*(.19+tint);out[i+c]=Math.round(col);}
  const change=Math.max(Math.abs(out[i]-orig0),Math.abs(out[i+1]-orig1),Math.abs(out[i+2]-orig2));
  if(change>0){const bin=Math.min(mapHeight-1,Math.floor(v*mapHeight))*mapWidth+Math.min(mapWidth-1,Math.floor(u*mapWidth));heat[bin]=Math.max(heat[bin],change);sums[bin]+=change;counts[bin]++;totalDelta+=change;peakDelta=Math.max(peakDelta,change);if(change>=4)affected++;}
 }}
 for(let i=0;i<heat.length;i++)if(counts[i])heat[i]=Math.round(.7*heat[i]+.3*sums[i]/counts[i]);
 Object.assign(proof,{affectedPixels:affected,affectedPercent:100*affected/(width*height),meanDelta:totalDelta/(width*height),peakDelta});
 return {pixels:out,quality,defects,stats:normalized,proof};
}
