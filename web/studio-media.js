// Local, opt-in studio sound and video. No microphone/camera, network, or music.
const KEY='ebru-studio-media-v1';
export const LIMITS=Object.freeze({durationMs:90000,bytes:24*1024*1024,fps:15,maxWidth:960,maxHeight:540,bitrate:1500000});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0));
export function normalizeAsmrSettings(x={}){return {enabled:x.enabled===true,volume:typeof x.volume==='number'&&Number.isFinite(x.volume)?clamp(x.volume,0,1):.4};}
export function fitRect(sw,sh,dw,dh){
  if(![sw,sh,dw,dh].every(v=>Number.isFinite(v)&&v>0))return null;
  const scale=Math.min(dw/sw,dh/sh),w=sw*scale,h=sh*scale;
  return {x:(dw-w)/2,y:(dh-h)/2,width:w,height:h};
}
export function recordingSize(w,h,limits=LIMITS){
  const fit=fitRect(w,h,limits.maxWidth,limits.maxHeight);
  if(!fit)return null;
  const even=n=>Math.max(2,Math.floor(n/2)*2);
  return {width:even(fit.width),height:even(fit.height)};
}
export function chooseRecorderMime(MediaRecorderClass){
  if(!MediaRecorderClass)return null;
  const choices=['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm','video/mp4'];
  if(typeof MediaRecorderClass.isTypeSupported!=='function')return '';
  for(const m of choices)if(MediaRecorderClass.isTypeSupported(m))return m;
  // Let the browser select its own encoder rather than inventing a codec.
  return '';
}
export function extensionForMime(m=''){return /^video\/mp4/i.test(m)?'mp4':/^video\/ogg/i.test(m)?'ogv':'webm';}

// A WebM canvas video has no audio; accelerating its EBML clock preserves every encoded
// frame and avoids a lossy real-time second recording. Only the self-recorded blob is used.
function vint(bytes,offset,id=false){
  const first=bytes[offset];if(!first)throw new Error('Geçersiz WebM alanı.');
  let length=1,mask=0x80;while(!(first&mask)){length++;mask>>=1;if(length>8||!mask)throw new Error('Geçersiz WebM alan uzunluğu.');}
  if(offset+length>bytes.length)throw new Error('Kesik WebM alanı.');
  let value=BigInt(id?first:first&(mask-1));for(let i=1;i<length;i++)value=(value<<8n)|BigInt(bytes[offset+i]);
  const unknown=!id&&value===(1n<<BigInt(7*length))-1n;
  return {length,value,unknown};
}
function ebmlElements(bytes,start,end,visit){
  let p=start;
  while(p<end){
    const i=vint(bytes,p,true),size=vint(bytes,p+i.length),data=p+i.length+size.length;
    const stop=size.unknown?end:data+Number(size.value);
    if(!Number.isSafeInteger(stop)||stop<data||stop>end)throw new Error('Kesik WebM öğesi.');
    visit(Number(i.value),data,stop,size.unknown);
    p=stop;
  }
}
function scaledUnsigned(bytes,start,end,speed){
  if(end-start<1||end-start>8)throw new Error('Geçersiz zaman birimi.');
  let v=0n;for(let i=start;i<end;i++)v=(v<<8n)|BigInt(bytes[i]);
  if(v<=0n)throw new Error('Geçersiz zaman değeri.');
  let n=(v+BigInt(speed/2))/BigInt(speed);if(n<1n)n=1n;
  for(let i=end-1;i>=start;i--){bytes[i]=Number(n&255n);n>>=8n;}
}
export function scaleWebMTimestamps(input,speed=4){
  speed=Number(speed);if(![2,4].includes(speed))throw new RangeError('Hız 2× veya 4× olmalı.');
  const out=Uint8Array.from(input instanceof ArrayBuffer?new Uint8Array(input):input);let segment=false,clock=false,videoTrack=false;
  ebmlElements(out,0,out.length,(id,s,e)=>{
    if(id!==0x18538067)return;
    segment=true;
    ebmlElements(out,s,e,(part,a,b)=>{
      if(part===0x1549a966)ebmlElements(out,a,b,(field,c,d)=>{
        if(field===0x2ad7b1){if(clock)throw new Error('Birden fazla WebM saat alanı.');scaledUnsigned(out,c,d,speed);clock=true;}
      });
      if(part===0x1654ae6b)ebmlElements(out,a,b,(entry,c,d)=>{
        if(entry!==0xae)return;let type=0,defaultDuration=null;
        ebmlElements(out,c,d,(field,x,y)=>{if(field===0x83){for(let k=x;k<y;k++)type=type*256+out[k];}if(field===0x23e383)defaultDuration=[x,y];});
        if(type===2)throw new Error('Ses izli kayıt bu dönüştürücüye uygun değil.');
        if(type===1){videoTrack=true;if(defaultDuration)scaledUnsigned(out,...defaultDuration,speed);}
      });
    });
  });
  if(!segment||!clock||!videoTrack)throw new Error('Bu WebM kapsayıcısının video saat alanı desteklenmiyor.');
  return out;
}
const profile={
  // Noise is colored by physically plausible transient filters. A short
  // damped bubble pressure impulse adds a tiny falling-pitch water plip.
  // Parameters: type, start/end Hz, Q, duration, attack, amp, delay, source.
  drop:{gap:115,layers:[['lowpass',2200,850,.7,.092,.003,.20,0,'bubble'],['bandpass',1850,540,.85,.072,.004,.095,.002]]},
  soap:{gap:145,layers:[['bandpass',1080,450,1.08,.11,.007,.115,0],['lowpass',1300,550,.68,.19,.015,.105,.015,'bubble']]},
  spray:{gap:150,layers:[['highpass',2500,1550,.6,.088,.005,.115,0],['bandpass',1900,1000,1.0,.095,.006,.085,.025],['lowpass',2350,900,.65,.105,.004,.115,.063,'bubble']]},
  brush:{gap:145,layers:[['bandpass',1560,740,.7,.19,.025,.085,0],['lowpass',770,320,.6,.18,.027,.10,.02]]},
  broad:{gap:155,layers:[['lowpass',880,420,.75,.28,.046,.145,0],['bandpass',1520,950,.62,.24,.050,.074,.026],['bandpass',480,290,.9,.18,.035,.065,.05]]},
  needle:{gap:135,layers:[['bandpass',1850,1050,.9,.095,.018,.07,0],['lowpass',590,320,.6,.12,.025,.065,.008]]},
  comb:{gap:145,layers:[['bandpass',1430,760,.8,.18,.018,.088,0],['highpass',2750,1850,.6,.058,.008,.064,.018],['bandpass',2140,1120,.7,.074,.008,.062,.072]]},
  air:{gap:190,layers:[['bandpass',1550,960,.7,.23,.05,.092,0],['highpass',2860,1880,.6,.16,.032,.055,.03]]},
  swirl:{gap:155,layers:[['lowpass',1040,400,.7,.24,.034,.105,0],['bandpass',700,330,.65,.18,.035,.072,.033]]},
  water:{gap:155,layers:[['lowpass',1100,480,.65,.22,.032,.108,0],['bandpass',1270,720,.65,.15,.018,.066,.021]]},
  rinse:{gap:430,layers:[['lowpass',1550,620,.68,.48,.06,.145,0],['bandpass',2600,950,.68,.29,.025,.092,.044],['lowpass',1630,780,.67,.13,.008,.085,.17,'bubble']]},
  'paper-place':{gap:330,layers:[['highpass',1850,950,.6,.34,.065,.11,0],['bandpass',870,330,.65,.19,.04,.085,.08]]},
  'paper-lift':{gap:350,layers:[['bandpass',820,420,.8,.32,.035,.10,0],['highpass',2580,1100,.72,.38,.044,.128,.043],['bandpass',1260,710,.7,.18,.024,.075,.22]]},
  paper:{gap:400,layers:[['highpass',2000,1100,.65,.42,.05,.11,0],['bandpass',940,420,.7,.30,.05,.08,.09],['highpass',3000,1600,.72,.17,.02,.064,.23]]}
};
const aliases=Object.freeze({dispersant:'soap','paper-lower':'paper-place',pipet:'air',pipette:'air',biz:'needle',stir:'water'});
export const ASMR_EVENTS=Object.freeze([...Object.keys(profile),...Object.keys(aliases)]);
export const ASMR_MAX_VOICES=14;
const EVENT_GAP=.032;
// An original small air-bubble pressure oscillation with fast damping,
// chirp, a weaker overtone and a subtle offset transient. No recording,
// music, external assets or long-lived tone generator is involved.
function createBubbleBuffer(context){
 const sr=context.sampleRate,n=Math.max(1,Math.floor(sr*.24)),buffer=context.createBuffer(1,n,sr),samples=buffer.getChannelData(0);let phase=0;
 for(let i=0;i<n;i++){
  const t=i/sr,f=Math.min(sr*.28,455+360*Math.exp(-t*48));phase+=2*Math.PI*f/sr;
  const attack=1-Math.exp(-t*950),decay=Math.exp(-t*34);
  samples[i]=attack*decay*(.52*Math.sin(phase)+.12*Math.sin(phase*1.92+.3)*Math.exp(-t*28));
 }
 return buffer;
}
export class AsmrEngine{
  constructor({AudioContextClass=globalThis.AudioContext||globalThis.webkitAudioContext,settings={},random=Math.random}={}){
    this.AudioContextClass=AudioContextClass;this.settings=normalizeAsmrSettings(settings);this.random=random;
    this.context=null;this.master=null;this.noise=null;this.bubble=null;this.active=new Set();this.last=new Map();this.lastEvent=-Infinity;this.closed=false;
  }
  configure(settings){this.settings=normalizeAsmrSettings(settings);this.applyVolume();if(!this.settings.enabled)this.stopVoices();return this.settings;}
  get available(){return !!this.AudioContextClass;}
  get ready(){return this.context?.state==='running';}
  applyVolume(){if(!this.master||!this.context)return;const gain=this.settings.enabled?this.settings.volume*.27:0;try{this.master.gain.setTargetAtTime(gain,this.context.currentTime,.025);}catch{this.master.gain.value=gain;}}
  // Only call from a genuine user gesture, e.g. the opt-in setting or pointer/key press.
  async unlock(){
    if(this.closed||!this.settings.enabled||!this.available)return false;
    try{
      if(!this.context){
        const c=new this.AudioContextClass();this.context=c;this.master=c.createGain();this.master.gain.value=0;this.master.connect(c.destination);
        this.noise=c.createBuffer(1,Math.floor(c.sampleRate*2),c.sampleRate);const b=this.noise.getChannelData(0);let brown=0;
        for(let i=0;i<b.length;i++){const white=this.random()*2-1;brown=(brown+.025*white)/1.025;b[i]=.78*white+.22*brown*3;}this.bubble=createBubbleBuffer(c);
      }
      if(this.context.state==='suspended')await this.context.resume();
      this.applyVolume();return this.ready;
    }catch{return false;}
  }
  soundEvent(kind,{intensity=.65,volume=1}={}){
    kind=aliases[kind]??kind;
    if(!this.settings.enabled||!this.ready||!this.noise||this.settings.volume<=0||!Object.hasOwn(profile,kind))return false;
    const p=profile[kind],c=this.context,t=c.currentTime,last=this.last.get(kind)??-Infinity;
    if((t-last)*1000<p.gap||t-this.lastEvent<EVENT_GAP||this.active.size+p.layers.length>ASMR_MAX_VOICES)return false;
    const level=clamp(intensity,0,1),strength=Math.sqrt(level)*clamp(volume,0,1);
    if(strength<=0)return false;
    this.last.set(kind,t);this.lastEvent=t;
    for(const [type,f0,f1,q,dur,attack,amp,delay,source] of p.layers){
      let s,f,g;
      try{
        const start=t+delay,variation=.92+.16*clamp(this.random(),0,1),bubble=source==='bubble'&&this.bubble;
        s=c.createBufferSource();s.buffer=bubble?this.bubble:this.noise;if(bubble&&s.playbackRate)s.playbackRate.value=clamp(variation*(1.09-.17*level),.82,1.18);
        f=c.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(Math.min(c.sampleRate*.43,f0*variation),start);f.frequency.exponentialRampToValueAtTime(Math.max(40,Math.min(c.sampleRate*.43,f1*variation)),start+dur);
        g=c.createGain();g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(Math.max(.0001,amp*strength),start+attack);g.gain.exponentialRampToValueAtTime(.0001,start+dur);
        s.connect(f);f.connect(g);g.connect(this.master);
        this.active.add(s);s.onended=()=>{this.active.delete(s);try{s.disconnect();f.disconnect();g.disconnect();}catch{}};
        s.start(start,bubble?0:clamp(this.random(),0,1)*Math.max(0,this.noise.duration-dur-.01),dur);
      }catch{this.active.delete(s);try{s?.disconnect();f?.disconnect();g?.disconnect();}catch{}}
    }
    return true;
  }
  stopVoices(){for(const s of this.active)try{s.stop();}catch{}this.active.clear();this.last.clear();this.lastEvent=-Infinity;}
  dispose(){this.closed=true;this.stopVoices();try{this.context?.close()?.catch?.(()=>{});}catch{}this.context=null;this.noise=null;this.bubble=null;}
}
const clearTracks=stream=>{try{for(const t of stream?.getTracks?.()||[])t.stop();}catch{}};
function newRecordCanvas(doc,w,h){const canvas=doc.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;}
function paintFrame(out,ctx,src){
  const r=fitRect(src.videoWidth||src.width,src.videoHeight||src.height,out.width,out.height);
  if(!r)return false;
  ctx.fillStyle='#111619';ctx.fillRect(0,0,out.width,out.height);
  ctx.drawImage(src,r.x,r.y,r.width,r.height);return true;
}
function canvasStream(canvas,fps){
  // Manual frame request avoids over-recording inactive render ticks when available.
  let stream=canvas.captureStream(0),track=stream.getVideoTracks()[0];
  if(typeof track?.requestFrame!=='function'){clearTracks(stream);stream=canvas.captureStream(fps);track=stream.getVideoTracks()[0];}
  return {stream,track};
}
function newRecorder(C,stream,mime,bitrate){return new C(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:bitrate});}
function eventPromise(target,event,timeoutMs){
  return new Promise((resolve,reject)=>{let timer;const finish=(err)=>{clearTimeout(timer);target.removeEventListener(event,onDone);target.removeEventListener('error',onError);err?reject(err):resolve();};const onDone=()=>finish();const onError=()=>finish(new Error('Video kaydı açılamadı.'));target.addEventListener(event,onDone,{once:true});target.addEventListener('error',onError,{once:true});timer=setTimeout(()=>finish(new Error('Video hazırlanırken zaman aşımı.')),timeoutMs);});
}
export class StudioRecorder{
  constructor({getCanvas,requestRender=()=>{},onChange=()=>{},limits=LIMITS,doc=globalThis.document,MediaRecorderClass=globalThis.MediaRecorder,now=()=>performance.now()}={}){
    this.getCanvas=getCanvas;this.requestRender=requestRender;this.onChange=onChange;this.limits={...LIMITS,...limits};this.doc=doc;this.C=MediaRecorderClass;this.now=now;
    this.state='idle';this.session=null;this.clip=null;this.error='';this.disposed=false;this.exportSession=null;
  }
  get available(){const c=this.getCanvas?.();return !!(this.C&&this.doc&&c&&typeof c.captureStream==='function');}
  get elapsedMs(){return this.session?Math.max(0,this.now()-this.session.started):0;}
  notify(){try{this.onChange(this);}catch{}}
  start(){
    if(this.disposed||this.state==='recording'||this.state==='stopping'||this.state==='encoding')return false;
    if(!this.available){this.error='Bu tarayıcı tuval video kaydını desteklemiyor.';this.notify();return false;}
    const source=this.getCanvas(),size=recordingSize(source.width,source.height,this.limits);
    if(!size){this.error='Çizim yüzeyi henüz hazır değil.';this.notify();return false;}
    let stream=null;
    try{
      const canvas=newRecordCanvas(this.doc,size.width,size.height),ctx=canvas.getContext('2d',{alpha:false});
      if(!ctx)throw new Error('Kayıt yüzeyi oluşturulamadı.');
      ctx.fillStyle='#111619';ctx.fillRect(0,0,canvas.width,canvas.height);
      const cap=canvasStream(canvas,this.limits.fps);stream=cap.stream;
      const recorder=newRecorder(this.C,stream,chooseRecorderMime(this.C),this.limits.bitrate);
      const sess={canvas,ctx,stream,track:cap.track,recorder,chunks:[],bytes:0,started:this.now(),lastFrame:-Infinity,frames:0,timer:null,invalid:false};
      this.session=sess;this.clip=null;this.error='';this.state='recording';
      recorder.ondataavailable=e=>{
        if(this.session!==sess||!e.data?.size||sess.invalid)return;
        if(sess.bytes+e.data.size>this.limits.bytes){sess.invalid=true;sess.chunks=[];sess.bytes=0;this.error='Video bellek sınırını aştı; daha kısa kayıt deneyin.';this.stop();return;}
        sess.chunks.push(e.data);sess.bytes+=e.data.size;
      };
      recorder.onerror=()=>{sess.invalid=true;this.error='Video kodlayıcısı durdu.';this.stop();};
      recorder.onstop=()=>this.finish(sess);
      recorder.start(500);
      sess.timer=setTimeout(()=>this.stop(),this.limits.durationMs);
      this.notify();this.requestRender();return true;
    }catch(err){clearTracks(stream);this.session=null;this.state='idle';this.error='Kayıt başlatılamadı: '+(err?.message||'tarayıcı hatası');this.notify();return false;}
  }
  frame(source,t=this.now()){
    const s=this.session;if(!s||this.state!=='recording'||s.invalid)return false;
    if(t-s.started>=this.limits.durationMs){this.stop();return false;}
    if(t-s.lastFrame<1000/this.limits.fps)return false;
    try{
      if(!paintFrame(s.canvas,s.ctx,source))return false;
      s.track?.requestFrame?.();s.lastFrame=t;s.frames++;return true;
    }catch{this.error='Tuval görüntüsü kaydedilemedi.';s.invalid=true;this.stop();return false;}
  }
  stop(){
    const s=this.session;if(!s||this.state!=='recording')return false;
    this.state='stopping';clearTimeout(s.timer);this.notify();
    try{if(s.recorder.state!=='inactive')s.recorder.stop();else this.finish(s);}
    catch{this.finish(s);}return true;
  }
  finish(s){
    if(this.session!==s)return;
    clearTimeout(s.timer);clearTracks(s.stream);this.session=null;
    const mime=s.recorder.mimeType||s.chunks[0]?.type||'video/webm';
    if(!s.invalid&&s.chunks.length&&s.frames>0){
      const blob=new Blob(s.chunks,{type:mime});this.clip={blob,mime,durationMs:Math.min(this.limits.durationMs,Math.max(1,this.now()-s.started)),width:s.canvas.width,height:s.canvas.height,frames:s.frames};
    }else if(!this.error)this.error='Kayıt boş. Çizim yüzeyi açıldıktan sonra yeniden deneyin.';
    s.chunks=[];this.state='idle';this.notify();
  }
  async encodeTimelapse(speed=4){
    if(this.disposed||this.state!=='idle'||!this.clip)return null;
    speed=[2,4].includes(Number(speed))?Number(speed):4;
    const clip=this.clip;this.state='encoding';this.error='';this.notify();
    try{
      if(!/^video\/webm/i.test(clip.mime))throw new Error('Bu tarayıcının kodlayıcısı WebM değil; normal video indirilebilir.');
      const encoded=new Uint8Array(await clip.blob.arrayBuffer());
      if(this.disposed)return null;
      const timed=scaleWebMTimestamps(encoded,speed),blob=new Blob([timed],{type:clip.mime});
      return {blob,mime:blob.type,speed,width:clip.width,height:clip.height,method:'webm-retime'};
    }catch(err){if(!this.disposed)this.error='Hızlandırılmış video hazırlanamadı: '+(err?.message||'tarayıcı hatası');return null;}
    finally{if(!this.disposed){this.state='idle';this.notify();}}
  }
  dispose(){this.disposed=true;this.exportSession?.cancel?.();const sess=this.session;if(sess){clearTimeout(sess.timer);this.session=null;try{if(sess.recorder.state!=='inactive')sess.recorder.stop();}catch{}clearTracks(sess.stream);sess.chunks=[];}this.clip=null;this.state='idle';}
}
function loadSettings(storage=globalThis.localStorage){try{return normalizeAsmrSettings(JSON.parse(storage.getItem(KEY)||'{}'));}catch{return normalizeAsmrSettings();}}
function saveSettings(settings,storage=globalThis.localStorage){try{storage.setItem(KEY,JSON.stringify(settings));}catch{}}
const CSS=' .studio-media{margin-top:12px;padding:12px;border:1px solid rgba(160,181,185,.24);border-radius:12px;background:rgba(8,18,23,.46);color:inherit}.studio-media summary{cursor:pointer;font-weight:700}.studio-media-body{display:grid;gap:12px;margin-top:11px}.studio-media-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.studio-media-row label{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.studio-media input[type=range]{width:126px;max-width:44vw}.studio-media button,.studio-media a{white-space:normal}.studio-media p{margin:0;font-size:.86rem;line-height:1.4;opacity:.86}.studio-media video{width:min(100%,560px);max-height:34vh;object-fit:contain;background:#111;border-radius:9px}.studio-recording-badge{position:absolute;top:14px;left:14px;z-index:45;border:1px solid #e67575;color:#fff;background:#6f272be8;border-radius:999px;padding:7px 11px;font-size:12px;cursor:pointer;box-shadow:0 2px 10px #0006}.studio-recording-badge[hidden],.studio-media [hidden]{display:none!important}.studio-media a[download]{text-decoration:underline;color:#d9c58e}.studio-media .button:disabled{opacity:.55;cursor:not-allowed}';
function addEl(doc,tag,text=''){const el=doc.createElement(tag);if(text)el.textContent=text;return el;}
function formatTime(ms){const n=Math.max(0,Math.floor(ms/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
export function mountStudioMedia({container,stage,getCanvas,requestRender=()=>{},doc=globalThis.document,onStatus=()=>{},limits=LIMITS}={}){
  if(!container||!stage||typeof getCanvas!=='function')throw new TypeError('Studio media requires container, stage and getCanvas.');
  const settings=loadSettings(),asmr=new AsmrEngine({settings});
  let originalURL=null,fastURL=null,shownClip=null,shownFast=null,ticker=null,closed=false;
  const style=addEl(doc,'style',CSS);style.dataset.studioMedia='true';doc.head.append(style);
  const wrap=addEl(doc,'details');wrap.className='studio-media';wrap.setAttribute('aria-label','ASMR ve video');
  wrap.append(addEl(doc,'summary','Ses ve eser videosu'));
  const body=addEl(doc,'div');body.className='studio-media-body';wrap.append(body);
  const audioRow=addEl(doc,'div');audioRow.className='studio-media-row';
  const audioLabel=addEl(doc,'label'),audioToggle=addEl(doc,'input');audioToggle.type='checkbox';audioToggle.checked=settings.enabled;audioLabel.append(audioToggle,doc.createTextNode(' ASMR su, fırça ve kâğıt efektleri'));
  const volumeLabel=addEl(doc,'label'),volume=addEl(doc,'input');volume.type='range';volume.min='0';volume.max='100';volume.value=String(Math.round(settings.volume*100));volume.setAttribute('aria-label','ASMR ses seviyesi');const volText=addEl(doc,'span',volume.value+'%');volumeLabel.append(doc.createTextNode('Ses'),volume,volText);audioRow.append(audioLabel,volumeLabel);body.append(audioRow);
  const audioStatus=addEl(doc,'p',asmr.available?'Ses yalnız araç temasında çalar. Müzik yok.':'Bu tarayıcı Web Audio efektlerini desteklemiyor.');audioStatus.setAttribute('role','status');body.append(audioStatus);audioToggle.disabled=!asmr.available;volume.disabled=!asmr.available;
  const note=addEl(doc,'p','Ekranın yalnız çizim tuvali kaydedilir; kamera, mikrofon ve dış yükleme yok. En çok 90 sn / 24 MB.');body.append(note);
  const row=addEl(doc,'div');row.className='studio-media-row';
  const button=(text)=>{const b=addEl(doc,'button',text);b.type='button';b.className='button subtle';return b;};
  const start=button('● Eser kaydını başlat'),stop=button('Kaydı durdur');stop.disabled=true;row.append(start,stop);body.append(row);
  const status=addEl(doc,'p','Kayıt hazır.');status.setAttribute('role','status');body.append(status);
  const panel=addEl(doc,'div');panel.hidden=true;panel.className='studio-media-body';
  const player=addEl(doc,'video');player.controls=true;player.muted=true;player.playsInline=true;player.setAttribute('aria-label','Eser videosu önizlemesi');panel.append(player);
  const actions=addEl(doc,'div');actions.className='studio-media-row';
  const select=addEl(doc,'select');select.setAttribute('aria-label','Hızlandırma oranı');for(const val of [2,4]){const option=addEl(doc,'option',val+'× hız');option.value=String(val);select.append(option);}select.value='4';
  const play=button('Baştan tekrar izle'),encode=button('Hızlandırılmış video oluştur');
  const sourceLink=addEl(doc,'a','Normal videoyu indir'),fastLink=addEl(doc,'a','Hızlandırılmış videoyu indir');sourceLink.className='button subtle';fastLink.className='button subtle';fastLink.hidden=true;
  actions.append(select,play,encode,sourceLink,fastLink);panel.append(actions);body.append(panel);container.append(wrap);
  const badge=addEl(doc,'button','● Kayıt · Durdur');badge.type='button';badge.className='studio-recording-badge';badge.hidden=true;badge.setAttribute('aria-label','Eser video kaydını durdur');stage.append(badge);
  function revokeOriginal(){if(originalURL)URL.revokeObjectURL(originalURL);originalURL=null;player.removeAttribute('src');try{player.load();}catch{}}
  function revokeFast(){if(fastURL)URL.revokeObjectURL(fastURL);fastURL=null;shownFast=null;fastLink.hidden=true;fastLink.removeAttribute('href');}
  function setStatus(t){status.textContent=t;try{onStatus(t);}catch{}}
  const rec=new StudioRecorder({getCanvas,requestRender,limits,doc,onChange:refresh});
  function refresh(){
    if(closed)return;
    const recording=rec.state==='recording',busy=rec.state==='stopping'||rec.state==='encoding';
    start.disabled=recording||busy||!rec.available;stop.disabled=!recording;
    badge.hidden=!recording;encode.disabled=busy||recording||!rec.clip;select.disabled=busy||recording;play.disabled=busy||recording;
    if(recording){
      setStatus('Kayıt sürüyor · '+formatTime(rec.elapsedMs)+' / '+formatTime(rec.limits.durationMs));
      badge.textContent='● '+formatTime(rec.elapsedMs)+' · Durdur';
      if(!ticker)ticker=setInterval(refresh,500);
    }else if(ticker){clearInterval(ticker);ticker=null;}
    if(rec.state==='stopping')setStatus('Video kaydediliyor…');
    else if(rec.state==='encoding')setStatus('Gerçek hızlandırılmış video hazırlanıyor…');
    else if(rec.error)setStatus(rec.error);
    else if(!rec.available)setStatus('Bu tarayıcı video kaydını desteklemiyor.');
    else if(rec.state==='idle'&&rec.clip&&shownClip!==rec.clip){
      revokeOriginal();revokeFast();shownClip=rec.clip;originalURL=URL.createObjectURL(rec.clip.blob);player.src=originalURL;player.playbackRate=Number(select.value);sourceLink.href=originalURL;sourceLink.download='ebru-kayit.'+extensionForMime(rec.clip.mime);panel.hidden=false;
      setStatus('Kayıt hazır · '+formatTime(rec.clip.durationMs)+' · '+(rec.clip.blob.size/1048576).toFixed(1)+' MB.');
    }
    if(recording&&!rec.clip){revokeOriginal();revokeFast();shownClip=null;panel.hidden=true;}
  }
  function updateAudio(){
    const s=asmr.configure({enabled:audioToggle.checked,volume:Number(volume.value)/100});volText.textContent=volume.value+'%';saveSettings(s);
    if(!s.enabled)audioStatus.textContent='ASMR sesleri kapalı.';
  }
  audioToggle.addEventListener('change',async()=>{updateAudio();if(audioToggle.checked){audioStatus.textContent='Ses hazırlanıyor…';const ok=await asmr.unlock();if(audioToggle.checked)audioStatus.textContent=ok?'ASMR açık · araçlarla birlikte çalar.':'İlk tuval temasında ses etkinleşecek.';}});
  volume.addEventListener('input',updateAudio);
  const gesture=e=>{if(!closed&&e.isTrusted&&asmr.settings.enabled&&!asmr.ready)void asmr.unlock().then(ok=>{if(ok&&!closed&&asmr.settings.enabled)audioStatus.textContent='ASMR açık · araçlarla birlikte çalar.';});};
  doc.addEventListener('pointerdown',gesture,true);doc.addEventListener('keydown',gesture,true);
  start.addEventListener('click',()=>{if(rec.start()){wrap.open=false;player.pause();if(typeof container.close==='function'&&container.open)container.close();requestRender();}});
  const stopAction=()=>{if(rec.stop()){wrap.open=true;if(!container.open&&typeof container.showModal==='function'&&!doc.querySelector('dialog[open]'))try{container.showModal();}catch{}}};
  stop.addEventListener('click',stopAction);badge.addEventListener('click',stopAction);
  select.addEventListener('change',()=>{player.playbackRate=Number(select.value);});
  play.addEventListener('click',()=>{if(!rec.clip)return;player.currentTime=0;player.playbackRate=Number(select.value);void player.play().catch(()=>setStatus('Önizlemeyi başlatmak için video oynat düğmesini kullanın.'));});
  encode.addEventListener('click',async()=>{revokeFast();player.pause();const speed=Number(select.value),result=await rec.encodeTimelapse(speed);if(!result||closed)return;shownFast=result;fastURL=URL.createObjectURL(result.blob);fastLink.href=fastURL;fastLink.download='ebru-hizlandirilmis-'+result.speed+'x.'+extensionForMime(result.mime);fastLink.hidden=false;setStatus(result.speed+'× hızlandırılmış gerçek video hazır · '+(result.blob.size/1048576).toFixed(1)+' MB.');});
  const dispose=()=>{if(closed)return;closed=true;clearInterval(ticker);doc.removeEventListener('pointerdown',gesture,true);doc.removeEventListener('keydown',gesture,true);rec.dispose();asmr.dispose();revokeOriginal();revokeFast();badge.remove();wrap.remove();style.remove();globalThis.removeEventListener?.('pagehide',pagehide);};
  const pagehide=e=>{if(!e.persisted)dispose();else if(rec.state==='recording')rec.stop();};
  globalThis.addEventListener?.('pagehide',pagehide);
  refresh();
  return {soundEvent:(kind,options)=>asmr.soundEvent(kind,options),frame:(canvas,t)=>rec.frame(canvas||getCanvas(),t),dispose,recorder:rec,asmr,element:wrap};
}
