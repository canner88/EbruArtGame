// Deterministic native regression: no fabricated pixel or plan data.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {openCore} from './engine.mjs';
import {materialR8Plan,materialR8Breeze,mentorR7Steps} from './mentor-r7.mjs';
const bytes=readFileSync(process.env.EBRU_WASM||'ebru-core.wasm');
const core=await openCore(bytes);
const hash=b=>createHash('sha256').update(b).digest('hex');
const equal=(a,b)=>assert.deepEqual(a,b);
assert.equal(hash(bytes),'066ddda960ae858ec2f74dcdbaddc61ee393bde00cf641509dc0d00766a128cc');
const modes={art:core.planArt,smart:core.planSmart,classic:core.plan};
const configs=[
 {kitre:50,od:50,density:50},
 {kitre:85,od:35,density:60},
 {kitre:20,od:55,density:35},
 {kitre:0,od:100,density:0},
 {kitre:100,od:0,density:100}
];
const ratios=[9/16,3/2,16/9];
let recipes=0,defaultCompatibility=0,windMatches=0,observedDifferences=0,stepsValid=0;
const pixels=[];
for(const [mode,fn] of Object.entries(modes))for(let style=0;style<11;style++)for(let i=0;i<ratios.length;i++){
 const aspect=ratios[i],theme=i%3,seed=[1428,8031,4294967295][i];
 for(const c of configs)for(const observedTiming of [false,true]){
  const config={...c,observedTiming,breeze:true};
  const {base,actions,breezeApplied}=materialR8Plan(core,mode,style,theme,seed,aspect,config);
  const expected=fn(style,theme,seed,aspect);
  // Prior main R7 algorithm used these exact native f32 material transformations.
  const rFn=observedTiming?core.observedMaterialRadius:core.materialRadius,m=[c.kitre/100,c.od/100,c.density/100];
  for(let j=0;j<expected.length;j+=8)if(expected[j]===0)expected[j+3]=rFn(expected[j+3],...m);
  equal(base,expected);
  const noWind=materialR8Plan(core,mode,style,theme,seed,aspect,{...config,breeze:false});
  equal(noWind.actions,base);
  if(!observedTiming&&c===configs[0]){equal(base,fn(style,theme,seed,aspect));defaultCompatibility++}
  if(observedTiming&&c.od!==50){
   const old=materialR8Plan(core,mode,style,theme,seed,aspect,{...config,observedTiming:false}).base;
   if(!old.every((x,j)=>x===base[j]))observedDifferences++;
  }
  if(breezeApplied){
   const oldWind=new Float32Array(expected.length+16);
   oldWind.set(expected);oldWind.set([6,aspect*.3533333333,.38,.29,1,.14,.05,1.5,6,aspect*.64,.61,.28,1,-.11,-.045,1.5],expected.length);
   equal(actions,oldWind);equal(materialR8Breeze(base,aspect,1.5),actions);
   windMatches++;
  }else equal(actions,expected);
  const steps=mentorR7Steps(actions,style);
  assert.ok(steps.length>0&&steps.length<=8);
  assert.equal(steps.at(-1).end,actions.length/8);
  assert.ok(steps.every((x,j)=>x.start===(j?steps[j-1].end:0)));
  stepsValid++;
  recipes++;
  // Render a representative real native set of flower, decorative and traditional patterns.
  if(mode==='art'&&[0,3,8].includes(style)&&i===1&&[configs[0],configs[1],configs[2]].includes(c)){
   const canonical=core.render(actions,96,64,0xeee4cc,true);
   const mentor=materialR8Plan(core,mode,style,theme,seed,aspect,config).actions;
   equal(core.render(mentor,96,64,0xeee4cc,true),canonical);
   pixels.push({style,observedTiming,kitre:c.kitre,od:c.od,density:c.density,operations:actions.length/8,rgba:hash(canonical)});
  }
 }
}
assert.equal(recipes,990);
assert.equal(defaultCompatibility,99);
assert.ok(observedDifferences>200);
assert.equal(stepsValid,recipes);
assert.throws(()=>materialR8Plan(core,'art',8,0,0,1.5,{kitre:101}));
assert.throws(()=>materialR8Plan(core,'art',8,0,0,1.5,{od:NaN}));
assert.throws(()=>materialR8Plan(core,'unknown',8,0,0,1.5,{}));
assert.throws(()=>materialR8Breeze(new Float32Array(8),1.5,1.6));
const full=new Float32Array(512*8);equal(materialR8Breeze(full,1.5),full);
console.log(JSON.stringify({recipes,defaultCompatibility,windMatches,observedDifferences,stepsValid,renderedCases:pixels.length,wasmSha256:hash(bytes),pixels},null,2));
