import {FluidSurface} from './fluid.js';
import {finiteDiskArea} from './finite-film.js';

// Fixed pixel geometry shared with Unreal RepeatedDropSharpness.
// RGB readback is a visible-area proxy, independent of material-film mass.
export function measureTray(renderer){
 const w=512,h=384, f=new FluidSurface(renderer,w,h);
 const clear=new Uint8Array(w*h*4);
 for(let i=3;i<clear.length;i+=4)clear[i]=255;
 f.setMix(0);f.setFlowMode('pavel');
 function read(){
  const pixels=new Uint8Array(clear.length);
  if(!f.read(pixels))throw Error('Missing GPU readback');
  return pixels;
 }
 function summary(bytes){
  let red=0,blue=0,mixed=0;
  for(let i=0;i<bytes.length;i+=4){
   // Remove common neutral contribution, including optical-density floor.
   const r=Math.max(0,bytes[i]-bytes[i+1])/255,b=Math.max(0,bytes[i+2]-bytes[i+1])/255;
   red+=r;blue+=b;mixed+=Math.min(r,b);
  }
  return {red,blue,mixed};
 }
 function drop(x,y,r,color,prev=0,filmMassRadius=r){
  f.deposit(x,y,r,color,false,{grain:0,softness:0,filmMassRadius},prev);
 }
 function snapshot(stage,pixels){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels),w,h),0,0);
  console.info('G2G_PNG '+stage+' '+canvas.toDataURL().split(',')[1]);
 }
 const out={};
 try{
  for(const [name,x,y] of [['center',256,192],['edge',4,192],['corner',4,4]]){
   f.upload(clear,true);drop(x,y,70,'#ff0000');
   const pixels=read(),expected=finiteDiskArea(70/h,x/w,1-y/h,w/h,x*.0205+y*.0185)*h*h;
   const {red}=summary(pixels);
   out[name]={red,expected,error:Math.abs(red/expected-1)};
  }
  f.upload(clear,true);drop(215,190,70,'#ff0000');
  const start=summary(read()).red;
  for(let i=0;i<12;i++){
   const a=2*Math.PI*i/12;
   for(let j=1;j<=4;j++)drop(215+65*Math.cos(a),190+65*Math.sin(a),19*Math.sqrt(j/4),'#0000ff',19*Math.sqrt((j-1)/4),19);
  }
  const before=read(),s=summary(before);
  out.repeat={start,...s,drift:Math.abs(s.red/start-1),circleError:Math.abs(s.red/(Math.PI*70*70)-1)};
  for(let k=0;k<16;k++){
   f.splatMany(Array.from({length:19},(_,i)=>({px:140+10*k,py:100+10*i,dx:10,dy:0,radius:5})));
   f.step(1/60);
  }
  const after=read();let changed=0,far=0;
  for(let i=0;i<after.length;i+=4)if(Math.abs(after[i]-before[i])+Math.abs(after[i+2]-before[i+2])>8){
   changed++;if((i/4)%w>=420)far++;
  }
  snapshot("after",before);snapshot("comb",after);
  out.comb={changed,far,...summary(after)};
  out.pass=['center','edge','corner'].every(k=>out[k].error<.01)&&out.repeat.drift<.01&&s.red>0&&s.blue>0&&changed>500&&far===0;
  return out;
 }finally{f.dispose();}
}
