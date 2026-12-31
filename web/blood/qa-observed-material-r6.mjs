import assert from 'node:assert/strict';
import fs from 'node:fs';
import {openCore} from './engine.mjs';
const bytes=fs.readFileSync(process.env.EBRU_WASM||'ebru-core.wasm'),{instance}=await WebAssembly.instantiate(bytes,{}),e=instance.exports;e.__wasm_call_ctors?.();
const c=await openCore(bytes),out=[],w=1200,h=800,source=JSON.parse(fs.readFileSync('reference/r6/surfactant-image-qa.json'));
const old=o=>e.ebru_material_radius(.2,.5,o,.5),fresh=o=>e.ebru_observed_material_radius(.2,.5,o,.5);
for(const fn of [old,fresh]){
 let values=[];
 for(const o of [0,.5,1]){
  const radius=fn(o),op=new Float32Array([0,.75,.5,radius,0x16528b,0,0,0]),mask=c.coverageRows(op,w,h,0,h),area=mask.reduce((a,x)=>a+(x===255),0),realRadius=Math.sqrt(area/Math.PI)/h;
  assert.ok(Math.abs(radius-realRadius)<.0002);
  values.push({od:o,modeledRadius:radius,rawArea:area,actualWasmRadius:realRadius});
 }
 out.push({values,radiusRatio:values[2].actualWasmRadius/values[0].actualWasmRadius});
}
assert.equal(fresh(.5),old(.5));
const heldout=source.thresholds.find(x=>x.thresholdBR===35).heldoutBottomRowRatio,fit=source.thresholds.find(x=>x.thresholdBR===35).fitRowsRatio,oldError=Math.abs(out[0].radiusRatio-heldout)/heldout,newError=Math.abs(out[1].radiusRatio-heldout)/heldout;
assert.ok(Math.abs(out[1].radiusRatio-fit)<.002);assert.ok(newError<oldError*.35);
console.log(JSON.stringify({note:'Real WASM render area of isolated droplet compared against approximate image-relative surfactant span; spatial holdout only, not chemistry or physical time',fit,heldout,legacy:out[0],observation:out[1],oldHoldoutRelativeError:oldError,newHoldoutRelativeError:newError},null,2));
