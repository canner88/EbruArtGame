from pathlib import Path
import base64
root=Path('../Ebru-R7-source/web/blood')
engine=(root/'engine.mjs').read_text().replace('export const','const').replace('export async function','async function')
module=Path('timeline-r7.mjs').read_text().replace('export function','function')
wasm=base64.b64encode((root/'ebru-core.wasm').read_bytes()).decode()
html='''<!doctype html><html lang=tr><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;padding:12px;background:#171a16;color:#eee2cc;font:14px system-ui}dialog{width:min(1100px,95vw);max-width:95vw;max-height:94vh;overflow:auto;background:#242622;color:inherit;padding:12px;border:1px solid #656052;border-radius:10px}#main{width:300px;max-width:100%;height:auto}</style><body><button id="open">Timeline</button><canvas id="main" width="300" height="200"></canvas><dialog id="d"><div id="mount"></div></dialog><script type="module">'''+engine+'\n'+module+'''
const core=await openCore(Uint8Array.from(atob("'''+wasm+'''"),c=>c.charCodeAt(0)));
const f=Math.fround;
let committed={format:'Ebru-Blood-Recipe',version:2,aspect:1.5,actions:Array.from(Float32Array.from([
0,.43,.35,.17,0x123a77,0,0,0,
0,.79,.64,.11,0xc74c41,0,0,0,
4,.57,.47,.30,0,.11,-.06,0,
0,1.10,.75,.08,0xd6b16f,0,0,0
])),settings:{theme:1,seed:42,planMode:'art',kitre:44}};
const calls=[],applyCalls=[];let active=0,maxActive=0,cleanup=null,previewFault=false,applyFault=false,delay=30;
function valid(v){
 if(!v||!Array.isArray(v.actions)||v.actions.length%8||v.actions.length/8>512||v.aspect!==1.5||!v.actions.every(Number.isFinite))return false;
 for(let i=0;i<v.actions.length;i+=8){
 const [k,x,y,r,col,st,ph,t]=v.actions.slice(i,i+8).map(f);
 if(k<0||k>13||!Number.isInteger(k)||r<=0||r>2||Math.abs(st)>8||Math.abs(x)>3||Math.abs(y)>3)return false;
 if(k===13&&(x<0||x>1.5||y<0||y>1||r<f(.12)||r>f(.5)||col<0||col>1||Math.abs(st)>f(.55)||Math.abs(ph)>f(.55)||t<0||t>.25))return false;
 }
 return true
}
function nativeCanvas(recipe,count,w=300,h=200){
 const pix=core.render(Float32Array.from(recipe.actions.slice(0,count*8)),w,h,0xeee4cc,true),c=document.createElement('canvas');
 c.width=w;c.height=h;c.getContext('2d',{alpha:false}).putImageData(new ImageData(pix,w,h),0,0);return c;
}
function showMain(){const c=document.querySelector('#main');c.getContext('2d',{alpha:false}).drawImage(nativeCanvas(committed,committed.actions.length/8),0,0)}
const host={
 snapshot:()=>structuredClone(committed),validate:valid,
 async preview(r,n){
  active++;maxActive=Math.max(maxActive,active);calls.push({n,actions:r.actions.slice()});
  try{await new Promise(resolve=>setTimeout(resolve,delay)); if(previewFault){previewFault=false;const bad=structuredClone(r);bad.actions=bad.actions.slice(0,n*8).concat([13,.44,.5,.1199996,.5,.1,0,.25]);return nativeCanvas(bad,bad.actions.length/8)}return nativeCanvas(r,n)}
  finally{active--}
 },
 async apply(r){
  applyCalls.push(structuredClone(r));await new Promise(resolve=>setTimeout(resolve,delay));
  if(applyFault){applyFault=false;return false}
  if(!valid(r))return false;
  nativeCanvas(r,r.actions.length/8);committed=structuredClone(r);showMain();return true
 },
 close(){document.querySelector('#d').close()}
};
const d=document.querySelector('#d');
document.querySelector('#open').onclick=()=>{d.showModal();cleanup=mountTimelineR7(host,document.querySelector('#mount'))};
d.addEventListener('cancel',e=>{if(cleanup&&!cleanup.canClose())e.preventDefault()});
d.addEventListener('close',()=>{cleanup?.();cleanup=null});
showMain();
window.h={calls,applyCalls,state:()=>structuredClone(committed),native:(r,n,w=300,h=200)=>nativeCanvas(r,n,w,h).toDataURL(),active:()=>active,maxActive:()=>maxActive,previewFault:()=>{previewFault=true},applyFault:()=>{applyFault=true},delay:v=>{delay=v},ready:true};
</script></body></html>'''
Path('timeline-harness.html').write_text(html)
