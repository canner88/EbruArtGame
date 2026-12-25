// Regional print finishing is non-destructive: it changes the paper-transfer input, never the bath.
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const REGIONAL_PRINT_THEMES=['hint','iran'];
export const PRINT_FRAME_COLORS={gold:'#9f793d',ink:'#3b4b4c',red:'#934f47'};
const finite=(n,f)=>Number.isFinite(Number(n))?Number(n):f;
const point=p=>({x:clamp(finite(p?.x,0)),y:clamp(finite(p?.y,0))});
export function createRegionalPrintState(theme,mode='career'){
 return {theme,mode,enabled:false,shapes:[],layout:'center',margin:.12,gap:.045,frame:'double',frameColor:'gold'};
}
function polygonArea(p){let sum=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];sum+=a.x*b.y-b.x*a.y;}return Math.abs(sum*.5);}
export function normalizePrintShape(shape){
 if(shape?.kind==='polygon'){const points=(Array.isArray(shape.points)?shape.points:[]).slice(0,64).map(point);if(points.length<3||polygonArea(points)<.00008)return null;return {kind:'polygon',points};}
 if(shape?.kind!=='rect'&&shape?.kind!=='ellipse')return null;
 const a=point({x:shape.x0,y:shape.y0}),b=point({x:shape.x1,y:shape.y1});const x0=Math.min(a.x,b.x),y0=Math.min(a.y,b.y),x1=Math.max(a.x,b.x),y1=Math.max(a.y,b.y);if(x1-x0<.008||y1-y0<.008)return null;return {kind:shape.kind,x0,y0,x1,y1};
}
export function normalizeRegionalPrint(value={},theme=value?.theme,mode=value?.mode??'career'){
 value=value&&typeof value==='object'?value:{};const d=createRegionalPrintState(theme,mode);if(!REGIONAL_PRINT_THEMES.includes(theme))return d;
 return {...d,enabled:value.enabled===true,shapes:(Array.isArray(value.shapes)?value.shapes:[]).slice(0,24).map(normalizePrintShape).filter(Boolean),layout:value.layout==='border'?'border':'center',margin:clamp(finite(value.margin,d.margin),.045,.26),gap:clamp(finite(value.gap,d.gap),.015,.12),frame:['none','fine','double'].includes(value.frame)?value.frame:d.frame,frameColor:Object.hasOwn(PRINT_FRAME_COLORS,value.frameColor)?value.frameColor:d.frameColor};
}
export function maskIntervals(shape,y){
 if(shape.kind==='rect')return y>=shape.y0&&y<shape.y1?[[shape.x0,shape.x1]]:[];
 if(shape.kind==='ellipse'){if(y<shape.y0||y>=shape.y1)return [];const cy=(shape.y0+shape.y1)/2,ry=(shape.y1-shape.y0)/2,cx=(shape.x0+shape.x1)/2,rx=(shape.x1-shape.x0)/2;const span=rx*Math.sqrt(Math.max(0,1-((y-cy)/ry)**2));return [[cx-span,cx+span]];}
 if(shape.kind!=='polygon')return [];const crosses=[],pts=shape.points;
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a.y<=y&&b.y>y)||(b.y<=y&&a.y>y))crosses.push(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y));}
 crosses.sort((a,b)=>a-b);const ranges=[];for(let i=0;i+1<crosses.length;i+=2)ranges.push([crosses[i],crosses[i+1]]);return ranges;
}
function rowMask(shapes,y){
 const all=shapes.flatMap(s=>maskIntervals(s,y)).sort((a,b)=>a[0]-b[0]);const merged=[];for(const interval of all){const last=merged.at(-1);if(last&&interval[0]<=last[1])last[1]=Math.max(last[1],interval[1]);else merged.push([...interval]);}return merged;
}
function rgb(hex){return hex.match(/[0-9a-f]{2}/gi).map(s=>parseInt(s,16));}
function paint(out,i,color,weight=1){if(weight>=.999){out[i]=color[0];out[i+1]=color[1];out[i+2]=color[2];out[i+3]=255;}else if(weight>0){for(let c=0;c<3;c++)out[i+c]=Math.round(out[i+c]*(1-weight)+color[c]*weight);out[i+3]=Math.round(out[i+3]*(1-weight)+255*weight);}}
const WHITE=[255,255,255];
export function applyRegionalPrint(pixels,width,height,state){
 if(!(pixels instanceof Uint8ClampedArray||pixels instanceof Uint8Array)||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||pixels.length!==width*height*4)throw new TypeError('Geçersiz bölgesel baskı verisi');
 const s=normalizeRegionalPrint(state);if(!s.enabled||!REGIONAL_PRINT_THEMES.includes(s.theme)||(s.theme==='hint'&&!s.shapes.length))return pixels;
 const out=new Uint8ClampedArray(pixels);
 if(s.theme==='hint'){
  // Scanline intervals union the user's shapes. Two y samples and analytic x coverage give softened mask edges without testing every polygon at each pixel.
  const cov=new Float32Array(width);
  for(let y=0;y<height;y++){cov.fill(0);for(const offset of [.25,.75])for(const [a,b] of rowMask(s.shapes,(y+offset)/height)){const start=clamp(a*width,0,width),end=clamp(b*width,0,width);for(let x=Math.floor(start);x<Math.ceil(end)&&x<width;x++)cov[x]+=Math.max(0,Math.min(x+1,end)-Math.max(x,start))*.5;}
   for(let x=0;x<width;x++)if(cov[x]>.0001)paint(out,(y*width+x)*4,WHITE,Math.min(1,cov[x]));
  }
  return out;
 }
 const short=Math.min(width,height),frame=rgb(PRINT_FRAME_COLORS[s.frameColor]),aa=.6/short,line=Math.max(.0013,.65/short);
 // Manuscript finishing is a contemporary game adaptation: original marbling is either the album's centre or the page's border.
 const inner=s.margin+s.gap,lines=s.layout==='center'?[Math.max(.006,s.margin+s.gap*.3)]:[Math.max(.006,s.gap*.62),inner+s.gap*.24];
 if(s.frame==='double'){const sep=Math.max(.0038,2/short);for(const z of [...lines])lines.push(z+(s.layout==='border'&&z>inner?sep:-sep));}
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const d=Math.min(x+.5,width-x-.5,y+.5,height-y-.5)/short,i=(y*width+x)*4;
  const keep=s.layout==='center'?clamp((d-inner+aa)/(2*aa)):Math.min(clamp((d-s.gap+aa)/(2*aa)),clamp((inner-d+aa)/(2*aa)));
  paint(out,i,WHITE,1-keep);
  if(s.frame!=='none'){let opacity=0;for(const z of lines)opacity=Math.max(opacity,clamp((line+aa-Math.abs(d-z))/(2*aa)));paint(out,i,frame,opacity);}
 }
 return out;
}
export function regionalPrintInfo(state){const s=normalizeRegionalPrint(state);if(!s.enabled)return null;
 if(s.theme==='hint'&&s.shapes.length)return {theme:s.theme,technique:'Deccan rezerv alanı',detail:s.shapes.length+' kullanıcı tanımlı koruma bölgesi'};
 if(s.theme==='iran')return {theme:s.theme,technique:s.layout==='center'?'Albüm çerçevesi':'Hat sayfası bordürü',detail:Math.round(s.margin*100)+'% kenar / '+Math.round(s.gap*100)+'% boşluk'};
 return null;
}
