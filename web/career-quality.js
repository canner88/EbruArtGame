// v0.21: objective commission rubric, independent of artistic taste. Scores original tray pixels, not printed colour shifts.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const rgb=s=>String(s).match(/[0-9a-f]{2}/gi)?.slice(0,3).map(x=>parseInt(x,16))??[0,0,0];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const weights={color:.25,composition:.25,technique:.20,detail:.15,print:.15};
const stars=n=>n>=90?5:n>=75?4:n>=55?3:n>=35?2:n>0?1:0;
// A sampled edge orientation test distinguishes organic arcs from rectangular blocks / regular checkerboards.
export function analyzeCommission(pixels,width,height,order){
 const nx=Math.min(144,width),ny=Math.min(96,height),targets=order.colors.map(c=>rgb(c[1])),n=nx*ny;
 if(!pixels||width<2||height<2||pixels.length<width*height*4)return {ratios:[0,0],coverage:0,edges:0,curved:0,contrast:0};
 const colors=new Float32Array(n*3),coverage=new Uint8Array(48),count=[0,0];let lo=255,hi=0;
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const i=(Math.min(height-1,Math.floor((y+.5)*height/ny))*width+Math.min(width-1,Math.floor((x+.5)*width/nx)))*4,j=(y*nx+x)*3,c=[pixels[i],pixels[i+1],pixels[i+2]];
  colors.set(c,j);const l=.213*c[0]+.715*c[1]+.072*c[2];lo=Math.min(lo,l);hi=Math.max(hi,l);
  const d=targets.map(t=>dist(c,t)),k=d[0]<=d[1]?0:1;
  if(d[k]<58){count[k]++;coverage[Math.min(7,Math.floor(x*8/nx))+8*Math.min(5,Math.floor(y*6/ny))]=1;}
 }
 let edge=0,curved=0,total=0;const rowEdges=new Uint16Array(ny),colEdges=new Uint16Array(nx);
 for(let y=1;y<ny;y++)for(let x=1;x<nx;x++){const i=(y*nx+x)*3,delta=(j)=>Math.hypot(colors[i]-colors[j],colors[i+1]-colors[j+1],colors[i+2]-colors[j+2]);if(delta(i-3)>40)colEdges[x]++;if(delta(i-nx*3)>40)rowEdges[y]++;}
 const gridLines=[...colEdges].filter(v=>v>(ny-1)*.72).length,[horizontal]=[[...rowEdges].filter(v=>v>(nx-1)*.72).length];const grid=gridLines>=3&&horizontal>=3;
 for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){
  const i=(y*nx+x)*3,dx=Math.hypot(...[0,1,2].map(c=>colors[i+3+c]-colors[i-3+c])),dy=Math.hypot(...[0,1,2].map(c=>colors[i+nx*3+c]-colors[i-nx*3+c]));
  if(Math.max(dx,dy)>26){edge++;if(Math.min(dx,dy)>14&&Math.min(dx,dy)/Math.max(dx,dy)>.22)curved++;}
  total++;
 }
 return {grid,ratios:count.map(v=>v/n),coverage:coverage.reduce((a,b)=>a+b,0)/48,edges:edge/Math.max(1,total),curved:curved/Math.max(1,edge),contrast:(hi-lo)/255};
}
export function evaluateCommission({pixels,width,height,order,technique,worked=0,origin='legacy',paperQuality=0,fingerprint=''}){
 const s=analyzeCommission(pixels,width,height,order),colors=technique?.colors??[],shaping=['needle','comb','swirl','stir','air','mask','dispersant'].reduce((a,k)=>a+(technique?.tools?.[k]??0),0),distance=technique?.distance??0;
 const ratios=s.ratios,minRatio=Math.min(...ratios),total=ratios[0]+ratios[1],balance=total?1-Math.abs(ratios[0]-ratios[1])/total:0;
 const minColor=order.cycle>=6?.035:order.cycle>=3?.025:.018;
 const target=order.cycle>=6?.085:order.cycle>=3?.07:.045;
 const issues=[];
 if(origin!=='manual')issues.push('Serbest örnek veya eski taslak: sipariş için Yeni tekne ile kendi eserinizi başlayın.');
 if(worked<4||colors.length<2||shaping<1)issues.push('İki ayrı pigmenti kendin bırak ve biz, tarak veya kıvrımla biçimlendir.');
 if(minRatio<minColor)issues.push('İstenen iki rengin her birinden biraz daha geniş bir alan oluştur.');
 if(s.grid||s.edges<.018||s.curved<.11)issues.push('Düz blok veya köşeli ızgara yerine doğal halkalar ve kavisli pigment sınırları oluştur.');
 if(paperQuality<55)issues.push('Kâğıt aktarımı en az 55/100 olmalı.');
 const defs=[
  ['color','Renk uyumu',100*(.4*clamp(ratios[0]/target)+.4*clamp(ratios[1]/target)+.2*balance),order.colors.map((c,i)=>c[0]+': %'+(ratios[i]*100).toFixed(1)).join(' · ')+'; boş alan bırakabilirsin.'],
  ['composition','Desen ve kompozisyon',45*clamp(s.coverage/.38)+30*balance+25*clamp(s.contrast/.45),'Renk dengesi %'+Math.round(balance*100)+' · desenin farklı bölgelerine dağıt.'],
  ['technique','Alet hâkimiyeti',30*clamp(colors.length/2)+30*clamp(shaping/4)+20*clamp(distance/.35)+20*clamp(worked/10),'Renk bırakma ve şekillendirme birlikte değerlendirilir.'],
  ['detail','Pigment sınırları',55*clamp(s.curved/.33)+45*clamp(s.edges/.065),'Organik geçiş %'+Math.round(s.curved*100)+' · Kavisli, ince sınırlar hedeflenir.'],
  ['print','Baskı bütünlüğü',paperQuality,'Kâğıt aktarımı '+Math.round(paperQuality)+'/100.']
 ];
 const criteria=defs.map(([id,label,raw,feedback])=>{const score=Math.round(clamp(raw,0,100));return {id,label,score,stars:stars(score),weight:weights[id],feedback};});
 const rawScore=Math.round(criteria.reduce((a,c)=>a+c.score*c.weight,0));const score=origin!=='manual'||s.grid||s.edges<.018||s.curved<.11?Math.min(49,rawScore):rawScore;
 if(score<(order.cycle>=6?78:order.cycle>=3?65:55))issues.push('Genel kalite hedefi henüz karşılanmadı.');
 if(order.cycle>=3&&criteria.find(c=>c.id==='detail').score<(order.cycle>=6?72:55))issues.push('İleri sipariş daha ince ve organik sınırlar istiyor.');
 return {orderKey:order.key,score,stars:stars(score),criteria,eligible:issues.length===0,issues,reason:issues.length?issues.join(' '):'Sipariş hazır. Renk, teknik ve baskı hedeflerini karşıladın.',colorScore:criteria[0].score,ratios,fingerprint,metrics:s};
}
export function evaluateLessonResult({lesson,paperQuality}){
 const step=lesson?.step??0,complete=!!lesson?.complete,score=complete?Math.round(70+30*clamp(paperQuality/100)):Math.round(clamp((step-1)/4)*70+20*clamp(paperQuality/100));
 const criterion=(id,label,score,feedback)=>({id,label,score,stars:stars(score),feedback});
 return {score,stars:stars(score),eligible:complete,reason:complete?'Ders başarıyla tamamlandı. Şimdi ilk müşteri siparişine hazırsın.':lesson?.message??'Ders adımlarını tamamla.',
 criteria:[criterion('steps','Ders adımları',complete?100:Math.round(clamp((step-1)/4)*100),complete?'İstenen pigment ve araç hareketleri tamamlandı.':lesson?.message??'Dersi başlat.'),criterion('print','Baskı bütünlüğü',paperQuality,'Baskı kalitesi; kariyer renk hedefi kullanılmaz.')]};
}
