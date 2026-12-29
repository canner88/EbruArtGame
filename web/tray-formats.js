export const TRAY_FORMATS=Object.freeze({classic:{label:'3:2 · 45 × 30 cm',cm:[45,30]},a4:{label:'A4 yatay · 29,7 × 21 cm',cm:[29.7,21]},a4p:{label:'A4 dikey · 21 × 29,7 cm',cm:[21,29.7]},wide:{label:'16:9 · 48 × 27 cm',cm:[48,27]},fourthree:{label:'4:3 · 40 × 30 cm',cm:[40,30]},square:{label:'1:1 · 30 × 30 cm',cm:[30,30]}});
export const normalizeTrayFormat=value=>Object.hasOwn(TRAY_FORMATS,value)?value:'classic';
export function configuredTrayFormat(){try{if(typeof location==='undefined')return 'classic';const q=new URLSearchParams(location.search);if(q.get('desktopQA')==='1'&&q.get('workbenchQA')!=='1')return 'classic';return normalizeTrayFormat(q.get('trayFormat')||localStorage.getItem('ebru-tray-format-v1'));}catch{return 'classic';}}
export const ACTIVE_TRAY_FORMAT=configuredTrayFormat();
export function formatPixels(format,base){const key=normalizeTrayFormat(format);if(key==='classic')return [...base];const [w,h]=TRAY_FORMATS[key].cm,ratio=w/h,even=n=>Math.max(2,Math.floor(n/2)*2);return ratio>=base[0]/base[1]?[base[0],even(base[0]/ratio)]:[even(base[1]*ratio),base[1]];}
export function worldTray(format){const key=normalizeTrayFormat(format);if(key==='classic')return {width:9.03,depth:6.06};const [w,h]=TRAY_FORMATS[key].cm;return {width:w*9.03/45,depth:h*9.03/45};}
export const TRAY_WORLD=worldTray(ACTIVE_TRAY_FORMAT);
export function formatForPixels(w,h){if(![w,h].every(n=>Number.isFinite(n)&&n>0))return null;const ratio=w/h;return Object.keys(TRAY_FORMATS).find(k=>Math.abs(ratio-TRAY_FORMATS[k].cm[0]/TRAY_FORMATS[k].cm[1])<.006)??null;}
export function formatDraftDB(base,format=ACTIVE_TRAY_FORMAT){const key=normalizeTrayFormat(format);return key==='classic'?base:base+'-'+key;}

export function normalizeQuarter(value){const n=Number(value);return Number.isFinite(n)?((Math.round(n)%4)+4)%4:0;}
export function orientedTray(quarter,base=TRAY_WORLD){return normalizeQuarter(quarter)%2?{width:base.depth,depth:base.width}:{...base};}
export function trayWorldPoint(x,y,width,height,scale=1,quarter=0,base=TRAY_WORLD){const u=(x/(width-1)-.5)*base.width*scale,v=(y/(height-1)-.5)*base.depth*scale,q=normalizeQuarter(quarter);return q===0?{x:u,z:v}:q===1?{x:v,z:-u}:q===2?{x:-u,z:-v}:{x:-v,z:u};}
