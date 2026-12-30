// Procedural, seeded ebru recipes. Coordinates are normalized tray fractions;
// all pigment is deposited/shaped by the actual artwork engine, not texture generation.
export const AUTO_STYLES={battal:'Battal',gelgit:'Gelgit',tarakli:'Taraklı',hatip:'Hatip · halkalı motif',cicek:'Çiçek kompozisyonu',rastgele:'Sürpriz'};
const clamp=(v,lo=.04,hi=.96)=>Math.max(lo,Math.min(hi,v));
function rng(seed){let s=(Number(seed)||1)>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};}
const point=(x,y)=>({x:clamp(x),y:clamp(y)});
export function makeAutoPlan(style='battal',seed=1,palette=[],aspect=1.5){
 const next=rng(seed),colors=[...new Set(palette.filter(x=>/^#[0-9a-f]{6}$/i.test(x)))];if(colors.length<2)colors.push('#173b63','#b7463d','#5f9580');
 const choices=['battal','gelgit','tarakli','hatip','cicek'];if(style==='rastgele')style=choices[Math.floor(next()*choices.length)];if(!choices.includes(style))style='battal';
 const base=colors.slice(0,Math.min(5,colors.length)),pick=i=>base[(i+Math.floor(next()*base.length))%base.length],ops=[];
 const drop=(x,y,r,color)=>ops.push({tool:'drop',...point(x,y),radius:r,color});const spray=(x,y,r,color)=>ops.push({tool:'spray',...point(x,y),radius:r,color});
 const stroke=(tool,points,r,variant)=>ops.push({tool,points:points.map(p=>point(...p)),radius:r,variant});
 // Aspect-adjusted staggered positions, but seed jitter breaks checkerboard regularity.
 const cols=Math.max(3,Math.min(7,Math.round(5*Math.sqrt(aspect)))),rows=Math.max(3,Math.min(7,Math.round(6/Math.sqrt(aspect))));
 if(style!=='cicek'&&style!=='hatip'){
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const x=(i+.5+(j%2?.12:-.12)+(next()-.5)*.32)/cols,y=(j+.5+(next()-.5)*.32)/rows;
   drop(x,y,.205+next()*.045,pick(i+j));if((i+j)%3===0)drop(x,y,.065+next()*.035,pick(i+j+1));
  }
  // Second smaller layer fills staggered gaps with a fresh contrasting pigment.
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const x=clamp((i+(next()-.5)*.26)/cols),y=clamp((j+(next()-.5)*.28)/rows);
   drop(x,y,.085+next()*.038,pick(i+2*j+1));
  }
  if(style==='gelgit'||style==='tarakli'){
   for(let row=1;row<=4;row++){const y=row/5,line=Array.from({length:15},(_,i)=>[.06+.88*i/14,y+Math.sin(i*.42)*.012]);if(row%2)line.reverse();stroke('needle',line,style==='tarakli'?.052:.075);}
  }
  if(style==='tarakli'){
   for(let j=0;j<3;j++){const x=(j+.5)/3,line=Array.from({length:13},(_,i)=>[x,.055+.89*i/12]);stroke('comb',line,clamp(aspect*.105,.072,.20),'comb-fine');}
  }
 }else{
  // An original layout following traditional layered field -> nested disks -> stylus shaping.
  // No copying of the reference artwork. Light/dark ranking uses the current palette.
  const luminosity=c=>[1,3,5].map((i,j)=>parseInt(c.slice(i,i+2),16)*[.2126,.7152,.0722][j]).reduce((a,b)=>a+b,0);
  const sorted=[...colors].sort((a,b)=>luminosity(b)-luminosity(a)),light=sorted[0],mid=sorted[Math.min(2,sorted.length-1)],dark=sorted.at(-1),accent=colors.find(c=>c!==light&&c!==dark&&c!==mid)??base[1];
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){const x=(i+.5+(next()-.5)*.3)/4,y=(j+.5+(next()-.5)*.3)/3;spray(x,y,.12,mid);spray(x,y,.11,light);}
  const ring=(x,y,r,list)=>list.forEach((c,i)=>drop(x,y,r*(1-i*.21),c));
  if(style==='hatip'){
   // Three original rosette/leaf compositions over a restrained combed field.
   for(let i=0;i<2;i++)stroke('comb',Array.from({length:10},(_,j)=>[.28+i*.44,.07+.86*j/9]),.075,'comb-fine');
   const centers=[[.26,.34],[.71,.30],[.50,.71]];
   for(let i=0;i<centers.length;i++){const [x,y]=centers[i],r=.155;ring(x,y,r,[accent,light,dark,mid]);
    const n=i===1?5:4,rx=.105/Math.sqrt(aspect),ry=.105*Math.sqrt(aspect);
    for(let k=0;k<n;k++){const a=k*2*Math.PI/n+(i*.28),t=Array.from({length:5},(_,j)=>[x+Math.cos(a)*rx*(1-j/4),y+Math.sin(a)*ry*(1-j/4)]);stroke('needle',t,.038);}
   }
  }else{
   // Two asymmetric blooms, leaf pairs and fine curved stems, separate from the sampled video layout.
   for(const [x,y,scale] of [[.37,.28,1],[.67,.43,.75]]){
    ring(x,y,.16*scale,[accent,dark,light,accent]);for(let k=0;k<5;k++){const a=k*2*Math.PI/5,rx=.115*scale/Math.sqrt(aspect),ry=.115*scale*Math.sqrt(aspect);stroke('needle',Array.from({length:5},(_,j)=>[x+Math.cos(a)*rx*(1-j/4),y+Math.sin(a)*ry*(1-j/4)]),.036);}
    drop(x,y+.13*scale,.055,dark);stroke('needle',[[x,y+.13*scale],[x-.015,y+.20*scale],[x+.014,y+.29*scale],[x-.025,y+.40*scale],[x-.05,y+.52*scale]],.036);
    for(const [dx,dy,sign] of [[-.09,.28,-1],[.09,.34,1]]){const lx=x+dx*scale,ly=y+dy*scale;ring(lx,ly,.075*scale,[mid,dark]);stroke('needle',[[lx,ly],[lx+sign*.045,ly-.025],[lx+sign*.09,ly-.055]],.035);stroke('needle',[[lx,ly],[x,y+dy*scale]],.035);}
   }
  }
 }
 return {style,seed:Number(seed)>>>0,steps:ops,actionCount:ops.reduce((n,s)=>n+(s.points?.length-1||1),0)};
}
