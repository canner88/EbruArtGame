// A game-oriented color lab. Optical density and color-vision matrices are
// approximate screen models, not measured pigment spectra or clinical tests.
const cap=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
export const isHex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const rgb=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255);
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const srgb=v=>v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055;
const hex=cs=>'#'+cs.map(v=>Math.round(cap(v)*255).toString(16).padStart(2,'0')).join('');
const linear=v=>rgb(v).map(lin);
const lum=([r,g,b])=>.2126*r+.7152*g+.0722*b;
const identity={spread:1,opacity:1,density:1,affinity:1,softness:1,grain:1};
export function normalizeComponents(raw=[]){
 if(!Array.isArray(raw))return [];
 return raw.slice(0,5).filter(v=>v&&isHex(v.color)).map(v=>({color:v.color.toLowerCase(),weight:cap(typeof v.weight==='number'&&Number.isFinite(v.weight)?v.weight:0,0,100)}));
}
export function blendPigments(raw=[]){
 const combined=new Map();
 for(const {color,weight} of normalizeComponents(raw)){if(weight>0)combined.set(color,(combined.get(color)||0)+weight);}
 const total=[...combined.values()].reduce((a,b)=>a+b,0);
 if(!total)return null;
 const components=[...combined].map(([color,weight])=>({color,weight,fraction:weight/total}));
 if(components.length===1)return {color:components[0].color,components,traits:{...identity}};
 // Weighted optical density per channel approximates a subtractive blend.
 const refl=[0,1,2].map(i=>Math.exp(components.reduce((a,c)=>a+c.fraction*Math.log(Math.max(.002,linear(c.color)[i])),0)));
 const color=hex(refl.map(srgb));
 const diversity=cap((1-components.reduce((s,c)=>s+c.fraction*c.fraction,0))*1.5);
 const variance=components.reduce((s,c)=>s+c.fraction*Math.abs(lum(linear(c.color))-lum(refl)),0);
 const dark=cap(1-lum(refl));
 const round=v=>Math.round(v*1000)/1000;
 return {color,components,traits:{spread:round(1-.17*diversity-.13*dark*diversity),opacity:round(1-.07*diversity),
  density:round(1+.25*diversity*dark+.16*variance),affinity:round(1-.12*diversity+.12*variance),
  softness:round(1+.22*diversity+.15*variance),grain:round(1+.30*diversity+.25*variance)}};
}
export function contrastRatio(a,b){
 if(!isHex(a)||!isHex(b))return null;
 const [x,y]=[lum(linear(a)),lum(linear(b))].sort((p,q)=>q-p);
 return (x+.05)/(y+.05);
}
export const VISION_MODES=Object.freeze(['normal','protan','deutan','tritan','mono']);
const MATRICES={
 protan:[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],
 deutan:[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.011820,.042940,.968881]],
 tritan:[[1.255528,-.076749,-.178779],[-.078411,.930809,.147602],[.004733,.691367,.303900]]
};
export function simulateVision(color,mode='normal'){
 if(!isHex(color))return '#000000';
 if(mode==='mono')return hex([0,1,2].map(()=>srgb(lum(linear(color)))));
 const m=MATRICES[mode];if(!m)return color.toLowerCase();
 const source=linear(color);
 return hex(m.map(row=>srgb(cap(row.reduce((a,v,i)=>a+v*source[i],0)))));
}
function lab(color){
 const [r,g,b]=linear(color),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
function distance(a,b){const x=lab(a),y=lab(b);return Math.hypot(...x.map((n,i)=>n-y[i]));}
function hue(color){const [r,g,b]=rgb(color),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;if(d<.06)return null;let h=max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4;return ((h*60)%360+360)%360;}
export function harmonyLabel(a,b){
 const h=hue(a),j=hue(b);if(h===null||j===null)return 'Nötr eşlik';
 const q=Math.min(Math.abs(h-j),360-Math.abs(h-j));
 return q<42?'Benzer ton':q>143?'Tamamlayıcı':q>=95&&q<=143?'Üçlü ton adımı':'Serbest uyum';
}
export function analyzePalette(colors,mode='normal'){
 if(!Array.isArray(colors))return {colors:[],pairs:[],weak:[],recommendations:[]};
 mode=VISION_MODES.includes(mode)?mode:'normal';
 const list=colors.slice(0,10).map(x=>Array.isArray(x)?{name:String(x[0]).slice(0,40),color:x[1]}:typeof x==='string'?{color:x,name:x}:x).filter(x=>x&&isHex(x.color)).map(x=>({name:String(x.name||x.color).slice(0,40),color:x.color.toLowerCase(),preview:simulateVision(x.color,mode)}));
 const unique=list.filter((x,i)=>list.findIndex(y=>x.color===y.color)===i),pairs=[];
 for(let i=0;i<unique.length;i++)for(let j=i+1;j<unique.length;j++){
   const a=unique[i],b=unique[j],contrast=contrastRatio(a.preview,b.preview),delta=distance(a.preview,b.preview);
   pairs.push({a:a.color,b:b.color,names:[a.name,b.name],contrast,delta,harmony:harmonyLabel(a.color,b.color),weak:contrast<1.5||delta<.095});
 }
 pairs.sort((a,b)=>b.delta-a.delta||b.contrast-a.contrast);
 return {colors:unique,pairs,weak:pairs.filter(x=>x.weak),recommendations:pairs.filter(x=>!x.weak).slice(0,3),mode};
}
