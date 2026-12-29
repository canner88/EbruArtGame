import test from 'node:test';
import assert from 'node:assert/strict';
import {LAB_SCENARIOS,LAB_CONTROLS,LAB_SOURCE_LABELS,LAB_SOURCE_URLS,buildLabRequest,normalizeLabReport,compareLabReports,labVideoLink,safeLabPreview} from './physics-lab.js';
test('five reproducible isolated lab presets and source time anchors',()=>{
 assert.equal(LAB_SCENARIOS.length,5);assert.equal(new Set(LAB_SCENARIOS.map(s=>s.id)).size,5);
 for(const s of LAB_SCENARIOS){assert(s.procedure&&s.watch);assert(Object.keys(LAB_CONTROLS).every(k=>Object.hasOwn(s.params,k)));assert(s.refs.every(k=>LAB_SOURCE_LABELS[k]));}
 assert.deepEqual(LAB_SOURCE_LABELS.mayu.anchors.map(a=>a.seconds),[298,313,328]);assert(LAB_SOURCE_LABELS.garip.anchors.some(a=>a.sourceKey==='garipTechnique'));assert.equal(LAB_SOURCE_LABELS.tigerEye.anchors[0].seconds,159);
 const mayu=labVideoLink(LAB_SOURCE_URLS.mayu,298);assert.equal(new URL(mayu).searchParams.get('v'),'VfamHhme-Sc');assert.equal(new URL(mayu).searchParams.get('t'),'298s');assert.equal(labVideoLink('javascript:alert(1)',0),null);
});
test('seed and manual controls bounded; presets do not accept stray manual overrides',()=>{
 const preset=buildLabRequest({scenarioId:'soap-dispersion',seed:42,params:{kitre:1,steps:999},manual:false});assert.equal(preset.params.kitre,.06);assert.equal(preset.params.steps,100);assert.equal(preset.seed,42);
 const m=buildLabRequest({scenarioId:'pressure-flow',seed:-12,resolution:'bad',manual:true,params:{kitre:2,steps:999,force:-1,sectors:5,dropRadius:0,mix:NaN}});assert.equal(m.seed,0);assert.equal(m.resolution,'hd');assert.equal(m.params.kitre,1);assert.equal(m.params.steps,300);assert.equal(m.params.force,0);assert.equal(m.params.sectors,6);assert.equal(m.params.dropRadius,5);assert.equal(m.params.mix,.38);
 assert.equal(buildLabRequest({scenarioId:'unknown'}).scenarioId,'soap-dispersion');
});
test('report uses only finite callback metrics; derived ratios and raw inputs preserved',()=>{
 const q=buildLabRequest({scenarioId:'soap-dispersion'}),raw={source:'isolated GPU',resolution:[960,640],metrics:{pressure:{before:0.025,after:0.005},soapMassBefore:0.04,soapMassAfter:0.038,film:{massBefore:.30,massAfter:.33},changedPixels:300,totalPixels:1000,invalid:NaN,unavailable:Infinity,comment:'n/a'},notes:['proxy only']};
 const r=normalizeLabReport(raw,q);assert.equal(r.kind,'measured');assert.equal(r.resolution,'960 × 640');assert.equal(r.resolutionSource,'reported');assert.equal(r.metrics['pressure.before'],.025);assert(Math.abs(r.metrics.pressureReductionPct-80)<1e-8);assert(Math.abs(r.metrics.soapMassChangePct+5)<1e-8);assert(Math.abs(r.metrics.filmMassChangePct-10)<1e-8);assert.equal(r.metrics.changedAreaPct,30);assert(!Object.hasOwn(r.metrics,'invalid'));assert(!Object.hasOwn(r.metrics,'unavailable'));assert.strictEqual(r.request,q);assert.throws(()=>normalizeLabReport({label:'not measured',resolution:[960,640],seed:42,timestamp:9},q),/sonlu/);
 const saved=normalizeLabReport({source:'raw saved',metrics:{dropRadiusPx:32}},null,{kind:'saved'});assert.equal(saved.kind,'saved');assert.equal(saved.request,null);
});
test('A/B rows include only real reported metrics; mismatched seed/mode/resolution disclosed',()=>{
 const q=buildLabRequest({scenarioId:'radial-growth',seed:1}),bq=buildLabRequest({scenarioId:'radial-growth',seed:1,manual:true,params:{dropRadius:90}});
 const a=normalizeLabReport({source:'GPU A',resolution:[960,640],metrics:{dropAreaPx:100,flowRms:0,onlyA:8}},q),b=normalizeLabReport({source:'GPU B',resolution:[960,640],metrics:{dropAreaPx:125,flowRms:2,onlyB:4}},bq),cmp=compareLabReports(a,b);
 assert(cmp.comparable);const area=cmp.rows.find(x=>x.key==='dropAreaPx');assert.equal(area.delta,25);assert.equal(area.percent,25);assert.equal(cmp.rows.find(x=>x.key==='flowRms').percent,null);assert.equal(cmp.rows.find(x=>x.key==='onlyA').b,null);assert.equal(cmp.rows.find(x=>x.key==='onlyB').delta,null);
 const c=normalizeLabReport({source:'saved',resolution:[1920,1280],metrics:{dropAreaPx:125}},buildLabRequest({scenarioId:'pressure-flow',seed:2}),{kind:'saved'}),m=compareLabReports(a,c);assert(!m.comparable);assert(m.notes.length>=4);
});
test('only bounded inline PNG preview accepted; no external URLs',()=>{
 const png='data:image/png;base64,iVBORw0KGgoAAAA=';assert.equal(safeLabPreview(png),png);assert.equal(safeLabPreview('https://example.com/preview.png'),null);assert.equal(safeLabPreview('data:image/jpeg;base64,iVBORw0KGgoAAAA='),null);assert.equal(safeLabPreview('data:image/png;base64,abcd'),null);assert.equal(safeLabPreview('data:image/png;base64,iVBORw0KGgo<svg>'),null);
 assert.equal(normalizeLabReport({metrics:{flowRms:3},previewUrl:png}).previewUrl,png);
});