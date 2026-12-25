import test from 'node:test';
import assert from 'node:assert/strict';
import {CultureChallengeSession,CULTURE_CHALLENGES} from './culture-techniques.js';
const stroke=(tool,x,y,color='#123b63',distance=0)=>({type:'stroke',tool,x,y,color,distance});
const bath=kitre=>({type:'bath',kitre,od:.5});
const feed=(s,events)=>events.forEach(e=>s.observe(e));
const draw=(tool,points,colors=['#123b63'],distance=0)=>points.map((p,i)=>stroke(tool,...p,colors[i%colors.length],distance));
const four=[[160,100],[800,95],[170,540],[810,525]],left=[[40,90],[55,130],[70,180],[85,230],[90,280]],bottom=[[150,440],[220,480],[320,510],[470,555]];
const runs={
 osmanli:[bath(.65),...draw('spray',[[100,100],[400,200],[650,320]],['#123b63','#b7463d']),...draw('drop',[[480,320],[482,321],[478,318]],['#123b63','#b7463d','#123b63']),...draw('needle',[[450,300],[460,280],[510,320],[530,340]],['#123b63'],30)],
 iran:[bath(.70),...draw('drop',four,['#1a9796','#f4e6ca']),...draw('needle',left,['#1a9796'],40)],
 cin:[bath(.28),...draw('drop',bottom,['#20262b','#eee9d9','#20262b','#eee9d9']),...draw('stir',bottom,['#20262b'],35)],
 japon:[bath(.08),stroke('drop',480,320,'#272a2d'),stroke('dispersant',481,321,undefined),stroke('drop',481,319,'#304b69'),stroke('dispersant',480,320),...draw('needle',[[475,310],[489,326],[501,337]],['#272a2d'],15)],
 hint:[bath(.58),...draw('drop',four,['#e4a833','#b33371','#1e827f']),...draw('comb',four,['#123b63'],45),...draw('needle',[[450,300],[475,322],[510,340]],['#123b63'],20)],
 arabic:[bath(.73),...draw('spray',four.slice(0,3),['#e9ac42','#eee1c8']),...draw('swirl',four.slice(0,3)),...draw('comb',four,['#e9ac42'],30)]
};
for(const [theme,events] of Object.entries(runs))test(theme+' challenge requires physical sequence and final print quality',()=>{
 const s=new CultureChallengeSession(theme);
 assert.equal(s.observe({type:'print'}).completed,false);
 s.start();
 s.observe(stroke('drop',100,100));
 assert.equal(s.step,0);
 s.observe(bath(theme==='japon'?1:0));
 assert.equal(s.step,0);
 feed(s,events);
 assert.equal(s.step,s.challenge.steps.length-1,s.message);
 assert.equal(s.observe({type:'print',quality:29}).completed,false);
 assert.equal(s.observe({type:'print',cancelled:true,quality:100}).completed,false);
 assert.equal(s.observe({type:'print',quality:85}).completed,true);
 assert(s.complete);assert.equal(s.observe({type:'print'}).completed,false);
});
test('Japan rejects false light ring, far away dispersan and repeated dispersan',()=>{
 const s=new CultureChallengeSession('japon');s.start();s.observe(bath(.05));
 s.observe(stroke('drop',480,320,'#272a2d'));s.observe(stroke('drop',480,320,'#eee8dc'));s.observe(stroke('dispersant',100,100));assert.equal(s.current.points.length,1);
 s.observe(stroke('dispersant',480,320));s.observe(stroke('dispersant',480,320));assert.equal(s.current.points.length,2);
});
test('all ten challenges have distinct identities; center violation and repeated point rejected; invalidate resets progression',()=>{
 assert.equal(new Set(Object.values(CULTURE_CHALLENGES).map(x=>x.id)).size,10);
 const s=new CultureChallengeSession('iran');s.start();s.observe(bath(.70));s.observe(stroke('drop',480,320,'#123b63'));assert.equal(s.current.points.length,0);s.observe(stroke('drop',25,35));s.observe(stroke('drop',25,35,'#f4e6ca'));assert.equal(s.current.points.length,1);assert(s.invalidate());assert(!s.active);assert.equal(s.step,0);
});
