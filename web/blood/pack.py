from pathlib import Path
import base64, json, re
src=Path('studio.html').read_text()
engine=Path('engine.mjs').read_text().replace('export const','const').replace('export async function','async function')
paper=Path('paper.mjs').read_text().replace('export const','const').replace('export function','function')
modules=[Path(f'{name}-r7.mjs').read_text() for name in ('mentor','timeline','prep','career','collection')]
modules=[re.sub(r'^export\s+(?=(async\s+)?function\s|const\s|class\s)', '', m,flags=re.M) for m in modules]
src=src.replace('// R7_MODULES_INLINE','\n'.join(modules)).replace('// PAPER_INLINE',paper).replace('// ENGINE_INLINE',engine).replace('// WASM_INLINE','const wasmBase64="'+base64.b64encode(Path('ebru-core.wasm').read_bytes()).decode()+'";')
worker=engine+'''
let ready;
self.onmessage=async({data})=>{if(data.type==='init'){ready=openCore(data.bytes);return}try{const core=await ready;const pixels=data.print?core.printRows(data.actions,data.width,data.height,data.start,data.rows):data.coverage?core.coverageRows(data.actions,data.width,data.height,data.start,data.rows):core.renderRows(data.actions,data.width,data.height,data.start,data.rows,0xeee4cc,data.antialias);self.postMessage({id:data.id,pixels},[pixels.buffer])}catch(e){self.postMessage({id:data.id,error:e.message})}};
'''
src=src.replace('// WORKER_INLINE','const workerSource='+json.dumps(worker)+';')
bundle=Path('visual/dist/atelier.iife.js')
if bundle.exists():
    js=bundle.read_text().replace('</script','<\\/script')
    src=src.replace('<!-- ATELIER_INLINE -->','<script>\n'+js+'\n;globalThis.EbruAtelier=EbruAtelier;\n</script>')
else:
    src=src.replace('<!-- ATELIER_INLINE -->','<!-- 3B visual build missing, 2B continues -->')
if Path('visual/LICENSE-THREE.txt').exists():
    src=src.replace('<!doctype html>','<!doctype html>\n<!-- three.js license:\n'+Path('visual/LICENSE-THREE.txt').read_text()+'\n-->')
src=src.replace('<!doctype html>','<!doctype html>\n<!-- Blood runtime license:\n'+Path('LICENSE-BLOOD.txt').read_text()+'\n-->')
Path('Ebru-Blood-R8.html').write_text(src)
