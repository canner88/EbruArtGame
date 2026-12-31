import assert from 'node:assert/strict';
import fs from 'node:fs';
import {openCore} from './engine.mjs';
const c=await openCore(fs.readFileSync('ebru-core.wasm'));
const rows=[];
for(const [t,measured,fit] of [[0,10.5,true],[4,26.8,true],[9,35.1,false],[14,40.7,true],[19,45.3,false],[24,48.1,true],[29,50.6,false],[32,51.6,true]]){
 const prediction=c.observedDropRadius(51.6,t/32),legacy=c.dropRadius(51.6,t/32);
 assert.ok(Math.abs(prediction-measured)<.4);
 rows.push({elapsedFromFirstPointSeconds:t,approxRadiusMm:measured,fitKnot:fit,observedModeMm:prediction,legacyStretchedModeMm:legacy})
}
let previous=0;for(let i=0;i<=1000;i++){const r=c.observedDropRadius(1,i/1000);assert.ok(r>=previous&&r<=1.000001);previous=r}
const hold=rows.filter(x=>!x.fitKnot),rmse=key=>Math.sqrt(hold.reduce((s,x)=>s+(x[key]-x.approxRadiusMm)**2,0)/hold.length);
console.log(JSON.stringify({source:'https://sun-yue.com/assets/pdf/thesis/sun_phd_ch4.pdf#page=8',chartReadingApproximate:true,notPhysicalValidation:true,holdoutChartRMSEmm:rmse('observedModeMm'),legacyStretchedRMSEmm:rmse('legacyStretchedModeMm'),rows},null,2))
