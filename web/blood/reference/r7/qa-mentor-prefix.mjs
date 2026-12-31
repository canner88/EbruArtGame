import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {openCore} from '../../engine.mjs';
const out=process.argv[2]||'evidence',wasm=process.env.EBRU_WASM||'ebru-core.wasm';
const bytes=readFileSync(wasm),core=await openCore(bytes);
const a=JSON.parse(readFileSync(out+'/mentor-applied-prefix.json','utf8')),
  b=JSON.parse(readFileSync(out+'/mentor-browser-qa.json','utf8')),
  expected=core.planArt(a.settings.style,a.settings.theme,a.settings.seed,a.aspect);
const n=a.actions.length/8,{width,height}=b.progress;
assert(n===b.progress.actions&&n<expected.length/8);
assert.deepEqual(Float32Array.from(a.actions),expected.slice(0,n*8));
const direct=core.render(Float32Array.from(a.actions),width,height,0xeee4cc,true);
const observed=readFileSync(out+'/mentor-preview.rgba');
assert.equal(observed.length,direct.length);assert.deepEqual(observed,Buffer.from(direct));
const result={appliedRecipeExactRealBloodPrefix:true,previewExactRealBloodRGBA:true,n,total:expected.length/8,width,height,sha256:createHash('sha256').update(observed).digest('hex'),wasmSha256:createHash('sha256').update(bytes).digest('hex')};
writeFileSync(out+'/mentor-prefix-qa.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
