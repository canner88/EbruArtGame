import test from 'node:test';
import assert from 'node:assert/strict';
import {FluidSurface,MAX_SPLATS,packSplats,depositRect,bathProperties} from './fluid.js';
import {FastFluidPasses} from './gpu-passes.js';
import {PHYSICS_DEFAULT} from './film-flow.js';

const close=(a,b,e=1e-5)=>assert(Math.abs(a-b)<e,`${a} != ${b}`);
const list=Array.from({length:19},(_,i)=>({px:100+i*13,py:240+i*7,dx:18,dy:-9,radius:7,radial:i%3,swirl:4}));
const pair=()=>({read:{texture:{id:'read'}},write:{texture:{id:'write'}},swap(){[this.read,this.write]=[this.write,this.read];}});
function mock(){
 const calls=[];
 const f={calls,params:bathProperties(),physics:{...PHYSICS_DEFAULT},mixAmount:.4,w:2880,h:1920,gw:384,gh:256,cell:{},dyeCell:{},
 seconds:0,v:pair(),wave:pair(),dye:pair(),dropBase:{texture:{id:'base'}},
 motion:FluidSurface.prototype.motion,regionalTheme:'osmanli',batch(fn){return fn();},pass(name,frag,values,dst){calls.push({name,frag,values,dst});},
 splat(...args){calls.push({name:'single',args});},
 deposit(...args){calls.push({name:'fullDeposit',args});this.dye.swap();this.dirty=true;},
 depositValues:FluidSurface.prototype.depositValues,depositMaterial:FluidSurface.prototype.depositMaterial,depositMaterialBatch:FluidSurface.prototype.depositMaterialBatch,materialFilm:pair(),materialActive:false
 };
 return f;
}
test('packSplats retains nineteen oriented tooth coordinates and exact signed motion with bounded force',()=>{
 const r=packSplats(list,960,640,240,160,{impulse:1.1},{swirlGain:1.2,waveGain:1},.4,1);
 assert.equal(r.count,MAX_SPLATS);
 for(let i=0;i<r.count;i++){
  close(r.points[i*4],list[i].px/960);close(r.points[i*4+1],1-list[i].py/640);
  close(r.points[i*4+2],18*240/960*23*1.1);close(r.points[i*4+3],9*160/640*23*1.1);
  close(r.effects[i*4],7/640);close(r.effects[i*4+1],i%3);
 }
 const capped=packSplats([{px:300,py:200,dx:-1e6,dy:8e6,radius:4,radial:-900,swirl:1e4}],960,640,240,160,{impulse:1},{swirlGain:1,waveGain:1},.4);
 close(Math.hypot(capped.points[2],capped.points[3]),220,.0001);
 assert.equal(capped.effects[1],-220);assert.equal(capped.effects[2],220);
});
test('batched rake dispatches exactly two draws per nineteen teeth, maintaining destinations and order',()=>{
 const f=mock(),original=f.v.read;
 const a=FluidSurface.prototype.splatMany.call(f,list);
 assert.deepEqual(a,{count:19,groups:1,draws:2});
 assert.deepEqual(f.calls.map(c=>c.name),['splatMany','waveSplatMany']);assert.equal(f.calls[0].values.src,original.texture);assert.equal(f.calls[0].values.count,19);
 assert.equal(f.v.write,original);
 const b=FluidSurface.prototype.splatMany.call(f,[...list,...list.slice(0,2)]);
 assert.deepEqual(b,{count:21,groups:2,draws:4});assert(f.seconds>0);
});
test('regional dye bounds cover maximal scallops, clipped at tray edges and converted to bottom-left',()=>{
 const r=depositRect(140,156,12,2880,1920);
 assert(r[0]<140-12*5.33);assert(r[1]<1920-156-12*5.33);
 assert(r[0]+r[2]>140+12*5.33);assert(r[1]+r[3]>1920-156+12*5.33);
 const edge=depositRect(1,1,18,1920,1280);assert.equal(edge[0],0);assert.equal(edge[1]+edge[3],1280);
 assert.equal(depositRect(-500,-500,5,1920,1280),null);
});
test('region batch preserves read texture and explicitly executes ordered pigment displacement + copy',()=>{
 const f=mock(),read=f.dye.read,write=f.dye.write;
 f.runner={draw(name,frag,values,dst,rect){f.calls.push({name,values,dst,rect});}};
 const drops=[{px:100,py:100,r:8,color:'#e84513'},{px:110,py:100,r:9,color:'#2847a4'}];
 const result=FluidSurface.prototype.depositMany.call(f,drops);
 assert.equal(result.count,2);assert.equal(result.scissored,2);assert.equal(result.draws,4);
 assert.deepEqual(f.calls.map(c=>c.name),['deposit','copy','deposit','copy','materialDeposit','materialDeposit']);
 assert.equal(f.dye.read,read);assert.equal(f.dye.write,write);
 assert.equal(f.calls[0].values.src,read.texture);assert.equal(f.calls[0].dst,write);
 assert.equal(f.calls[1].values.src,write.texture);assert.equal(f.calls[1].dst,read);
 assert(f.calls[2].values.pigment.z>f.calls[0].values.pigment.z);
 assert(result.pixels<f.w*f.h*.02);
});
test('regional deposition fails safely to standard whole-target sequential pass',()=>{
 const f=mock();let disposed=false;
 f.runner={draw(){throw Error('fixture');},dispose(){disposed=true;}};
 const result=FluidSurface.prototype.depositMany.call(f,[{px:40,py:40,r:3,color:'#92aaee'},{px:50,py:50,r:3,color:'#00ee44'}]);
 assert(disposed);assert.equal(f.runner,null);assert.deepEqual(f.calls.map(c=>c.name),['fullDeposit','fullDeposit','materialDeposit','materialDeposit']);
 assert.equal(result.count,2);assert.equal(result.scissored,0);
});
test('raw GPU draw uploads a vec4 uniform array and clears scissor for full passes',()=>{
 const events=[],gl={FLOAT_VEC4:1,FLOAT:2,FLOAT_VEC3:3,FLOAT_VEC2:4,SAMPLER_2D:5,INT:6,FRAMEBUFFER:7,SCISSOR_TEST:8,TRIANGLES:9,
 bindFramebuffer(){},viewport(){},useProgram(){},enable(v){events.push(['enable',v]);},disable(v){events.push(['disable',v]);},scissor(...a){events.push(['rect',...a]);},uniform4fv(loc,a){events.push(['array',loc,a.length]);},uniform1f(){},drawArrays(){events.push(['draw']);}};
 const t={width:10,height:10},q={active:true,gl,targets:new Map([[t,{}]]),lastScissor:null,compile(){return {prog:{},uniforms:[{name:'points',loc:'p',type:gl.FLOAT_VEC4,array:true}]};}};
 FastFluidPasses.prototype.draw.call(q,'p','', {points:new Float32Array(76)},t,[1,2,4,5]);
 FastFluidPasses.prototype.draw.call(q,'p','', {points:new Float32Array(76)},t);
 assert.deepEqual(events,[['enable',8],['rect',1,2,4,5],['array','p',76],['draw'],['disable',8],['array','p',76],['draw']]);
});

test('single contacts and batches bound pigment displacement and wave energy identically',()=>{
 for(const [radial,swirl] of [[900,-800],[-600,500],[NaN,Infinity],[18,-4]]){
  const f=mock(),s={...list[0],radius:12,radial,swirl};
  FluidSurface.prototype.splat.call(f,s.px,s.py,s.dx,s.dy,s.radius,radial,swirl);
  FluidSurface.prototype.splatMany.call(f,[s,list[1]]);
  const [flow,wave,batch]=f.calls.map(c=>c.values);
  close(flow.radial,batch.effects[1]);
  close(flow.swirl,batch.effects[2],.0001);
  close(wave.amplitude,batch.effects[3],1e-8);
 }
 const f=mock();
 FluidSurface.prototype.splat.call(f,100,200,NaN,0,12);
 assert.equal(f.calls.length,0);
});

test('larger drops include outer compression ring without widening fine spray',()=>{
 const [, ,wide]=depositRect(256,192,12,512,384);
 const [, ,fine]=depositRect(256,192,12,2880,1920);
 assert(wide>=2*12*13*1.066);
 assert(fine<=2*12*5.34+8);
});
