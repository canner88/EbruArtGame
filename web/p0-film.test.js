import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceMotion,PHYSICS_PRESETS} from './film-flow.js';
import {bathProperties} from './fluid.js';
test('P0 pigment blend slider does not alter horizontal fluid velocity model',()=>{
 for(const profile of Object.values(PHYSICS_PRESETS))for(const [k,o] of [[.15,.2],[.65,.5],[.95,.8]]){
   const bath=bathProperties(k,o);
   assert.deepEqual(surfaceMotion(bath,0,profile),surfaceMotion(bath,1,profile));
 }
});
test('P0 physical slider profiles preserve distinct low and high inertia',()=>{
 const bath=bathProperties(.65,.5),a=surfaceMotion(bath,.12,PHYSICS_PRESETS.traditional),b=surfaceMotion(bath,.12,PHYSICS_PRESETS.free);
 assert.ok(a.damping>b.damping&&a.visc>b.visc&&a.vorticity<b.vorticity&&a.mobility<b.mobility);
});
