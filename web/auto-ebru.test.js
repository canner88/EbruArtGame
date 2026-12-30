import test from 'node:test';import assert from 'node:assert/strict';import {AUTO_STYLES,makeAutoPlan} from './auto-ebru.js';
const palette=['#173b63','#b7463d','#119988','#ddaa55','#435730'];
test('seeded recipes deterministic, different seeds/techniques produce distinct plans',()=>{const a=makeAutoPlan('tarakli',42,palette,1.5);assert.deepEqual(a,makeAutoPlan('tarakli',42,palette,1.5));assert.notDeepEqual(a,makeAutoPlan('tarakli',43,palette,1.5));assert(a.steps.some(s=>s.tool==='needle')&&a.steps.some(s=>s.tool==='comb'));assert.notDeepEqual(a,makeAutoPlan('gelgit',42,palette,1.5));});
test('plans bounded at all supported aspect ratios, use valid pigment coordinates',()=>{for(const aspect of [.707,1,4/3,1.414,1.5,16/9])for(const style of ['battal','gelgit','tarakli','hatip','cicek','rastgele']){const p=makeAutoPlan(style,11,palette,aspect);assert(p.actionCount>10&&p.actionCount<200);for(const s of p.steps){assert(s.radius>=.03&&s.radius<=.25);for(const v of s.points??[s])assert(v.x>=.04&&v.x<=.96&&v.y>=.04&&v.y<=.96);if(['drop','spray'].includes(s.tool))assert(palette.includes(s.color));}}});

test('Hatip plan uses actual sprayed background, concentric different colors and stylus paths',()=>{const p=makeAutoPlan('hatip',12,palette,1.5);assert(p.steps.some(s=>s.tool==='spray'));assert(p.steps.some(s=>s.tool==='comb'));const ring=p.steps.filter(s=>s.tool==='drop');assert.equal(ring.length,12);for(let i=0;i<ring.length;i+=4){const group=ring.slice(i,i+4);assert(group.every(s=>s.x===group[0].x&&s.y===group[0].y));assert(group[0].radius>group[3].radius);assert.equal(new Set(group.map(s=>s.color)).size,4);}});

test('Tiger eye is a manual drop only, old recipe requests safely revert to ordinary Battal',()=>{assert(!Object.hasOwn(AUTO_STYLES,'kaplan'));const p=makeAutoPlan('kaplan',12,palette,1.5);assert.equal(p.style,'battal');assert(p.steps.every(x=>x.effect!=='tiger'));for(let i=1;i<30;i++)assert(makeAutoPlan('rastgele',i,palette).steps.every(x=>x.effect!=='tiger'));});

test('R3 fine comb recipe covers three adjacent lanes with consistent teeth and direction',()=>{
 for(const aspect of [.707,1,1.414,16/9]){
  const plan=makeAutoPlan('tarakli',1234,palette,aspect),lanes=plan.steps.filter(s=>s.tool==='comb');
  assert.equal(lanes.length,3);assert(lanes.every(s=>s.variant==='comb-fine'));
  assert(lanes.every(s=>s.points[0].y<s.points.at(-1).y));
  assert(lanes.every(s=>s.radius*18*.18/aspect>=.31));
  assert(plan.steps.filter(s=>s.tool==='drop').some(s=>s.radius>=.19));
 }
});
test('R4 layered field reaches margins with smaller contrasting upper drops before combing',()=>{
 for(const aspect of [.707,1,1.414,16/9]){
  const plan=makeAutoPlan('tarakli',1234,palette,aspect),drops=plan.steps.filter(s=>s.tool==='drop');
  assert(drops.length>=45);assert(drops.some(s=>s.x===.04)&&drops.some(s=>s.x===.96));
  assert(drops.some(s=>s.y===.04)&&drops.some(s=>s.y===.96));
  assert(drops.some(s=>s.radius>=.205)&&drops.some(s=>s.radius<.13));
  assert(plan.steps.lastIndexOf(drops.at(-1))<plan.steps.findIndex(s=>s.tool==='needle'));
 }
});
