import {DEFAULT_PRECISION,PRECISION_MIN_ZOOM,PRECISION_MAX_ZOOM,normalizePrecision,precisionAvailable,precisionLimits,panPrecisionFromScreen,zoomPrecisionAtPointer} from './drawing-view.js';
const eq=(a,b)=>Math.abs(a.zoom-b.zoom)<1e-7&&Math.abs(a.panX-b.panX)<1e-7&&Math.abs(a.panZ-b.panZ)<1e-7;
const point=e=>({clientX:e.clientX,clientY:e.clientY});
function stop(e){e.preventDefault?.();}

// A small pure controller. Input remains opt-in: Alt+wheel and Alt+left
// drag only, so ordinary left painting, right rotation and Shift+wheel tilt
// remain untouched. Overview modes are independent of the drawing zoom.
export function createPrecisionView({getMode=()=> 'perspective',onChange=()=>{},initial=DEFAULT_PRECISION,onSync=()=>{}}={}){
 let state=normalizePrecision(initial),drag=null;
 const enabled=()=>precisionAvailable(getMode());
 function apply(next){const value=normalizePrecision(next),changed=!eq(state,value);state=value;onSync({...state},enabled(),!!drag);if(changed)onChange({...state});return {...state};}
 function setZoom(zoom,ctx){if(!enabled())return {...state};return apply(ctx?.point?zoomPrecisionAtPointer(state,Number(zoom),ctx.point,ctx):{...state,zoom:Number(zoom)});}
 function panBy(x,z){if(!enabled())return {...state};return apply({...state,panX:state.panX+x,panZ:state.panZ+z});}
 function reset(){drag=null;return apply(DEFAULT_PRECISION);}
 function wheel(e,ctx){
  if(!enabled()||(!e?.altKey&&!ctx?.plainWheel)||e?.shiftKey)return false;stop(e);
  const mode=e.deltaMode===1?16:e.deltaMode===2?210:1,delta=Number(e.deltaY)*mode;
  if(Number.isFinite(delta)&&delta!==0){const zoom=Math.round(state.zoom*Math.exp(-Math.max(-600,Math.min(600,delta))*.00175)*100)/100;setZoom(zoom,{...ctx,point:point(e)});}
  return true;
 }
 function beginPan(e,ctx){
  if(!enabled()||!e?.altKey||e.button!==0||drag||!ctx?.camera)return false;
  stop(e);drag={id:e.pointerId,point:point(e)};onSync({...state},true,true);return true;
 }
 function movePan(e,ctx){
  if(!drag||e?.pointerId!==drag.id)return false;stop(e);
  const next=point(e);if(enabled())apply(panPrecisionFromScreen(state,drag.point,next,ctx));drag.point=next;return true;
 }
 function endPan(e){if(!drag||(e&&e.pointerId!==drag.id))return false;drag=null;onSync({...state},enabled(),false);return true;}
 function syncMode(){if(!enabled())drag=null;onSync({...state},enabled(),!!drag);}
 // Optional accessible viewport keyboard gesture, consumes only Alt-modified
 // keys. Buttons below are also fully keyboard operable without Alt.
 function key(e){
  if(!enabled()||!e?.altKey)return false;const step=.075/Math.max(1,state.zoom/1.5);
  if(e.key==='ArrowLeft')panBy(-step,0);else if(e.key==='ArrowRight')panBy(step,0);else if(e.key==='ArrowUp')panBy(0,-step);else if(e.key==='ArrowDown')panBy(0,step);else if(e.key==='0')reset();else if(e.key==='+'||e.key==='=')setZoom(state.zoom+.15);else if(e.key==='-')setZoom(state.zoom-.15);else return false;stop(e);return true;
 }
 return {getState:()=>({...state}),setState:apply,setZoom,panBy,reset,wheel,beginPan,movePan,endPan,key,syncMode,get active(){return enabled();},get dragging(){return !!drag;}};
}
function el(tag,attrs={},text=''){const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='className')e.className=v;else e.setAttribute(k,v);}if(text)e.textContent=text;return e;}
export function mountPrecisionView({host,getMode,onChange,initial}={}){
 if(!host)throw new TypeError('precision settings host required');
 const details=el('details',{className:'section sliders precision-view-section',id:'precisionViewDetails'});
 details.append(el('summary',{},'Hassas görünüm · yakınlaştırma'));
 const status=el('p',{id:'precisionViewStatus',className:'profile-note',role:'status','aria-live':'polite'},'100% · tekne ortası');
 const label=el('label',{for:'precisionZoom'}),output=el('output',{id:'precisionZoomValue',for:'precisionZoom'},'100%');
 label.append(el('span',{},'Yakınlaştırma'),output);
 const zoom=el('input',{id:'precisionZoom',type:'range',min:65,max:250,step:1,value:100,'aria-describedby':'precisionViewStatus'});
 details.append(status,label,zoom);
 const bar=el('div',{className:'precision-control-row'});
 const less=el('button',{type:'button',id:'precisionZoomOut',className:'button subtle','aria-label':'Uzaklaştır'},'−');
 const more=el('button',{type:'button',id:'precisionZoomIn',className:'button subtle','aria-label':'Yakınlaştır'},'+');
 const reset=el('button',{type:'button',id:'precisionReset',className:'button subtle'},'1× Ortala');
 bar.append(less,more,reset);details.append(bar);
 const pan=el('div',{className:'precision-control-row','aria-label':'Görünümü kaydır'});
 const directions=[['Up','↑','Yukarı kaydır',0,-1],['Left','←','Sola kaydır',-1,0],['Down','↓','Aşağı kaydır',0,1],['Right','→','Sağa kaydır',1,0]];
 const panButtons=[];for(const [id,symbol,name,x,z] of directions){const btn=el('button',{id:'precisionPan'+id,type:'button',className:'button subtle','aria-label':name,title:name},symbol);pan.append(btn);panButtons.push({btn,x,z});}
 details.append(pan,el('p',{className:'profile-note'},'Alt + tekerlek: imleç çevresine yakınlaştır. Alt + sol tuş sürükleme: yalnız görünümü taşı, boya bırakmaz. Alt + ok tuşları da görünümü taşır; Alt + 0 sıfırlar. Geniş mekân görünümü sabit kalır.'));
 const controller=createPrecisionView({getMode,onChange,initial,onSync:(state,enabled,dragging)=>{
  zoom.value=String(Math.round(state.zoom*100));output.value=zoom.value+'%';output.textContent=output.value;
  zoom.disabled=!enabled;less.disabled=!enabled||state.zoom<=PRECISION_MIN_ZOOM;more.disabled=!enabled||state.zoom>=PRECISION_MAX_ZOOM;reset.disabled=!enabled||(state.zoom===1&&state.panX===0&&state.panZ===0);
  const limit=precisionLimits(state.zoom);for(const {btn,x,z} of panButtons){btn.disabled=!enabled||state.zoom<=1||(x<0&&state.panX<=-limit.x+.00001)||(x>0&&state.panX>=limit.x-.00001)||(z<0&&state.panZ<=-limit.z+.00001)||(z>0&&state.panZ>=limit.z-.00001);}
  status.textContent=enabled?(dragging?'Görünüm taşınıyor · boya kapalı':zoom.value+'% · hassas çizim görünümü'):'Hassas çizim için yakın veya 90° tekne görünümüne geç.';
 }});
 zoom.addEventListener('input',()=>controller.setZoom(Number(zoom.value)/100));
 less.addEventListener('click',()=>controller.setZoom(controller.getState().zoom-.15));more.addEventListener('click',()=>controller.setZoom(controller.getState().zoom+.15));reset.addEventListener('click',()=>controller.reset());
 for(const {btn,x,z} of panButtons)btn.addEventListener('click',()=>controller.panBy(x*.075,z*.075));
 if(!document.getElementById('precisionViewStyle')){const style=el('style',{id:'precisionViewStyle'});style.textContent='.precision-view-section .precision-control-row{display:flex;gap:7px;flex-wrap:wrap;margin:7px 0}.precision-view-section .precision-control-row .button{min-height:34px;flex:0 1 auto;min-width:36px;font-size:.92em}.precision-view-section label{display:flex;justify-content:space-between;gap:8px}.precision-view-section output{font-variant-numeric:tabular-nums}.precision-view-section button:focus-visible,.precision-view-section input:focus-visible{outline:2px solid currentColor;outline-offset:3px}.precision-view-section button:disabled{opacity:.4}';document.head.append(style);}
 const existing=host.querySelector('#precisionViewDetails');if(existing)existing.replaceWith(details);else host.append(details);
 controller.syncMode();return {...controller,root:details,get active(){return controller.active;},get dragging(){return controller.dragging;}};
}
