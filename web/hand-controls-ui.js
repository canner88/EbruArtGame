import {DEFAULT_HAND_CONTROLS,normalizeHandControls} from './tool-control.js';
export const HAND_CONTROL_KEY='ebru-hand-controls-v2';

export function loadHandControls(storage){
 try{return normalizeHandControls(JSON.parse((storage??globalThis.localStorage)?.getItem(HAND_CONTROL_KEY)||'{}'));}catch{return normalizeHandControls();}
}
export function saveHandControls(settings,storage){
 const normalized=normalizeHandControls(settings);try{(storage??globalThis.localStorage)?.setItem(HAND_CONTROL_KEY,JSON.stringify(normalized));}catch{}
 return normalized;
}
const sliders=[
 ['speedGain','Fare hız katsayısı',45,220,5,'%',100],
 ['pressureGain','Temas basıncı',45,170,5,'%',100],
 ['velocityPressure','Hızın basınca etkisi',0,50,1,'%',100],
 ['rotationGain','Dönüş hassasiyeti',35,200,5,'%',100],
 ['tiltGain','Eğim hassasiyeti',35,200,5,'%',100],
 ['smoothing','Fare hareketi yumuşatma',0,150,5,' ms',1]
];
function element(tag,attrs={},text=''){
 const el=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='className')el.className=v;else el.setAttribute(k,v);}if(text)el.textContent=text;return el;
}
export function mountHandControls(host,{control,onChange=()=>{},storage}={}){
 if(!host||!control)throw new TypeError('hand control host and ToolControl required');
 let settings=loadHandControls(storage);
 const details=element('details',{className:'section sliders hand-control-section',id:'handControlDetails'});
 const title=element('summary',{},'El ve fare kontrolü');details.append(title);
 const intro=element('p',{className:'profile-note'},'Gerçek el tercihini, basınç ve hareketi ayarla. Resim koordinatları sabit kalır; yüksek hızda basınç ayarı sonucu değiştirir.');
 details.append(intro);
 const hand=element('select',{id:'handednessSelect',className:'flow-select',name:'handedness'});
 for(const [value,name] of [['right','Sağ el'],['left','Sol el']])hand.append(element('option',{value},name));
 details.append(element('label',{for:'handednessSelect'},'Kullanılan el'),hand);
 const controls=new Map();
 for(const [key,name,min,max,step,suffix,mult] of sliders){
  const id='hand-control-'+key,output=element('output',{id:id+'-value',for:id,'aria-live':'polite'});
  const label=element('label',{for:id});label.append(element('span',{},name),output);
  const input=element('input',{id,type:'range',min,max,step,'aria-describedby':id+'-value'});details.append(label,input);controls.set(key,{input,output,mult,suffix});
  input.addEventListener('input',()=>apply({...settings,[key]:Number(input.value)/mult}));
 }
 const reduced=element('input',{id:'handReducedMotion',type:'checkbox'});
 const reducedWrap=element('label',{for:'handReducedMotion',className:'hand-control-check'});reducedWrap.append(reduced,element('span',{},'Az hareket (el salınımını ve damla animasyonunu azalt)'));details.append(reducedWrap);
 const reset=element('button',{type:'button',id:'handControlReset',className:'button subtle'},'El ve fareyi varsayılana sıfırla');details.append(reset);
 details.append(element('p',{className:'profile-note'},'Sağ tuş ile yön, Shift + fare tekerleği ile eğim. Basınç kalibrasyonu kalem ve fare ile çalışır; fare basıncı hareketten, kalem basıncı ayrıca sensörden hesaplanır.'));
 hand.addEventListener('change',()=>apply({...settings,handedness:hand.value}));
 reduced.addEventListener('change',()=>apply({...settings,reduceMotion:reduced.checked}));
 reset.addEventListener('click',()=>apply(DEFAULT_HAND_CONTROLS));
 function apply(next){settings=saveHandControls(next,storage);control.configure(settings);hand.value=settings.handedness;reduced.checked=settings.reduceMotion;
  for(const [key,{input,output,mult,suffix}] of controls){const n=Math.round(settings[key]*mult);input.value=String(n);output.value=n+suffix;output.textContent=n+suffix;}
  onChange({...settings});return {...settings};
 }
 if(!document.getElementById('handControlStyle')){
  const style=element('style',{id:'handControlStyle'});
  style.textContent='.hand-control-section .hand-control-check{display:flex;align-items:flex-start;gap:8px;margin:12px 0 8px;font-size:.9em;line-height:1.35}.hand-control-section .hand-control-check input{margin:3px 0 0;width:auto;flex:0 0 auto}.hand-control-section #handControlReset{width:100%;margin:8px 0}.hand-control-section label:not(.hand-control-check){display:flex;justify-content:space-between;gap:10px}.hand-control-section input[type=range]:focus-visible,.hand-control-section select:focus-visible,.hand-control-section button:focus-visible{outline:2px solid currentColor;outline-offset:3px}';
  document.head.append(style);
 }
 const existing=host.querySelector('#handControlDetails');if(existing)existing.replaceWith(details);else host.append(details);
 apply(settings);
 return {root:details,apply,get settings(){return {...settings};}};
}
