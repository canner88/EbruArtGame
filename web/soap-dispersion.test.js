import test from 'node:test';
import assert from 'node:assert/strict';
import {dispersionGeometry,soapInverse,SOAP_DISPERSION_GLSL} from './soap-dispersion.js';
import {trayRayBoundary} from './finite-film.js';
import {FluidSurface} from './fluid.js';

test('soap starts a bare hole and bounded finite radial displacement pushes exterior film instead of depositing',()=>{
 const r=.1,center={x:.5,y:.5},a=1.5,seed=0;
 const inside=soapInverse(center.x,center.y,.02,0,a,r,0,seed),outside=soapInverse(center.x,center.y,.125,0,a,r,0,seed);
 assert.equal(inside.clear,true);assert.equal(inside.source,0);assert.equal(inside.jacobian,0);
 assert.equal(outside.clear,false);assert(outside.source<.125);assert(outside.jacobian>=1);
 const boundary=trayRayBoundary(center.x,center.y,1,0,a),edge=soapInverse(center.x,center.y,boundary,0,a,r,0,seed);assert.equal(edge.source,boundary);assert.equal(edge.jacobian,1);
});
test('radial soap map conserves the integral of old film mass, including a wall-adjacent clipped footprint',()=>{
 const n=24000,sourceMass=s=>1+.7*Math.cos(s*13)+.12*s;
 for(const [x,y,angle] of [[.5,.5,.7],[.94,.5,0],[.95,.94,Math.PI/4]]){
  const a=1.5,r=.13,ux=Math.cos(angle),uy=Math.sin(angle),edge=trayRayBoundary(x,y,ux,uy,a),dr=edge/n;
  let original=0,result=0;
  for(let i=0;i<n;i++){const d=(i+.5)*dr,map=soapInverse(x,y,d*ux,d*uy,a,r,0,4);original+=sourceMass(d)*d*dr;if(!map.clear)result+=sourceMass(map.source)*map.jacobian*d*dr;}
  assert(Math.abs(result-original)/Math.max(original,1e-12)<.002,{result,original,edge});
 }
});
test('progressive soap growth transports residual film in old hole with its Jacobian instead of generating fresh mass',()=>{
 const n=24000,edge=.75,dr=edge/n,old=.05,r=.12,sourceMass=s=>.4+Math.exp(-(((s-.08)*15)**2));
 let original=0,result=0;for(let i=0;i<n;i++){const d=(i+.5)*dr,map=soapInverse(.5,.5,d,0,1.5,r,old,0);original+=sourceMass(d)*d*dr;assert(!map.clear);result+=sourceMass(map.source)*map.jacobian*d*dr;}
 assert(Math.abs(result-original)/original<.0005);const interior=soapInverse(.5,.5,.04,0,1.5,r,old,0);assert(interior.source>0&&interior.source<.04&&interior.jacobian>0&&interior.jacobian<1);
});
test('geometry rejects invalid and out-of-tray requests, caps extreme radii and ignores non-growth pass',()=>{
 assert.equal(dispersionGeometry(-1,10,5,100,80),null);assert.equal(dispersionGeometry(100,10,5,100,80),null);assert.equal(dispersionGeometry(10,80,5,100,80),null);assert.equal(dispersionGeometry(10,10,NaN,100,80),null);assert.equal(dispersionGeometry(10,10,0,100,80),null);assert.equal(dispersionGeometry(10,10,4,100,80,4),null);
 const g=dispersionGeometry(40,20,20000,100,80,5);assert.equal(g.x,.4);assert.equal(g.y,.75);assert.equal(g.rad,Math.hypot(100,80)/80);assert.equal(g.previousRad,5/80);
});
test('GPU method schedules identical bounded mapping for dye and coverage/mass without invoking new-pigment deposition',()=>{
 const calls=[],pair=k=>({read:{texture:k+'-read'},write:{texture:k+'-write'},swap(){[this.read,this.write]=[this.write,this.read];}}),dye=pair('dye'),materialFilm=pair('material');
 const fake={w:100,h:80,dye,materialFilm,cell:{x:.02,y:.025},dyeCell:{x:.01,y:.0125},materialActive:false,dirty:false,batch(fn){return fn();},pass(name,shader,values,target){calls.push({name,shader,values,target});},depositMaterial(){throw Error('must not create mass');}};
 assert(FluidSurface.prototype.disperse.call(fake,40,20,8,'#ece5d3',4));assert.equal(calls.length,2);assert.equal(calls[0].values.materialPass,0);assert.equal(calls[1].values.materialPass,1);assert.equal(calls[0].values.rad,calls[1].values.rad);assert.equal(calls[0].values.previousRad,calls[1].values.previousRad);assert.equal(calls[0].values.seed,calls[1].values.seed);assert.equal(dye.read.texture,'dye-write');assert.equal(materialFilm.read.texture,'material-write');assert(fake.dirty);assert.equal(fake.materialActive,false);
 assert.equal(FluidSurface.prototype.disperse.call(fake,40,20,8,'bad',4),false);assert.equal(calls.length,2);assert.match(SOAP_DISPERSION_GLSL,/vec4\(0\.\)/);assert.match(SOAP_DISPERSION_GLSL,/film\.a\*map\.w/);assert(!SOAP_DISPERSION_GLSL.includes('freshMass'));
});
