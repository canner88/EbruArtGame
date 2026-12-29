import {PaperTransferSession,simulatePaperTransfer,consumePaperFilm,DRY_COLS,DRY_ROWS,DRY_COUNT} from './paper-transfer.js';
import {PAPER_EDGES,paperEdgeName,frontContact,edgeMotion} from './paper-contact.js';
import {paperTexture,paperSurfacePoint} from './paper-visuals.js';
import {buildPaperProof,PROOF_CSS} from './paper-proof-ui.js';
const CW=780,CH=392,TX=70,TY=51,TW=640,TH=292;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const CSS=`
.paper-transfer-dialog{border:1px solid #a78b5f88;border-radius:13px;padding:18px;width:min(850px,calc(100% - 24px));max-height:93dvh;overflow:auto;background:#14262b;color:#f2e5cd;box-shadow:0 24px 84px #000a}
.paper-transfer-edge-controls{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin:6px 0;font-size:11px;color:#e6d2ad}.paper-transfer-edge-controls button{background:#243b40;color:#ddc7a0;border:1px solid #d6b77b60;border-radius:5px;padding:4px 8px;cursor:pointer}.paper-transfer-edge-controls button[aria-pressed=true]{background:#d8b779;color:#14242b}.paper-transfer-edge-controls button:disabled{opacity:.65;cursor:default}.paper-transfer-dialog [hidden]{display:none!important}.paper-transfer-dialog::backdrop{background:#071015bb;backdrop-filter:blur(4px)}
.paper-transfer-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.paper-transfer-head h2{font:400 25px Georgia,serif;margin:4px 0 8px}.paper-transfer-head p{margin:0;color:#d2b882;letter-spacing:.10em;font-size:10px}.paper-transfer-head button{background:transparent;color:inherit;border:1px solid #ffffff33;border-radius:6px;padding:4px 10px;font-size:22px}
.paper-transfer-steps{display:flex;gap:5px;list-style:none;margin:0 0 8px;padding:0}.paper-transfer-steps li{flex:1;padding:6px;border:1px solid #ffffff22;background:#ffffff04;border-radius:5px;font-size:11px;text-align:center;color:#b3c0b7}.paper-transfer-steps .active{border-color:#c8a86a;color:#f2d69a;background:#d5b3721a}.paper-transfer-steps .done{color:#a7d7ba}
.paper-transfer-canvas{display:block;width:100%;height:auto;touch-action:none;border-radius:7px;border:1px solid #c7a5764d;background:#293b3c;cursor:grab;outline-offset:2px}.paper-transfer-canvas:active{cursor:grabbing}.paper-transfer-canvas:focus-visible{outline:2px solid #dbb975}
.paper-transfer-meter{height:5px;background:#050c0f;border-radius:9px;overflow:hidden;margin:9px 0 4px}.paper-transfer-meter span{display:block;height:100%;width:0;background:linear-gradient(90deg,#8ab0a7,#e4bd74);transition:width .08s linear}.paper-transfer-caption{display:flex;justify-content:space-between;gap:10px;color:#e6d2ad;font-size:12px;line-height:1.45;min-height:38px}
.paper-transfer-actions{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px}.paper-transfer-actions button{cursor:pointer;border:1px solid #d6b77b70;border-radius:6px;padding:9px 12px;background:#d7b37422;color:#ffe9c4;font-size:13px}.paper-transfer-actions button:last-child{background:#d7b374;color:#1b2429;font-weight:700}.paper-transfer-actions button:disabled{opacity:.42;cursor:not-allowed}.paper-transfer-actions small{font-size:10px;color:#b0beb5}.paper-transfer-status{font-size:11px;color:#e4bf78;margin-top:5px}
@media(max-width:580px){.paper-transfer-dialog{padding:10px}.paper-transfer-head h2{font-size:20px}.paper-transfer-caption{flex-direction:column;gap:2px}.paper-transfer-actions button{font-size:11px;padding:8px}}
`;
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
function preview(pixels,width,height){
 const c=document.createElement('canvas');c.width=Math.min(600,width);c.height=Math.max(1,Math.round(c.width*height/width));
 const cx=c.getContext('2d'),data=cx.createImageData(c.width,c.height);
 for(let y=0;y<c.height;y++){const sy=Math.min(height-1,Math.floor((y+.5)*height/c.height));for(let x=0;x<c.width;x++){const sx=Math.min(width-1,Math.floor((x+.5)*width/c.width));const i=(sy*width+sx)*4,o=(y*c.width+x)*4;data.data[o]=pixels[i];data.data[o+1]=pixels[i+1];data.data[o+2]=pixels[i+2];data.data[o+3]=255;}}
 cx.putImageData(data,0,0);return c;
}
function textured(image,paper,wet=0,blank=false){const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const cx=c.getContext('2d');const data=image.getContext('2d').getImageData(0,0,image.width,image.height);const bytes=paperTexture(data.data,c.width,c.height,paper,{wet,blank});cx.putImageData(new ImageData(bytes,c.width,c.height),0,0);return c;}
function sheetMesh(ctx,texture,wetTexture,shape,placement){const rows=24,cols=8;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=i/cols,b=(i+1)/cols,c=j/rows,d=(j+1)/rows;
 const p=paperSurfacePoint(a,c,shape),q=paperSurfacePoint(b,c,shape),r=paperSurfacePoint(a,d,shape),s=paperSurfacePoint(b,d,shape);
 const wet=placement?frontContact((a+b)/2,(c+d)/2,shape.contact,shape.tilt,shape.edge):1;
 const tex=wet>.35?wetTexture:texture;ctx.save();ctx.beginPath();ctx.moveTo(p.x-.45,p.y-.45);ctx.lineTo(q.x+.65,q.y-.45);ctx.lineTo(s.x+.65,s.y+.65);ctx.lineTo(r.x-.45,r.y+.65);ctx.closePath();ctx.clip();
 ctx.transform(q.x-p.x,q.y-p.y,r.x-p.x,r.y-p.y,p.x,p.y);ctx.drawImage(tex,a*tex.width,c*tex.height,(b-a)*tex.width,(d-c)*tex.height,-.008,-.012,1.027,1.040);ctx.restore();
 }
 ctx.beginPath();for(let i=0;i<=24;i++){const p=paperSurfacePoint(i/24,0,shape);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}for(let i=1;i<=24;i++){const p=paperSurfacePoint(1,i/24,shape);ctx.lineTo(p.x,p.y);}for(let i=23;i>=0;i--){const p=paperSurfacePoint(i/24,1,shape);ctx.lineTo(p.x,p.y);}for(let i=23;i>=0;i--){const p=paperSurfacePoint(0,i/24,shape);ctx.lineTo(p.x,p.y);}ctx.closePath();const shade=ctx.createLinearGradient(0,shape.y,0,shape.y+shape.height);shade.addColorStop(0,'rgba(63,46,30,'+Math.min(.23,shape.lift*.23)+')');shade.addColorStop(.22,'rgba(63,46,30,0)');shade.addColorStop(.7,'rgba(63,46,30,0)');shade.addColorStop(1,'rgba(63,46,30,'+Math.min(.17,shape.lift*.17)+')');ctx.fillStyle=shade;ctx.fill();ctx.strokeStyle='#cdbb99';ctx.lineWidth=.65;ctx.stroke();
}
function spentPreview(bath,image,paper,background){const c=document.createElement('canvas');c.width=bath.width;c.height=bath.height;const a=bath.getContext('2d').getImageData(0,0,c.width,c.height).data,b=image.getContext('2d').getImageData(0,0,c.width,c.height).data;const result=consumePaperFilm({pixels:a,preparedPixels:b,width:c.width,height:c.height,paper,background:typeof background==='string'?background:'#ece5d3'});c.getContext('2d').putImageData(new ImageData(result.pixels,c.width,c.height),0,0);return c;}
function drawSpentFilm(ctx,spent,edge,p,tilt){const cols=16,rows=12;for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const a=frontContact((x+.5)/cols,(y+.5)/rows,p,tilt,edge);if(a<.005)continue;ctx.save();ctx.globalAlpha=a;ctx.drawImage(spent,x*spent.width/cols,y*spent.height/rows,spent.width/cols,spent.height/rows,TX+x*TW/cols,TY+y*TH/rows,TW/cols+.3,TH/rows+.3);ctx.restore();}}
function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function drawHand(ctx,x,y,side,angle=0){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle*side);ctx.scale(side,1);
 // Original shaded hand illustration with individual rounded phalanges and soft cuff contact.
 const sleeve=ctx.createLinearGradient(0,-20,0,20);sleeve.addColorStop(0,'#668181');sleeve.addColorStop(.46,'#425f62');sleeve.addColorStop(1,'#24393e');ctx.fillStyle=sleeve;rounded(ctx,-68,-20,45,40,8);ctx.fill();
 const skin=ctx.createLinearGradient(0,-20,0,20);skin.addColorStop(0,'#e2bd9f');skin.addColorStop(.48,'#d6a789');skin.addColorStop(.8,'#b98062');skin.addColorStop(1,'#946348');ctx.fillStyle=skin;rounded(ctx,-32,-18,38,36,12);ctx.fill();ctx.strokeStyle='#8e5c4140';ctx.lineWidth=.65;ctx.stroke();
 for(let i=0;i<4;i++){const yy=-15+i*7.2,len=25-i*2;const finger=ctx.createLinearGradient(0,yy,0,yy+8);finger.addColorStop(0,'#efc6aa');finger.addColorStop(.56,'#d5a284');finger.addColorStop(1,'#ae7458');ctx.fillStyle=finger;rounded(ctx,-5,yy,len,7.6,3.8);ctx.fill();ctx.fillStyle='#edc8b689';rounded(ctx,len-11,yy+1.1,6.4,4.7,2);ctx.fill();ctx.strokeStyle='#9d69534f';ctx.beginPath();ctx.moveTo(3,yy+1);ctx.lineTo(3,yy+6.7);ctx.stroke();}
 ctx.fillStyle=skin;rounded(ctx,-19,6,25,11,5);ctx.fill();ctx.strokeStyle='#9d695366';ctx.stroke();ctx.restore();
}
export function openPaperTransfer(options={}){
 const {onCancel,onError}=options;let cancelled=false;const reported=new Set();
 const safeCancel=()=>{if(cancelled)return;cancelled=true;try{onCancel?.();}catch(error){safeError(error);}};
 const safeError=error=>{if(reported.has(error))return;reported.add(error);try{onError?.(error);}catch(hookError){console.error(hookError);}};
 try{return mountPaperTransfer({...options,onCancel:safeCancel,onError:safeError});}catch(error){safeCancel();safeError(error);throw error;}
}
function mountPaperTransfer({pixels,width,height,paper,bathPixels=null,background='#ece5d3',onComplete,onCancel,onError,onSound,autoAccept=typeof location!=='undefined'&&new URLSearchParams(location.search).get('desktopQA')==='1'}){
 if(pixels?.length!==width*height*4)throw new TypeError('Geçersiz kâğıt görüntüsü');
 const session=new PaperTransferSession(),image=preview(pixels,width,height),bathImage=bathPixels?.length===pixels.length?preview(bathPixels,width,height):image,spent=spentPreview(bathImage,image,paper,background),tone=paper.effect?.tone??'#f4eddf';
 const blankDry=textured(image,paper,0,true),blankWet=textured(image,paper,1,true),printWet=textured(image,paper,1),printDry=textured(image,paper,0);
 const dialog=el('dialog','paper-transfer-dialog');dialog.setAttribute('aria-label','Kâğıt aktarımı atölyesi');
 const style=el('style');style.textContent=CSS+PROOF_CSS;dialog.appendChild(style);
 const header=el('div','paper-transfer-head'),title=el('div');title.append(el('p','','KÂĞIT ATÖLYESİ · '+paper.name),el('h2','','Eserini kâğıda aktar'));const close=el('button','','×');close.type='button';close.setAttribute('aria-label','Aktarımı iptal et');header.append(title,close);
 const steps=el('ol','paper-transfer-steps');for(const label of ['01 · Yerleştir','02 · Kaldır','03 · Kurut'])steps.appendChild(el('li','',label));
 const edgeControls=el('div','paper-transfer-edge-controls'),edgeLabel=el('span','','Temas kenarı:'),edgeButtons=[];edgeControls.append(edgeLabel);for(const edge of PAPER_EDGES){const b=el('button','',paperEdgeName(edge));b.type='button';b.dataset.edge=edge;b.addEventListener('click',()=>{session.setEdge(edge);update();});edgeButtons.push(b);edgeControls.append(b);}
 const canvas=el('canvas','paper-transfer-canvas');canvas.width=CW;canvas.height=CH;canvas.tabIndex=0;canvas.setAttribute('aria-label','Kâğıdın iki ucunu kontrollü hareket ettirme alanı');canvas.setAttribute('role','application');const ctx=canvas.getContext('2d');
 const meter=el('div','paper-transfer-meter'),fill=el('span');meter.append(fill);
 const captions=el('div','paper-transfer-caption'),instruction=el('span'),progressText=el('b');captions.append(instruction,progressText);
 const actions=el('div','paper-transfer-actions'),assist=el('button','','Yavaşça ilerlet'),keyHint=el('small','','Alternatif kontrol: Enter veya ok tuşları · 3 kısa adım'),finish=el('button','','Aktarımı tamamla');assist.type=finish.type='button';actions.append(assist,keyHint,finish);
 const status=el('p','paper-transfer-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');dialog.append(header,steps,edgeControls,canvas,meter,captions,actions,status);document.body.appendChild(dialog);
 let ended=false,gesture=null,raf=0,dryCursor=null,pendingResult=null;
 const palette={place:'Seçilen kenardan başlayarak kâğıdı tekneye yavaşça yatır. Temas çizgisini içeriye doğru ilerlet.',lift:'Seçilen kenardan ters yöne doğru yavaşça çek. Açılan su yüzeyinde kâğıda geçen pigment azalır.',dry:'Kâğıdın tüm yüzeyini nem eşit dağılana kadar yavaşça tara. Her bölüm kurudukça koyu görünüm açılır.'};
 function draw(){
  const p=session.progress,phase=session.phase;
  ctx.clearRect(0,0,CW,CH);const bg=ctx.createLinearGradient(0,0,CW,CH);bg.addColorStop(0,'#2d4748');bg.addColorStop(1,'#1a2b31');ctx.fillStyle=bg;ctx.fillRect(0,0,CW,CH);
  ctx.fillStyle='#6f6049';rounded(ctx,TX-10,TY-10,TW+20,TH+20,16);ctx.fill();ctx.strokeStyle='#d0b27a';ctx.lineWidth=3;ctx.stroke();
  ctx.save();rounded(ctx,TX,TY,TW,TH,5);ctx.clip();ctx.fillStyle='#20383e';ctx.fillRect(TX,TY,TW,TH);
  if(phase!=='dry'&&phase!=='complete'){ctx.drawImage(bathImage,TX,TY,TW,TH);if(phase==='lift')drawSpentFilm(ctx,spent,session.contact.liftEdge,p,session.tilt);ctx.fillStyle='#151f2740';ctx.fillRect(TX,TY,TW,TH);ctx.strokeStyle='#fff6';ctx.lineWidth=1;for(let j=0;j<5;j++){ctx.beginPath();ctx.moveTo(TX+3,TY+10+j*4);ctx.quadraticCurveTo(TX+TW*.7,TY+13+j*4,TX+TW-3,TY+10+j*4);ctx.stroke();}}
  else{ctx.fillStyle='#755c3b';ctx.fillRect(TX,TY,TW,TH);for(let i=0;i<16;i++){ctx.strokeStyle=i%2?'#61472d':'#8f7754';ctx.beginPath();ctx.moveTo(TX,TY+i*20);ctx.lineTo(TX+TW,TY+i*20);ctx.stroke();}}
  ctx.restore();
  if(phase==='place'||phase==='lift'){
   const lift=phase==='place'?1-p:p,tilt=session.tilt,sheetX=TX+6,sheetW=TW-12,sheetY=TY+5,sheetH=TH-10;
   const shape={lift,tilt,wet:phase==='place'?p:1,contact:p,stage:phase,edge:session.contact[phase+'Edge'],x:sheetX,y:sheetY,width:sheetW,height:sheetH,flex:clamp(.60+(paper.effect.fiber??.7)*.16,.65,.94)};

   ctx.save();ctx.shadowColor='#0009';ctx.shadowBlur=10+lift*14;ctx.fillStyle='#16242899';ctx.fillRect(sheetX+5,sheetY+6+lift*12,sheetW-10,sheetH-10);ctx.restore();
   sheetMesh(ctx,phase==='place'?blankDry:printWet,phase==='place'?blankWet:printWet,shape,phase==='place');
   // Opposite edges are visibly grasped while the centre contacts or releases.
   const axis=shape.edge==='left'||shape.edge==='right';const grip=shape.edge==='bottom'||shape.edge==='right'?.88:.12;const left=paperSurfacePoint(axis?grip:0,axis?0:grip,shape),right=paperSurfacePoint(axis?grip:1,axis?1:grip,shape);drawHand(ctx,left.x+7,left.y,1,tilt*.18);drawHand(ctx,right.x-7,right.y,-1,-tilt*.18);
   ctx.fillStyle='#f8e8bf';ctx.font='600 13px system-ui';ctx.textAlign='center';ctx.fillText(phase==='place'?'↓ Kontrollü indir':'↑ Dengeli kaldır',CW*.5,29);
  }else{
   const px=TX+9,py=TY+9,pw=TW-18,ph=TH-18;ctx.drawImage(printWet,px,py,pw,ph);
   for(let y=0;y<DRY_ROWS;y++)for(let x=0;x<DRY_COLS;x++){const index=y*DRY_COLS+x,bx=px+x*pw/DRY_COLS,by=py+y*ph/DRY_ROWS,bw=pw/DRY_COLS,bh=ph/DRY_ROWS;if(session.dryCovered.has(index)){ctx.drawImage(printDry,x*printDry.width/DRY_COLS,y*printDry.height/DRY_ROWS,printDry.width/DRY_COLS,printDry.height/DRY_ROWS,bx,by,bw+.4,bh+.4);}else{ctx.fillStyle='#6695a018';ctx.fillRect(bx,by,bw,bh);}}
   if(dryCursor){const x=px+dryCursor.x*pw,y=py+dryCursor.y*ph;ctx.fillStyle='#d8cdc0ba';rounded(ctx,x-25,y-14,50,28,5);ctx.fill();ctx.strokeStyle='#f2e7cf';ctx.stroke();}
   ctx.fillStyle='#f8e8bf';ctx.font='600 13px system-ui';ctx.textAlign='center';ctx.fillText('Nem dağıtma · kuruma simülasyonu',CW*.5,29);
  }
  ctx.font='11px system-ui';ctx.fillStyle='#c4d2c4';ctx.textAlign='center';ctx.fillText('Kontrollü iki-el hareketi · simülasyon önizlemesi',CW*.5,CH-12);
 }
 function update(){
  if(ended||pendingResult)return;const phase=session.phase,index=['place','lift','dry'].indexOf(phase),progress=phase==='dry'?session.coverage:session.progress;
  [...steps.children].forEach((node,i)=>node.className=i<index?'done':i===index?'active':'');
  instruction.textContent=palette[phase]??'';progressText.textContent=Math.round(progress*100)+'%';fill.style.width=Math.round(progress*100)+'%';
  assist.textContent=phase==='dry'?'Bir sırayı kurula':'Kontrollü ilerlet (+40%)';assist.disabled=phase==='dry'&&session.coverage>=1;
  finish.disabled=!session.canFinish;finish.textContent=session.coverage>=1?'Eseri tamamla':'Kuruma sonrası tamamla';
  edgeControls.hidden=phase==='dry';edgeLabel.textContent=phase==='place'?'Temas kenarı:':'Kaldırma kenarı:';for(const b of edgeButtons){b.setAttribute('aria-pressed',String(b.dataset.edge===session.contact[phase+'Edge']));b.disabled=session.progress>.001;}
  if(phase==='dry'){status.textContent='Kurulanan bölgeler: '+session.dryCovered.size+' / '+DRY_COUNT+' · Eksik bırakılırsa iz oluşabilir.';}
  else if(phase==='lift')status.textContent='Yerleştirme kalitesi: '+Math.round(session.stats.placementQuality*100)+'% · Açılan film: '+Math.round(session.contact.releasedFraction*100)+'%';
  else status.textContent='Gerçek temas alanı: '+Math.round(session.contact.coverage*100)+'% · Acele etme; yana kaydırma iz bırakır.';
  if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(!ended)draw();});
 }
 function paperSound(phase,intensity){if(autoAccept||!['place','lift'].includes(phase)||typeof onSound!=='function')return;try{onSound(phase==='place'?'paper-place':'paper-lift',{intensity:clamp(Number(intensity)||.2,.08,1)});}catch{}}
 function assistedStep(){const phase=session.phase,p=session.progress,changed=session.assistPhaseStep();if(changed&&(session.phase!==phase||session.progress>p))paperSound(phase,.32);update();}
 function endGesture(pointerId){if(pointerId!=null&&gesture?.id!==pointerId)return false;const id=gesture?.id;gesture=null;session.endGesture();dryCursor=null;if(id!=null)try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}return true;}
 function point(e){const r=canvas.getBoundingClientRect();return r.width>0&&r.height>0?{x:(e.clientX-r.left)*CW/r.width,y:(e.clientY-r.top)*CH/r.height}:null;}
 function dryPoint(p){const x=(p.x-TX-9)/(TW-18),y=(p.y-TY-9)/(TH-18);return x>=0&&x<=1&&y>=0&&y<=1?{x,y}:null;}
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;if(gesture||ended||pendingResult)return;e.preventDefault();const p=point(e);if(!p||session.phase==='dry'&&!dryPoint(p))return;gesture={id:e.pointerId,startX:p.x,startY:p.y,prev:p,time:performance.now(),phase:session.phase};try{canvas.setPointerCapture(e.pointerId);}catch{}if(session.phase==='dry'){const xy=dryPoint(p);if(xy){session.dryAt(xy.x,xy.y);dryCursor=xy;update();}}});
 canvas.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId||gesture.phase!==session.phase)return;e.preventDefault();const p=point(e);if(!p)return;const now=performance.now(),dt=now-gesture.time,oldPhase=session.phase;if(oldPhase==='dry'){const xy=dryPoint(p);if(xy){session.dryAt(xy.x,xy.y,dt);dryCursor=xy;}else{session.endGesture();dryCursor=null;}}else{const edge=session.contact[oldPhase+'Edge'],motion=edgeMotion(p.x-gesture.prev.x,p.y-gesture.prev.y,edge,oldPhase,TW*.82,TH*.82),cross=edgeMotion(p.x-gesture.startX,p.y-gesture.startY,edge,oldPhase,TW*.82,TH*.82).cross;if(session.sample(motion.delta,dt,clamp(cross*2.8,-1,1))&&motion.delta>0)paperSound(oldPhase,Math.max(.12,Math.min(1,motion.delta/Math.max(.016,dt/1000)*.4)));}if(session.phase!==oldPhase)endGesture();else if(gesture){gesture.prev=p;gesture.time=now;}update();});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(endGesture(e.pointerId))update();});
 canvas.addEventListener('keydown',e=>{if(['Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();assistedStep();}});
 assist.addEventListener('click',assistedStep);
 function dispose(){if(ended)return false;ended=true;endGesture();if(raf)cancelAnimationFrame(raf);try{if(dialog.open)dialog.close();}finally{dialog.remove();}return true;}
 function cancel(){if(dispose())onCancel?.();}
 close.addEventListener('click',cancel);dialog.addEventListener('cancel',e=>{e.preventDefault();cancel();});dialog.addEventListener('close',()=>{if(!ended)cancel();});
 function reportError(error){try{onError?.(error);}catch(hookError){console.error(hookError);}console.error('Kâğıt aktarımı:',error);}
 function accept(result){if(!dispose())return;if(session.phase!=='complete')session.finish();try{onComplete?.(result);}catch(error){reportError(error);}}
 finish.addEventListener('click',()=>{if(ended||pendingResult||!session.canFinish)return;try{const result=simulatePaperTransfer({pixels,width,height,paper,stats:session.stats});if(autoAccept){accept(result);return;}const proof=buildPaperProof({source:pixels,width,height,result,onAccept:()=>accept(result)});pendingResult=result;endGesture();for(const n of [steps,edgeControls,canvas,meter,captions,actions,status])n.hidden=true;title.lastElementChild.textContent='Baskı provası';dialog.append(proof);proof.querySelector('.paper-proof-accept').focus();}catch(error){pendingResult=null;status.textContent='Baskı hesaplanamadı. Yeniden dene veya iptal et; kâğıt harcanmadı.';reportError(error);}});

 try{dialog.showModal();update();canvas.focus();}catch(error){cancel();reportError(error);throw error;}return {dialog,session,cancel};
}
