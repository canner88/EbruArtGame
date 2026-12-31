// R8: exercise provenance is ephemeral live-session evidence, never serialized
// or generated from pixels. Preserve only conservative geometry-only edits at
// unchanged indices; colour/structure changes invalidate gesture history.
export function timelineR8LessonEffect(before,after,events,structureSafe){
  const stride=8,sameLength=before.length===after.length&&before.length%stride===0;
  let numericOnly=structureSafe===true&&sameLength;
  if(numericOnly)for(let i=0;i<before.length;i++){
    if(before[i]===after[i])continue;
    const field=i%stride,kind=before[i-field];
    // Positive radius is still a real original deposit/drag, not a new gesture.
    if(field===3&&Number.isFinite(after[i])&&after[i]>0)continue;
    // Only live drag tools can preserve an adjusted nonzero, same-sign X
    // component. Zero, reversed direction and all other parameters are unsafe.
    if(field===5&&[4,5,12].includes(kind)&&Number.isFinite(after[i])&&before[i]*after[i]>0)continue;
    numericOnly=false;break;
  }
  const live=events.map(e=>({...e})),hasEvidence=live.length>0;
  if(!hasEvidence)return {kind:'none',events:[],confirm:false};
  if(!numericOnly)return {kind:'reset',events:[],confirm:true};
  // An actual verified paper print belongs to the old, not edited, image.
  // Keep original manual strokes, but require a new print for the new artwork.
  if(live.some(e=>e.type==='print'))return {kind:'print',events:live.filter(e=>e.type!=='print'),confirm:true};
  return {kind:'preserve',events:live,confirm:false};
}

// R7 timeline editor: every visible frame comes from the native preview host.
// The working recipe is private to this mount; the host is mutated only by
// explicit, successful Apply. One native render is outstanding at most.
export function mountTimelineR7(host,container){
  const fields=['snapshot','validate','preview','apply'];
  if(!container?.replaceChildren||!fields.every(k=>typeof host?.[k]==='function'))throw Error('Zaman çizelgesi bağlantısı eksik.');
  const stride=8,clone=v=>{
    const copy=typeof structuredClone==='function'?structuredClone(v):JSON.parse(JSON.stringify(v));
    copy.actions=Array.from(copy.actions);
    if(copy.actions.length%stride)throw Error('Geçersiz işlem dizisi');
    return copy;
  };
  const original=clone(host.snapshot());
  let baseline=clone(original),draft=clone(original),revision=0,proof=-1,fieldStart={radius:'',strength:'',color:'#000000'};
  let count=draft.actions.length/stride,selected=count-1,shown=-1,shownRev=-1;
  let structureSafe=true,lessonEffect={kind:'none',confirm:false};
  let disposed=false,playing=false,editing=false,applying=false,active=false,requested=null,serial=0,timer=null;
  const total=()=>draft.actions.length/stride;
  const changed=()=>draft.actions.length!==baseline.actions.length||draft.actions.some((v,i)=>v!==baseline.actions[i]);
  const names=['Damla','Yatay tarak','Dikey tarak','Girdap','Biz çekiş','Yerel tarak','Canlı akış','Hassas yatay tarak','Hassas dikey tarak','Yatay kıvrım','Dikey kıvrım','Renksiz halka','Yassı fırça','Çözücülü akış'];
  const node=(tag,props={},children=[])=>{
    const e=document.createElement(tag);
    for(const [k,v] of Object.entries(props)){
      if(k==='text')e.textContent=v;
      else if(k==='className')e.className=v;
      else if(k==='id')e.id=v;
      else e.setAttribute(k,String(v));
    }
    e.append(...children);return e;
  };
  const button=(id,text)=>node('button',{id,type:'button',text});
  const label=(text,input)=>node('label',{className:'rt-field'},[node('span',{text}),input]);
  const scope=node('section',{className:'rt-timeline','aria-label':'Ebru zaman çizelgesi'});
  const css=node('style',{text:`
.rt-timeline{display:grid;gap:12px;color:var(--paper,#eee2cc);min-width:0}.rt-timeline *{box-sizing:border-box}
.rt-timeline h3{margin:0 0 4px;font:20px Georgia,serif}.rt-head,.rt-controls,.rt-footer,.rt-editrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}.rt-head{justify-content:space-between}.rt-muted{font-size:12px;color:var(--muted,#aba99b);line-height:1.4}.rt-status{font-size:13px;line-height:1.5;min-height:22px;color:#d8c49f;overflow-wrap:anywhere}.rt-status[data-tone=error]{color:#f0b2a1}.rt-status[data-tone=ok]{color:#b7d3ac}
.rt-timeline button,.rt-timeline select,.rt-timeline input{font:inherit;color:inherit;background:#20231f;border:1px solid #505147;border-radius:6px;padding:8px;min-width:0}.rt-timeline button{cursor:pointer}.rt-timeline button:focus-visible,.rt-timeline input:focus-visible,.rt-timeline select:focus-visible{outline:2px solid #d0ad70;outline-offset:2px}.rt-timeline button:disabled,.rt-timeline select:disabled,.rt-timeline input:disabled{opacity:.5;cursor:not-allowed}
.rt-timeline .rt-apply{background:#d5b780;color:#211f19;font-weight:700;border-color:#d5b780}.rt-timeline .rt-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(225px,280px);gap:14px;align-items:start;min-width:0}.rt-preview{display:grid;place-items:center;background:#121512;border:1px solid #46483e;border-radius:9px;min-height:140px;padding:8px;overflow:hidden}.rt-preview canvas{display:block;width:min(100%,calc(58vh * var(--rt-aspect,1.5)));max-width:100%;max-height:58vh;height:auto;aspect-ratio:auto;object-fit:contain;cursor:default;touch-action:auto;box-shadow:0 5px 16px #0007}
.rt-timeline .rt-side{min-width:0;display:grid;gap:9px;background:#20231f;border:1px solid #41443a;border-radius:8px;padding:11px}.rt-timeline #r7TimeOps{width:100%;height:172px;background:#151815}.rt-field{display:grid;gap:5px;min-width:0;flex:1 1 100px;font-size:12px}.rt-field input,.rt-field select{width:100%;max-width:100%;height:36px}.rt-field input[type=color]{padding:3px}.rt-editrow>button{flex:1 1 auto;font-size:12px}.rt-controls button{font-size:12px;white-space:normal}.rt-controls label{font-size:12px;display:flex;align-items:center;gap:5px}.rt-timeline #r7TimeRange{padding:0;cursor:pointer;flex:1 1 180px;width:100%;min-width:0;accent-color:#c5a475}.rt-count{font-variant-numeric:tabular-nums;white-space:nowrap;font-size:12px;color:#e9d7a9}.rt-footer{justify-content:space-between;border-top:1px solid #3e4138;padding-top:10px}.rt-footer>div{display:flex;gap:8px;flex-wrap:wrap}.rt-lesson{border:1px solid #57604b;border-radius:7px;padding:9px 12px;background:#282e24;color:#c7dcc3;font-size:13px;line-height:1.45;overflow-wrap:anywhere}.rt-lesson[data-warning=true]{border-color:#8d6f49;background:#342a20;color:#ead5ad}.rt-lesson[hidden],.rt-lesson label[hidden]{display:none}.rt-lesson label{display:flex;gap:8px;align-items:flex-start;margin-top:8px;font:.95em system-ui}.rt-lesson input[type=checkbox]{flex-shrink:0;width:17px;height:17px;accent-color:#d0ad70;margin:2px 0 0}.rt-tag{border:1px solid #57604b;border-radius:999px;padding:5px 9px;font-size:11px;color:#b6c8a8;white-space:nowrap}
@media(max-width:700px){.rt-timeline .rt-grid{grid-template-columns:minmax(0,1fr)}.rt-preview canvas{width:min(100%,calc(48vh * var(--rt-aspect,1.5)));max-height:48vh}.rt-timeline #r7TimeOps{height:118px}.rt-controls button{flex:1 1 auto}.rt-footer>div{width:100%}.rt-footer>div>button{flex:1}.rt-head{align-items:flex-start}}
`});
  const tag=node('span',{className:'rt-tag',id:'r7TimeDraftState',text:'Asıl eser korunuyor'});
  const head=node('div',{className:'rt-head'},[node('div',{},[node('h3',{text:'Eserin zaman çizelgesi'}),node('div',{className:'rt-muted',text:'Her adım Blood ile gerçekten yeniden hesaplanır. Değişiklikler yalnızca taslaktadır.'})]),tag]);
  const preview=node('canvas',{id:'r7TimeCanvas',width:1,height:1,'aria-label':'Gerçek Blood zaman çizelgesi önizlemesi'});
  const viewport=node('div',{className:'rt-preview'},[preview]);
  const first=button('r7TimeFirst','Başa'),prev=button('r7TimePrev','−1'),play=button('r7TimePlay','Oynat'),next=button('r7TimeNext','+1'),last=button('r7TimeLast','Sona');
  const speed=node('select',{id:'r7TimeSpeed','aria-label':'Oynatma temposu'});
  for(const [value,text] of [[.5,'0,5×'],[1,'1×'],[2,'2×'],[4,'4×']])speed.append(node('option',{value,text}));speed.value='1';
  const range=node('input',{id:'r7TimeRange',type:'range',min:0,max:total(),value:count,step:1,'aria-label':'İşlem adımı'});
  const shownText=node('span',{id:'r7TimeCount',className:'rt-count',text:'Gerçek kare bekleniyor'});
  const controls=node('div',{className:'rt-controls'},[first,prev,play,next,last,node('label',{},[document.createTextNode('Tempo'),speed])]);
  const scrub=node('div',{className:'rt-controls'},[range,shownText]);
  const ops=node('select',{id:'r7TimeOps',size:7,'aria-label':'İşlemler'});
  const radius=node('input',{id:'r7TimeRadius',type:'number',step:'any',min:0.001,max:2,'aria-label':'Yarıçap veya aralık'});
  const strength=node('input',{id:'r7TimeStrength',type:'number',step:'any',min:-8,max:8,'aria-label':'Güç'});
  const color=node('input',{id:'r7TimeColor',type:'color','aria-label':'Pigment rengi'});
  const opInfo=node('div',{className:'rt-muted',id:'r7TimeOpInfo',text:'Bir işlem seç.'});
  const edit=button('r7TimeEdit','Değeri dene'),up=button('r7TimeUp','↑ Önce'),down=button('r7TimeDown','↓ Sonra'),remove=button('r7TimeRemove','Sil'),trim=button('r7TimeTrim','Bu adımdan sonrasını sil'),reset=button('r7TimeReset','Taslağı sıfırla');
  const side=node('aside',{className:'rt-side'},[node('strong',{text:'İşlem düzenleme'}),ops,opInfo,node('div',{className:'rt-editrow'},[label('Yarıçap / aralık',radius),label('Güç / X hız',strength)]),label('Pigment (damla)',color),node('div',{className:'rt-editrow'},[edit,up,down,remove]),trim,reset,node('div',{className:'rt-muted',text:'Sıra ve değer değişince gerçek desen değişebilir. Her deneme son kareyle doğrulanır.'})]);
  const status=node('div',{id:'r7TimeStatus',className:'rt-status',role:'status','aria-live':'polite',text:'Blood önizlemesi hazırlanıyor…'});
  const apply=button('r7TimeApply','Tüm taslağı uygula');apply.classList.add('rt-apply');
  const cancel=button('r7TimeCancel','Vazgeç');
  const lessonText=node('div',{id:'r8TimeLessonText',role:'status','aria-live':'polite'});
  const lessonConfirm=node('input',{id:'r8TimeLessonConfirm',type:'checkbox','aria-describedby':'r8TimeLessonText'});
  const confirmLabel=node('label',{},[lessonConfirm,node('span',{text:'Eğitim ilerlemesindeki bu değişikliği kabul ediyorum.'})]);
  const lessonBox=node('div',{id:'r8TimeLesson',className:'rt-lesson'},[lessonText,confirmLabel]);lessonBox.hidden=true;
  const footer=node('div',{className:'rt-footer'},[node('div',{className:'rt-muted',text:'Kaydırıcı yalnızca önizlemeyi değiştirir. Uygula, tüm taslağı asıl esere aktarır.'}),node('div',{},[cancel,apply])]);
  scope.append(css,head,node('div',{className:'rt-grid'},[node('div',{},[viewport,controls,scrub]),side]),status,lessonBox,footer);
  container.replaceChildren(scope);
  const msg=(text,tone='')=>{if(!disposed){status.textContent=text;status.dataset.tone=tone;}};
  const currentOp=()=>{const i=selected*stride;return i>=0&&i<draft.actions.length?draft.actions.slice(i,i+stride):null};
  const valid=async r=>(await host.validate(clone(r)))===true;
  function refreshList(){
    ops.replaceChildren();
    for(let i=0;i<total();i++){
      const kind=draft.actions[i*stride];
      ops.append(node('option',{value:i,text:String(i+1).padStart(3,'0')+' · '+(names[kind]||'İşlem')}));
    }
    ops.selectedIndex=selected;
  }
  function refreshFields(){
    const op=currentOp(),fmt=v=>String(Number(v.toPrecision(7)));radius.value=op?fmt(op[3]):'';strength.value=op?fmt(op[5]):'';
    color.value=op&&op[0]===0?'#'+Math.round(op[4]).toString(16).padStart(6,'0'):'#000000';fieldStart={radius:radius.value,strength:strength.value,color:color.value};
    if(op){strength.min=op[0]===13?String(Math.fround(-.55)):op[0]===6?'-1.5':'-8';strength.max=op[0]===13?String(Math.fround(.55)):op[0]===6?'1.5':'8';}
    opInfo.textContent=op?(selected+1)+'. '+(names[op[0]]||'İşlem')+' · sonrasında '+(total()-selected-1)+' işlem':'Bir işlem seç.';
  }
  function refreshLessonEffect(){
    // Host examines the actual, in-memory manual exercise events. A standalone
    // timeline harness without that optional host feature still works unchanged.
    lessonConfirm.checked=false;
    lessonEffect=typeof host.timelineEffect==='function'&&changed()?host.timelineEffect(clone(draft),structureSafe):{kind:'none',confirm:false};
    const notes={
      preserve:'Gerçek elle yapılan eğitim hareketleri ve kariyer kanıtları korunacak.',
      reset:'Renk veya işlem sırası/sayısı (ya da hareket yönü) değişti. Eski eser için doğrulanmış eğitim ve kariyer kanıtı bu taslağa aktarılamaz; mevcut ilerleme sıfırlanacak. Geri al, eski eseri ve ilerlemeyi birlikte geri getirir.',
      print:'Elle yapılan eğitim hareketleri korunacak; ancak değişen desen için kâğıda aktarım adımı yeniden yapılmalı. Geri al, önceki baskı kanıtını da geri getirir.'
    };
    lessonBox.hidden=!Object.hasOwn(notes,lessonEffect.kind);lessonBox.dataset.warning=String(lessonEffect.confirm===true);
    lessonText.textContent=notes[lessonEffect.kind]||'';confirmLabel.hidden=!lessonEffect.confirm;
  }
  lessonConfirm.onchange=()=>controlsState();
  function controlsState(){
    if(disposed)return;
    const locked=editing||applying,op=currentOp(),busy=active||!!requested;
    const n=total(),dirty=changed();
    tag.textContent=dirty?'Uygulanmamış taslak':'Asıl eser korunuyor';
    tag.dataset.dirty=String(dirty);scope.dataset.pending=String(busy||locked);scope.dataset.playing=String(playing);scope.dataset.shown=String(shown);scope.dataset.requested=String(count);scope.dataset.total=String(n);scope.dataset.proven=String(proof===revision);
    range.max=String(n);range.value=String(count);
    shownText.textContent=(shownRev===revision&&shown>=0?shown:'—')+' / '+n+(shown!==count||shownRev!==revision?' · istenen '+count:'');
    play.textContent=playing?'Duraklat':'Oynat';
    first.disabled=locked||count===0;prev.disabled=locked||count===0;next.disabled=locked||count===n;last.disabled=locked||count===n;range.disabled=locked||n===0;play.disabled=locked||n===0;speed.disabled=applying;
    ops.disabled=locked||n===0;
    const editLock=locked||playing||!op;
    radius.disabled=editLock;strength.disabled=editLock||[0,11].includes(op?.[0]);color.disabled=editLock||op?.[0]!==0;edit.disabled=editLock;
    up.disabled=editLock||selected<=0;down.disabled=editLock||selected===n-1;remove.disabled=editLock;
    trim.disabled=locked||playing||count>=n;reset.disabled=locked||playing||!dirty;
    lessonConfirm.disabled=locked||busy;apply.disabled=locked||playing||busy||!dirty||proof!==revision||(lessonEffect.confirm&&!lessonConfirm.checked);cancel.disabled=applying;
  }
  function halt(){playing=false;if(timer!==null){clearTimeout(timer);timer=null;}controlsState();}
  function schedule(){
    if(disposed||!playing||editing||applying||active||requested||timer!==null)return;
    if(shownRev!==revision||shown!==count){halt();return;}
    if(count>=total()){halt();msg('Oynatma tamamlandı.','ok');return;}
    // Cadence is a pause AFTER a verified render, not a simulated frame rate.
    timer=setTimeout(()=>{timer=null;if(playing&&!disposed)seek(count+1,true);},180/Number(speed.value||1));
  }
  function drawFrame(frame){
    if(!(frame?.width>0&&frame?.height>0))throw Error('Boş önizleme alındı.');
    const stage=document.createElement('canvas');stage.width=frame.width;stage.height=frame.height;stage.getContext('2d',{alpha:false}).drawImage(frame,0,0);
    preview.width=stage.width;preview.height=stage.height;preview.style.aspectRatio=stage.width+' / '+stage.height;preview.style.setProperty('--rt-aspect',String(stage.width/stage.height));
    const ctx=preview.getContext('2d',{alpha:false});ctx.drawImage(stage,0,0);
  }
  function selectFor(at){
    selected=at>0?Math.min(at-1,total()-1):-1;ops.selectedIndex=selected;refreshFields();
  }
  function enqueue(job){requested=job;controlsState();if(!active)void pump();}
  function seek(at,fromPlayback=false){
    if(disposed||editing||applying)return;
    if(!fromPlayback)halt();
    count=Math.max(0,Math.min(total(),Math.round(Number(at)||0)));selectFor(count);
    const stamp=++serial;
    msg('Blood · '+count+' / '+total()+' işlem hesaplanıyor…');
    enqueue({kind:'frame',recipe:clone(draft),at:count,revision,stamp});
  }
  async function pump(){
    if(active||disposed)return;active=true;controlsState();
    while(!disposed&&requested){
      const job=requested;requested=null;
      try{
        const frame=await host.preview(clone(job.recipe),job.at);
        if(disposed)break;
        // Superseded seeks are not presented as the requested frame.
        if(job.stamp!==serial)continue;
        drawFrame(frame);
        if(job.kind==='edit'){
          draft=clone(job.recipe);structureSafe=job.structureSafe;revision++;count=total();selected=Math.min(job.selection,total()-1);proof=revision;editing=false;
          shown=count;shownRev=revision;refreshList();refreshFields();refreshLessonEffect();
          msg('Taslak gerçek son kareyle doğrulandı. Asıl eser değişmedi.','ok');
        }else{
          shown=job.at;shownRev=job.revision;
          if(shown===total()&&job.revision===revision)proof=revision;
          msg('Blood · gerçek kare '+shown+' / '+total()+(playing?' · oynatılıyor':' hazır'),'ok');
        }
      }catch(error){
        if(disposed)break;
        if(job.stamp!==serial)continue;
        if(job.kind==='edit'){
          editing=false;count=shownRev===revision&&shown>=0?shown:Math.min(count,total());
          selected=Math.min(selected,total()-1);refreshList();refreshFields();
          msg('Deneme reddedildi; önceki taslak ve asıl eser korunuyor. '+String(error?.message||error),'error');
        }else{
          halt();
          msg('Önizleme tamamlanamadı; son gösterilen kare korunuyor. '+String(error?.message||error),'error');
        }
      }
      controlsState();
    }
    active=false;controlsState();schedule();
  }
  async function tryEdit(candidate,selection,mutation='numeric'){
    if(disposed||editing||applying||playing)return;
    halt();editing=true;
    const stamp=++serial;
    requested=null;controlsState();msg('Taslak doğrulanıyor…');
    try{
      if(!await valid(candidate))throw Error('İşlem değerleri geçersiz.');
      if(disposed||stamp!==serial)return;
      enqueue({kind:'edit',recipe:clone(candidate),at:candidate.actions.length/stride,selection,revision,stamp,structureSafe:mutation==='reset'?true:mutation==='structural'?false:structureSafe});
    }catch(error){
      if(disposed||stamp!==serial)return;
      editing=false;refreshFields();controlsState();
      msg('Deneme reddedildi; önceki taslak ve asıl eser korunuyor. '+String(error?.message||error),'error');
    }
  }
  first.onclick=()=>seek(0);prev.onclick=()=>seek(count-1);next.onclick=()=>seek(count+1);last.onclick=()=>seek(total());
  range.oninput=()=>seek(+range.value);ops.onchange=()=>seek(+ops.value+1);
  speed.onchange=()=>{if(playing&&timer!==null){clearTimeout(timer);timer=null;schedule();}};
  play.onclick=()=>{
    if(playing){halt();msg('Duraklatıldı · son hesaplanan kare gösteriliyor.');return;}
    if(!total()||editing||applying)return;
    playing=true;controlsState();
    if(count>=total())seek(0,true);else if(shownRev!==revision||shown!==count)seek(count,true);else schedule();
  };
  edit.onclick=()=>{
    const op=currentOp();if(!op||radius.value===''||(!strength.disabled&&strength.value==='')){msg('Geçerli sayısal değer gir.','error');return;}
    const candidate=clone(draft),i=selected*stride;
    // Display concise values without rounding fields that the user has not changed.
    if(radius.value!==fieldStart.radius)candidate.actions[i+3]=Math.fround(Number(radius.value));
    if(op[0]===0&&color.value!==fieldStart.color)candidate.actions[i+4]=parseInt(color.value.slice(1),16);
    else if(op[0]!==11&&op[0]!==0&&strength.value!==fieldStart.strength)candidate.actions[i+5]=Math.fround(Number(strength.value));
    void tryEdit(candidate,selected);
  };
  function move(delta){
    if(selected<0||selected+delta<0||selected+delta>=total())return;
    const candidate=clone(draft),i=selected*stride,j=(selected+delta)*stride;
    const a=candidate.actions.slice(i,i+stride),b=candidate.actions.slice(j,j+stride);
    candidate.actions.splice(i,stride,...b);candidate.actions.splice(j,stride,...a);void tryEdit(candidate,selected+delta,'structural');
  }
  up.onclick=()=>move(-1);down.onclick=()=>move(1);
  remove.onclick=()=>{if(selected<0)return;const candidate=clone(draft);candidate.actions.splice(selected*stride,stride);void tryEdit(candidate,Math.min(selected,candidate.actions.length/stride-1),'structural');};
  trim.onclick=()=>{const candidate=clone(draft);candidate.actions=candidate.actions.slice(0,count*stride);void tryEdit(candidate,count-1,'structural');};
  reset.onclick=()=>void tryEdit(clone(baseline),baseline.actions.length/stride-1,'reset');
  function cleanup(){
    if(disposed)return;disposed=true;playing=false;if(timer!==null)clearTimeout(timer);timer=null;requested=null;serial++;container.replaceChildren();
  }
  cleanup.canClose=()=>!applying;
  cancel.onclick=()=>{if(applying)return;cleanup();host.close?.();};
  apply.onclick=async()=>{
    if(disposed||!changed()||playing||active||requested||editing||applying||proof!==revision||(lessonEffect.confirm&&!lessonConfirm.checked))return;
    applying=true;halt();controlsState();msg('Tüm taslak asıl eser için doğrulanıyor…');
    try{
      const candidate=clone(draft);
      if(!await valid(candidate))throw Error('İşlem değerleri geçersiz.');
      const ok=typeof host.applyTimeline==='function'?await host.applyTimeline(candidate,{structureSafe,confirmed:lessonConfirm.checked}):await host.apply(candidate);
      if(ok!==true)throw Error('Asıl eser işlemi kabul edilmedi.');
      if(disposed)return;
      baseline=clone(draft);structureSafe=true;applying=false;refreshLessonEffect();controlsState();msg('Taslak asıl esere uygulandı.','ok');
      if(typeof host.close==='function'){cleanup();host.close();}
    }catch(error){
      if(disposed)return;
      applying=false;controlsState();msg('Uygulanamadı; asıl eser korunuyor, taslak açık. '+String(error?.message||error),'error');
    }
  };
  refreshList();refreshFields();controlsState();seek(count);
  return cleanup;
}
