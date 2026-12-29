import test from 'node:test';
import assert from 'node:assert/strict';
import {AsmrEngine,ASMR_EVENTS,StudioRecorder,normalizeAsmrSettings,fitRect,recordingSize,chooseRecorderMime,extensionForMime,scaleWebMTimestamps} from './studio-media.js';

test('ASMR is opt-in, volume bounded; only natural event kinds exist',()=>{
  assert.deepEqual(normalizeAsmrSettings(),{enabled:false,volume:.4});
  assert.deepEqual(normalizeAsmrSettings({enabled:true,volume:2}),{enabled:true,volume:1});
  assert.equal(normalizeAsmrSettings({enabled:1,volume:-4}).volume,0);
  for(const x of ['water','drop','brush','comb','needle','paper'])assert.ok(ASMR_EVENTS.includes(x));
  assert.ok(!ASMR_EVENTS.includes('music'));
});
const param=()=>({value:0,setValueAtTime(){},setTargetAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
let audioContextCount=0;
class MockAudioContext{
  constructor(){audioContextCount++;this.currentTime=1;this.sampleRate=1000;this.state='suspended';this.destination={};this.sources=[];}
  createGain(){return {gain:param(),connect(){},disconnect(){}};}
  createBuffer(_ch,n,rate){const b=new Float32Array(n);return {duration:n/rate,getChannelData:()=>b};}
  createBiquadFilter(){return {Q:param(),frequency:param(),connect(){},disconnect(){}};}
  createBufferSource(){const s={connect(){},disconnect(){},start(...args){this.started=args;},stop(){this.onended?.();}};this.sources.push(s);return s;}
  resume(){this.state='running';return Promise.resolve();}
  close(){this.state='closed';return Promise.resolve();}
}
test('sound uses unlocked procedural buffers only, throttles repeated events, mutes and cleans up',async()=>{
  audioContextCount=0;
  const a=new AsmrEngine({AudioContextClass:MockAudioContext,random:()=>.3});
  assert.equal(a.soundEvent('drop'),false);assert.equal(audioContextCount,0);
  assert.equal(await a.unlock(),false);a.configure({enabled:true,volume:.5});
  assert.equal(await a.unlock(),true);assert.equal(audioContextCount,1);
  assert.equal(a.soundEvent('drop'),true);assert.equal(a.context.sources.length,2);
  assert.equal(a.soundEvent('drop'),false);
  a.context.currentTime+=.25;assert.equal(a.soundEvent('drop'),true);
  a.configure({enabled:false,volume:.5});assert.equal(a.active.size,0);assert.equal(a.soundEvent('paper'),false);
  a.dispose();assert.equal(a.context,null);
});
test('capture geometry letterboxes and caps even-sized output; MIME negotiation',()=>{
  assert.deepEqual(fitRect(1600,900,400,400),{x:0,y:87.5,width:400,height:225});
  assert.deepEqual(recordingSize(1920,1080),{width:960,height:540});
  assert.deepEqual(recordingSize(1080,1920),{width:302,height:540});
  assert.equal(recordingSize(0,1),null);
  assert.equal(chooseRecorderMime({isTypeSupported:x=>x==='video/webm'}),'video/webm');
  assert.equal(extensionForMime('video/mp4;codecs=avc1'),'mp4');
});
function mockCapture(){
  let stopped=0,frames=0,drawn=0;
  const track={requestFrame(){frames++;},stop(){stopped++;}};
  const stream={getVideoTracks:()=>[track],getTracks:()=>[track]};
  const c={width:640,height:480,captureStream:()=>stream,getContext:()=>({fillRect(){},drawImage(){drawn++;}})};
  const doc={createElement:()=>({...c})};
  return {doc,c,counts:()=>({stopped,frames,drawn})};
}
class MockRecorder{
 constructor(_stream,{mimeType}){this.mimeType=mimeType;this.state='inactive';}
 static isTypeSupported(m){return m==='video/webm';}
 start(){this.state='recording';}
 stop(){this.state='inactive';this.ondataavailable?.({data:new Blob(['abcdefgh'],{type:this.mimeType})});this.onstop?.();}
}
test('capture starts explicitly, throttles frame copies, makes bounded clip and stops track',()=>{
  const f=mockCapture();let now=0;const rec=new StudioRecorder({getCanvas:()=>f.c,doc:f.doc,MediaRecorderClass:MockRecorder,now:()=>now,limits:{durationMs:1000}});
  assert.equal(rec.frame(f.c,0),false);assert.equal(rec.start(),true);
  assert.equal(rec.frame(f.c,0),true);now=10;assert.equal(rec.frame(f.c,now),false);
  now=100;assert.equal(rec.frame(f.c,now),true);
  now=300;assert.equal(rec.stop(),true);
  assert.equal(rec.state,'idle');assert.equal(rec.clip.frames,2);assert.equal(rec.clip.blob.size,8);assert.equal(f.counts().stopped,1);
  rec.dispose();
});
test('recording duration and byte limits stop capture without returning corrupt clip',()=>{
  const f=mockCapture();let now=0;const rec=new StudioRecorder({getCanvas:()=>f.c,doc:f.doc,MediaRecorderClass:MockRecorder,now:()=>now,limits:{durationMs:90,bytes:3}});
  assert.equal(rec.start(),true);rec.frame(f.c,0);
  now=100;assert.equal(rec.frame(f.c,now),false);assert.equal(rec.state,'idle');assert.equal(rec.clip,null);assert.match(rec.error,/bellek/);
  rec.dispose();
});

test('WebM timestamp scaling preserves the encoded payload and rejects audio tracks',()=>{
  const elem=(id,body)=>{const bytes=Buffer.from(body);assert.ok(bytes.length<127);return Buffer.concat([Buffer.from(id,'hex'),Buffer.from([0x80|bytes.length]),bytes]);};
  const clock=elem('2ad7b1',[0x0f,0x42,0x40]),info=elem('1549a966',clock);
  const track=kind=>elem('ae',Buffer.concat([elem('83',[kind]),elem('23e383',[0x03,0xf9,0x40,0xaa])]));
  const tracks=elem('1654ae6b',track(1));
  const payload=elem('1f43b675',[0xaa,0xbb,0xcc,0xdd]);
  const original=Buffer.concat([elem('1a45dfa3',[]),elem('18538067',Buffer.concat([info,tracks,payload]))]);
  const out=Buffer.from(scaleWebMTimestamps(original,2));
  const clockOffset=original.indexOf(clock)+clock.length-3;
  assert.equal(original.readUIntBE(clockOffset,3),1000000);
  assert.equal(out.readUIntBE(clockOffset,3),500000);
  assert.equal(out.length,original.length);
  assert.deepEqual(out.subarray(-payload.length),payload);
  const both=elem('1654ae6b',Buffer.concat([track(1),track(2)]));
  const invalid=elem('18538067',Buffer.concat([info,both,payload]));
  assert.throws(()=>scaleWebMTimestamps(invalid,4),/Ses izli/);
  assert.throws(()=>scaleWebMTimestamps(new Uint8Array([1,2,3]),4));
});

// Every requested tool has its own original profile; burst aliases share
// the same cooldown and no accumulation can exceed the polyphony budget.
test('new tool effects are distinct; quiet bounded scheduling and procedural bubble decay',async()=>{
 const a=new AsmrEngine({AudioContextClass:MockAudioContext,settings:{enabled:true,volume:1},random:()=>.5});
 assert(await a.unlock());const samples=a.bubble.getChannelData(0);
 assert(samples.some(v=>Math.abs(v)>.15));
 assert(samples.slice(-10).every(v=>Math.abs(v)<.002));
 assert(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
 const profiles=new Map();
 for(const kind of ['drop','soap','spray','brush','broad','needle','comb','air','swirl','water','rinse','paper-place','paper-lift','paper']){
  a.stopVoices();a.context.currentTime+=1;const begin=a.context.sources.length;
  assert(a.soundEvent(kind,{intensity:1}),kind);
  const events=a.context.sources.slice(begin);
  profiles.set(kind,JSON.stringify(events.map(s=>[s.started[0]-a.context.currentTime,s.started[2],s.buffer===a.bubble])));
  assert(events.every(s=>s.started[2]>0&&s.started[2]<.6));
  assert(!a.soundEvent(kind,{intensity:1}),kind+' cooldown');
 }
 assert.equal(new Set(profiles.values()).size,profiles.size);
 a.stopVoices();a.context.currentTime+=1;assert(a.soundEvent('soap'));a.context.currentTime+=.1;assert(!a.soundEvent('dispersant'));
 a.context.currentTime+=.1;assert(a.soundEvent('dispersant'));assert(!a.soundEvent('drop')); // global gate
 a.stopVoices();a.context.currentTime+=1;assert(!a.soundEvent('drop',{intensity:0}));assert(!a.soundEvent('drop',{volume:0}));
 for(let i=0;i<100;i++){a.context.currentTime+=1;a.soundEvent('rinse');assert(a.active.size<=14);}
 a.configure({enabled:false,volume:1});assert.equal(a.active.size,0);a.dispose();
});
