import test from 'node:test';
import assert from 'node:assert/strict';
import {contactSweepSamples,contactTailDecay} from './contact-flow.js';
import {PHYSICS_PRESETS} from './film-flow.js';
test('fine rake follows continuous path at typical pointer speed and respects render budget',()=>{
 const a={x:0,y:0},b={x:45,y:0},tip=3.5,points=contactSweepSamples(a,b,tip);
 assert.equal(points.length,15);assert.deepEqual(points.at(-1),b);
 let previous=a,sum=0;for(const p of points){const d=Math.hypot(p.x-previous.x,p.y-previous.y);assert(d<=tip*.88+1e-8);sum+=d;previous=p;}assert.equal(sum,45);
 assert.equal(contactSweepSamples(a,{x:2000,y:0},tip).length,16);
 assert.deepEqual(contactSweepSamples(a,a,tip),[]);
});
test('contact density is invariant under render resolution changes',()=>{
 const a=contactSweepSamples({x:0,y:0},{x:34,y:17},3);
 const b=contactSweepSamples({x:0,y:0},{x:68,y:34},6);
 assert.equal(a.length,b.length);
 for(let i=0;i<a.length;i++){assert.equal(a[i].x,b[i].x/2);assert.equal(a[i].y,b[i].y/2);}
});
test('release damps viscous bath gradually without changing active contact or watery/free setting much',()=>{
 const p=PHYSICS_PRESETS.traditional;
 assert.equal(contactTailDecay(.65,p,0),0);assert.equal(contactTailDecay(.65,p,.05),0);
 assert(contactTailDecay(.65,p,.12)>0);assert(contactTailDecay(.65,p,.3)>contactTailDecay(.65,p,.12));
 assert(contactTailDecay(.65,p,.3)>20*contactTailDecay(.2,PHYSICS_PRESETS.free,.3));
 assert.equal(contactTailDecay(.65,p,null),0);
});
import {contactVorticityScale,opticalWaveLifetime} from './contact-flow.js';
test('viscous direct contact suppresses artificial vortex confinement, explicit swirl stays full',()=>{
 const p=PHYSICS_PRESETS.traditional;
 assert.equal(contactVorticityScale(.65,p,null),1);
 assert(contactVorticityScale(.65,p,0)<.5&&contactVorticityScale(.65,p,0)>.35);
 assert(contactVorticityScale(.15,PHYSICS_PRESETS.free,0)>.95);
 assert(opticalWaveLifetime(.15,{waveDamping:1})>opticalWaveLifetime(.85,{waveDamping:1}));
});