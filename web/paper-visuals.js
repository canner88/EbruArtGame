const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function hash(x,y){let h=Math.imul(x+1,73856093)^Math.imul(y+1,19349663);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
export function paperSurfacePoint(u,v,{lift=0,tilt=0,wet=0,x=76,y=56,width=628,height=282,flex=.8}={}){
 const U=u-.5,V=v-.5,edge=Math.abs(V)*2,side=Math.abs(U)*2;
 const curl=lift*flex*edge**2.45,cornerTilt=tilt*U*edge*34,buckle=wet*flex*Math.sin(u*8.5+v*5)*Math.sin(v*Math.PI*2)*3.4;
 return {x:x+width/2+U*width*(1-.065*curl)-tilt*curveSign(V)*edge*6,y:y+height/2+V*height*(1-.23*curl)-curl*50+cornerTilt+buckle,height:Math.max(0,curl*40+cornerTilt+buckle),curl};
}
const curveSign=x=>x>=0?1:-1;
export function paperTexture(pixels,width,height,paper,{wet=0,blank=false}={}){
 const out=new Uint8ClampedArray(pixels.length),effect=paper.effect??{},tone=(effect.tone??'#f4eddf').match(/[0-9a-f]{2}/gi).slice(0,3).map(x=>parseInt(x,16));wet=clamp(wet);
 const fiber=effect.fiber??.7,tint=effect.retention??.94;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=4*(y*width+x),f=(Math.sin(y*.9+Math.sin(x*.065)*4)+Math.cos(x*.42+y*.18)*.7+(hash(x,y)-.5)*1.8)*fiber*2.7;
  const sheen=Math.exp(-Math.pow((x/width-.65+(y/height-.5)*.37)*7,2))*wet*8;
  for(let c=0;c<3;c++){const base=blank?tone[c]:pixels[i+c]*tint+tone[c]*(1-tint);out[i+c]=Math.round(base*(1-.12*wet)+f*(1.1-.3*wet)+sheen);}
  out[i+3]=255;
 }return out;
}
export function heatColor(delta){const t=clamp(delta/72);return [Math.round(60+195*t),Math.round(190-75*t),Math.round(130-115*t),Math.round(20+220*Math.sqrt(t))];}
export function paperFeedback(stats,defects){
 const tips={bubbles:'Kâğıdı merkezden yavaşça yaklaştır. İki ucu aynı yükseklikte tutarak havayı dışarı it.',smear:'Kâğıdı yukarı doğru dengeli kaldır. Yanal sürüklenmeyi ve ani çekişi azalt.',stains:'Kurutma alanını eksiksiz ve daha yavaş tara; nemi eşit dağıt.'};
 const names={bubbles:'Yerleştirme',smear:'Kaldırma',stains:'Kurutma'};
 const feedback=defects.map(d=>({label:names[d.code]??d.label,severity:d.severity,text:tips[d.code]??d.label}));
 if(!feedback.length)feedback.push({label:'Temiz baskı',severity:0,text:'Bir sonraki çalışmada da merkezden temas, dengeli kaldırma ve tam kurutma ritmini koru.'});
 return feedback;
}
