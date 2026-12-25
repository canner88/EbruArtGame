import test from 'node:test';
import assert from 'node:assert/strict';
import {RegionalGameplaySession,REGIONAL_GAMEPLAY,applyReserveMask} from './regional-gameplay.js';
const pos=(x,y,color='#123b63',previous=null)=>({x,y,color,previous,radius:48,strength:.65,pressure:.8,baseColor:'#eee7d3'});
const paint=s=>{s.observe({type:'stroke',tool:'drop',color:'#123b63'});s.observe({type:'stroke',tool:'spray',color:'#a34f32'});};
const act=(s,id,input,param)=>{assert(s.arm(id),id);if(param!==undefined)s.setParameter(id,param);const p=s.plan(input);assert(p.ok,p.reason);assert(p.ops.length);assert(s.commit(p));assert(!s.commit(p));return p;};
const drag=(s,id,coords,parameter)=>{for(const [x,y,px,py] of coords)act(s,id,pos(x,y,'#123b63',{x:px,y:py}),parameter);};
const centre=[[520,320,480,320],[540,360,500,360],[450,350,490,350],[420,280,460,280],[530,260,490,260]];
const board=[[200,440,150,440],[350,480,300,480],[500,500,450,500],[650,450,600,450]];
const runs={
 osmanli:s=>{for(const c of ['#123b63','#c05739','#d1ad5a'])act(s,'hatip',pos(480,320,c));drag(s,'petal',[[520,340,480,320],[450,350,480,320],[450,290,480,320],[510,280,480,320]]);},
 iran:s=>{drag(s,'cloud',board);drag(s,'border',[[80,100,40,100],[80,150,40,150],[80,200,40,200],[80,250,40,250]]);},
 cin:s=>{act(s,'inkwash',pos(240,420),20);act(s,'inkwash',pos(600,470),80);drag(s,'negative-air',board);},
 japon:s=>{act(s,'sumi',pos(480,320,'#20262b'));assert.equal(s.plan(pos(480,320,'#20262b')).ok,false);const clear=act(s,'dispersant-ring',pos(480,320));assert.equal(clear.consumePigment,false);act(s,'sumi',pos(480,320,'#304b69'));act(s,'dispersant-ring',pos(480,320));drag(s,'air',centre);},
 hint:s=>{act(s,'reserve',pos(450,310));drag(s,'vein',board);const p=new Uint8ClampedArray(96*64*4).fill(25),copy=s.applyMask(p,96,64,'#eee3c6',{preview:true});assert.notEqual(copy,p);assert.equal(s.maskApplied,false);assert(s.confirmMask());assert(s.maskApplied);},
 arabic:s=>{act(s,'mirror',pos(320,260,'#e4ba65'));act(s,'mirror',pos(200,420,'#cfa35d'));drag(s,'rosette',centre,8);},
 italya:s=>{for(const [x,y] of [[240,240],[480,320],[620,440]])act(s,'glass',pos(x,y),75);drag(s,'spiral-lane',centre);},
 meksika:s=>{for(const [x,y] of [[240,240],[480,320],[620,440]])assert.equal(act(s,'festival-fan',pos(x,y)).ops.length,5);drag(s,'festival-rhythm',centre);},
 afrika:s=>{for(const [x,y] of [[240,240],[480,320],[620,440]])assert.equal(act(s,'weave-knot',pos(x,y)).ops.length,4);drag(s,'weave-band',[[200,260,150,260],[400,360,400,310],[500,360,450,360],[620,440,620,400]]);},
 amerika:s=>{drag(s,'dripline',centre);drag(s,'neon-pour',centre);}
};
test('ten distinct profiles and bath settings, four fictional (no Korea/Irish/Iceland)',()=>{
 assert.equal(Object.keys(REGIONAL_GAMEPLAY).length,10);assert.equal(new Set(Object.values(REGIONAL_GAMEPLAY).map(p=>JSON.stringify(p.bath))).size,10);assert.equal(Object.values(REGIONAL_GAMEPLAY).filter(p=>p.fiction).length,4);assert.deepEqual(Object.values(REGIONAL_GAMEPLAY).filter(p=>p.fiction).map(p=>p.id.split('-')[0]),['italya','meksika','afrika','amerika']);assert(Object.values(REGIONAL_GAMEPLAY).every(p=>p.actions.length>=2));
});
for(const [theme,run] of Object.entries(runs))test(theme+' goals require actual committed regional operations and successful print',()=>{
 const s=new RegionalGameplaySession(theme);s.start();paint(s);assert.equal(s.observe({type:'print',quality:100}).completed,false);run(s);assert(s.goals().every(x=>x.done),JSON.stringify(s.goals()));assert.equal(s.observe({type:'print',quality:20}).completed,false);assert(s.observe({type:'print',quality:88}).completed);assert(!s.observe({type:'print',quality:100}).completed);
});
test('practice without reward; plan pure before commit; reserve preview never mutates source or marks accepted until confirmed',()=>{
 const s=new RegionalGameplaySession('hint');s.start({practiceOnly:true});s.arm('reserve');const p=s.plan(pos(480,320));assert(p.ok);assert.equal(s.mask,null);assert(s.commit(p));assert(s.mask);
 const pixels=new Uint8ClampedArray(960*640*4).fill(17),out=s.applyMask(pixels,960,640,'#eee3c6',{preview:true});assert(!s.maskApplied);assert.notEqual(out,pixels);const center=(320*960+480)*4;assert.equal(out[center],238);assert.equal(pixels[center],17);assert.equal(out[0],17);assert(s.confirmMask());assert(s.maskApplied);assert.equal(s.observe({type:'print',quality:100}).completed,false);
});
test('reject incorrect regional action zones and gestures; adjustable actual ops',()=>{
 const s=new RegionalGameplaySession('iran');s.start();s.arm('border');assert.equal(s.plan(pos(480,320,'#123b63',{x:460,y:320})).ok,false);
 const c=new RegionalGameplaySession('cin');c.start();c.arm('inkwash');assert.equal(c.plan(pos(480,120)).ok,false);c.setParameter('inkwash',0);const a=c.plan(pos(350,480));c.setParameter('inkwash',100);const b=c.plan(pos(350,480));assert(a.ops[0].profile.opacity>b.ops[0].profile.opacity);assert.notEqual(a.ops[0].color,b.ops[0].color);assert.equal(c.commit(a),false);
 const arab=new RegionalGameplaySession('arabic');arab.start();arab.arm('rosette');arab.setParameter('rosette',4);const four=arab.plan(pos(560,340,'#123b63',{x:530,y:320}));arab.setParameter('rosette',8);const eight=arab.plan(pos(560,340,'#123b63',{x:530,y:320}));assert.equal(four.ops.length,4);assert.equal(eight.ops.length,8);
});
