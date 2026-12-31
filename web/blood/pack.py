from pathlib import Path
import base64, json
src=Path('studio.html').read_text()
engine=Path('engine.mjs').read_text().replace('export const','const').replace('export async function','async function')
src=src.replace('// ENGINE_INLINE',engine).replace('// WASM_INLINE','const wasmBase64="'+base64.b64encode(Path('ebru-core.wasm').read_bytes()).decode()+'";')
worker=engine+'''
let ready;
self.onmessage=async({data})=>{if(data.type==='init'){ready=openCore(data.bytes);return}try{const core=await ready;const pixels=core.render(data.actions,data.width,data.height,0xeee4cc,data.antialias);self.postMessage({id:data.id,pixels},[pixels.buffer])}catch(e){self.postMessage({id:data.id,error:e.message})}};
'''
src=src.replace('// WORKER_INLINE','const workerSource='+json.dumps(worker)+';')
src=src.replace('<!doctype html>','<!doctype html>\n<!-- Blood runtime license:\n'+Path('LICENSE-BLOOD.txt').read_text()+'\n-->')
Path('Ebru-Blood-R2.html').write_text(src)
