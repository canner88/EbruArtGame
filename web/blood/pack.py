from pathlib import Path
import base64
src=Path('studio.html').read_text()
engine=Path('engine.mjs').read_text().replace('export const','const').replace('export async function','async function')
src=src.replace('// ENGINE_INLINE',engine).replace('// WASM_INLINE','const wasmBase64="'+base64.b64encode(Path('ebru-core.wasm').read_bytes()).decode()+'";')
src=src.replace('<!doctype html>','<!doctype html>\n<!-- Blood runtime license:\n'+Path('LICENSE-BLOOD.txt').read_text()+'\n-->')
Path('Ebru-Blood-R1.html').write_text(src)
