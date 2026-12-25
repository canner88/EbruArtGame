import { makeBattal } from './engine.js';
export const THEMES = {
  osmanli: {name:'Osmanlı', subtitle:'İznik Atölyesi', glyph:'✺', title:'Lacivert ve mercan', description:'Çini tonları, çiçeksi ritimler ve sıcak ahşapla esinlenen bir tekne.', accent:'#e4bd7a', bg:'#142b35', panel:'#203847', table:'#173846', wood:'#735037', rim:'#b99a64', ornament:'#5a9baa', foot:'#192934', palette:[['Lacivert','#123b63'],['Mercan','#b7463d'],['Turkuaz','#3c8e9c'],['Adaçayı','#72967a'],['Altın','#c7a35f'],['Fildişi','#f3ead4'],['Koyu mürekkep','#182b3d']], recipe:'Çini bahçesi', pattern:'flower'},
  iran: {name:'İran', subtitle:'İsfahan Atölyesi', glyph:'✷', title:'Firuze bahçesi', description:'Firuze, lapis ve altın tonları; yıldızlı geometrik desenlerden esinlenen bir ortam.', accent:'#e0c16e', bg:'#102f32', panel:'#174240', table:'#10504e', wood:'#664b35', rim:'#ba9450', ornament:'#e2be6f', foot:'#14282f', palette:[['Firuze','#1a9796'],['Lapis','#233b87'],['Safran','#deab34'],['Nar','#9e3548'],['Nefrit','#3e7761'],['Krem','#f4e6ca'],['Lacivert','#122d51']], recipe:'Yıldızlı bahçe', pattern:'star'},
  cin: {name:'Çin', subtitle:'Mürekkep Atölyesi', glyph:'☁', title:'Mürekkep ve bulut', description:'Kırmızı lake, mürekkep, seladon ve bulut biçimli süslerden esinlenen bir tekne.', accent:'#e2a65e', bg:'#30231f', panel:'#49312b', table:'#60312a', wood:'#73332d', rim:'#cc9e52', ornament:'#d8b46d', foot:'#291d1b', palette:[['Mürekkep','#20262b'],['Vermilyon','#b92e34'],['Seladon','#79a99a'],['Porselen','#eee9d9'],['Yeşim','#397864'],['Altın','#c79f50'],['Kızıl kahve','#78443f']], recipe:'Bulut izleri', pattern:'cloud'},
  japon: {name:'Japonya', subtitle:'Sumi Atölyesi', glyph:'◉', title:'Sessiz su', description:'Sumi mürekkebi, indigo, doğal kâğıt ve sakin halka desenlerinden esinlenen minimal bir atölye.', accent:'#ddc6a2', bg:'#222c31', panel:'#313b3e', table:'#454e52', wood:'#78634c', rim:'#bca88b', ornament:'#b8c5c1', foot:'#20272a', palette:[['Sumi','#272a2d'],['İndigo','#304b69'],['Gri mavi','#78919e'],['Kızıl güneş','#ad4f40'],['Kâğıt','#eee8dc'],['Taş','#a7a59a'],['Sedir','#685644']], recipe:'Mürekkep halkaları', pattern:'wave'},
  hint: {name:'Hindistan', subtitle:'Renk Atölyesi', glyph:'❋', title:'Baharat ve mücevher', description:'Safran, pembe, tavuskuşu yeşili ve mandala benzeri ışınsal süslerden esinlenen canlı bir tekne.', accent:'#f3ba63', bg:'#3b202e', panel:'#503141', table:'#793f58', wood:'#663c34', rim:'#d9a74a', ornament:'#f3c45d', foot:'#2e2029', palette:[['Safran','#e4a833'],['Rani pembesi','#b33371'],['Tavuskuşu','#1e827f'],['Mor','#6b408a'],['Kırmızı','#c25039'],['Lapis','#304b92'],['Krem','#f9e3b5']], recipe:'Işınsal renk', pattern:'radial'},
  arabic: {name:'Arap',subtitle:'Arabesk Atölyesi',glyph:'✦',title:'Koyu suyun anlatısı',description:'Koyu zemin, sıcak altın, lapis ve özgün arabesk ritimleri. Çağdaş anlatı ebrusu ve Arap bezeme sanatı esini.',accent:'#e4c18a',bg:'#1b1727',panel:'#2e253b',table:'#292441',wood:'#554133',rim:'#c2a06d',ornament:'#d7b76b',foot:'#221a29',base:'#10101a',palette:[['Altın','#e9ac42'],['Lapis','#274ea0'],['Mor','#694095'],['Krem','#eee1c8'],['Mercan','#c05939'],['Zümrüt','#328277'],['Koyu mürekkep','#13121a']],recipe:'Koyu su arabeski',pattern:'arabesque'}
};
export const THEME_KEYS=Object.keys(THEMES);
function rand(seed){let s=seed>>>0;return()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};}
export function themeArtwork(m,key,seed=42){
 const t=THEMES[key],colors=t.palette.map(x=>x[1]),w=m.w,h=m.h,rnd=rand(seed),d=(x,y,r,c)=>m.drop(x*w,y*h,r*h,colors[c%colors.length]);
 if(key==='arabic'){
   // Original sample, not a reproduction of the reference artwork; free/lesson trays stay blank and dark.
   m.liquidGround([colors[6],colors[1],colors[6],colors[2],colors[0],colors[6],colors[3],colors[4],colors[6]],seed,.90);
   for(let i=0;i<30;i++){const a=i*Math.PI/15,r=.18+.22*rnd(),x=.55+Math.cos(a)*r*h/w,y=.48+Math.sin(a)*r;d(x,y,.022+.035*rnd(),i%5);if(i%2===0)d(x,y,.012,6);}
   m.rake('horizontal',Math.max(5,h*.085),h*.085);m.combWhole('vertical',Math.max(4,h*.041),h*.10);
   for(const [x,y,r,s] of [[.30,.32,.25,.85],[.65,.62,.33,-.91],[.76,.22,.22,.62],[.49,.49,.43,.88]])m.swirl(w*x,h*y,h*r,s);
   return m;
 }
 const grounds={osmanli:[0,2,1,0,4,2,5,6],iran:[0,1,4,0,2,1,5,6],cin:[3,0,3,4,3,1,5,6],japon:[4,0,4,1,4,2,4,5],hint:[0,1,2,3,4,2,0,6]};
 const selection=grounds[key].map(i=>colors[i]);m.liquidGround(selection,seed,key==='japon'?.55:key==='cin'?.86:1.11);
 // Pigment droplets are layered independently of the underlying fine veins.
 if(key==='japon'){
   for(let i=0;i<8;i++){const x=.06+rnd()*.88,y=.08+rnd()*.84,r=.070+rnd()*.12;d(x,y,r,0);d(x,y,r*.83,4);d(x,y,r*.69,1);d(x,y,r*.53,4);d(x,y,r*.38,2);}
   m.rake('horizontal',Math.max(5,h*.11),h*.035);
   for(let i=0;i<3;i++)m.swirl(w*(.12+rnd()*.76),h*(.12+rnd()*.76),h*.25,.35);
 }else{
   for(let i=0;i<21;i++){let x=.04+rnd()*.92,y=.05+rnd()*.9,r=.046+rnd()*.105;d(x,y,r,(i*3+(key==='cin'?3:0))%colors.length);if(i%2===0)d(x,y,r*.58,(i+2)%colors.length);if(i%5===0)d(x,y,r*.26,colors.length-1);}
   // Dense veins, figure-eight curls and narrow comb teeth, rather than isolated flat icons.
   if(key==='osmanli'){m.rake('horizontal',Math.max(6,h*.15),h*.20);m.combWhole('vertical',Math.max(5,h*.046),h*.13);for(let i=0;i<7;i++)m.swirl(w*(.08+rnd()*.84),h*(.08+rnd()*.84),h*(.19+rnd()*.23),i%2?.77:-.77);}
   if(key==='iran'){m.combWhole('vertical',Math.max(5,h*.034),h*.23);m.combWhole('horizontal',Math.max(6,h*.064),h*.12,h*.02);for(let i=0;i<4;i++)m.swirl(w*(.15+rnd()*.7),h*(.15+rnd()*.7),h*.22,.58);}
   if(key==='cin'){m.rake('horizontal',Math.max(5,h*.13),h*.17);for(let i=0;i<6;i++)m.swirl(w*(.06+rnd()*.88),h*(.06+rnd()*.88),h*(.20+rnd()*.18),i%2?.83:-.83);}
   if(key==='hint'){m.combWhole('horizontal',Math.max(5,h*.04),h*.20);m.rake('vertical',Math.max(5,h*.12),h*.15);for(let i=0;i<7;i++)m.swirl(w*(.10+rnd()*.8),h*(.10+rnd()*.8),h*(.19+rnd()*.20),i%2?.94:-.94);}
 }
 return m;
}
// Decorative, procedurally drawn motifs used only as visual inspirations.
export function motifCanvas(theme){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle=theme.table;g.fillRect(0,0,512,512);g.strokeStyle=theme.ornament;g.fillStyle=theme.ornament;g.lineWidth=1.4;g.globalAlpha=.135;
 const line=(a,b,d,e)=>{g.beginPath();g.moveTo(a,b);g.lineTo(d,e);g.stroke();};
 for(let y=-64;y<=512;y+=128)for(let x=-64;x<=512;x+=128){
  g.save();g.translate(x+64,y+64);
  if(theme.pattern==='flower'){for(let j=0;j<8;j++){g.save();g.rotate(j*Math.PI/4);g.beginPath();g.ellipse(0,21,10,25,0,0,Math.PI*2);g.stroke();g.restore();}g.beginPath();g.arc(0,0,6,0,Math.PI*2);g.fill();}
  else if(theme.pattern==='star'){g.beginPath();for(let j=0;j<16;j++){let a=j*Math.PI/8,r=j%2?18:42;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.stroke();g.strokeRect(-30,-30,60,60);g.rotate(Math.PI/4);g.strokeRect(-30,-30,60,60);}
  else if(theme.pattern==='cloud'){for(let j=0;j<3;j++){g.beginPath();g.arc(-20+j*20,0,18,Math.PI,Math.PI*2);g.stroke();}line(-38,2,38,2);line(-20,13,20,13);}
  else if(theme.pattern==='arabesque'){for(let j=0;j<8;j++){g.save();g.rotate(j*Math.PI/4);g.beginPath();g.moveTo(0,4);g.bezierCurveTo(-21,15,25,31,0,47);g.bezierCurveTo(-15,30,-10,19,0,4);g.stroke();g.restore();}g.strokeRect(-34,-34,68,68);g.rotate(Math.PI/4);g.strokeRect(-34,-34,68,68);}
  else if(theme.pattern==='wave'){for(let j=0;j<4;j++){g.beginPath();g.arc(0,20,j*10+12,Math.PI,Math.PI*2);g.stroke();}}
  else {for(let j=0;j<12;j++){g.save();g.rotate(j*Math.PI/6);g.beginPath();g.moveTo(0,7);g.quadraticCurveTo(20,20,0,44);g.quadraticCurveTo(-20,20,0,7);g.stroke();g.restore();}g.beginPath();g.arc(0,0,10,0,Math.PI*2);g.stroke();}
  g.restore();
 }return c;
}
