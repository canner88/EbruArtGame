"""R8 visual regression on the actual sealed R7 and new visual bundle.

Produces an isolated comparison copy that swaps only the Three.js bundle;
Blood source/WASM and the original sealed HTML remain unchanged. Use this
to separate visual changes from simultaneous R8 gameplay/UX changes.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageStat
import hashlib,json,os,time,sys
root=Path(__file__).resolve().parent
base=Path(os.environ['EBRU_R7_HTML']).resolve()
out=Path(os.environ.get('EBRU_VISUAL_R8_OUT','r8evidence/visual')).resolve();out.mkdir(parents=True,exist_ok=True)
source=base.read_text()
needle=';globalThis.EbruAtelier=EbruAtelier;'
pos=source.index(needle);start=source.rfind('<script>',0,pos)+len('<script>');end=source.index('</script>',pos)
newbundle=(root/'visual/dist/atelier.iife.js').read_text().replace('</script','<\\/script')
candidate=out/'R7-with-R8-visual.html'
candidate.write_text(source[:start]+'\n'+newbundle+'\n'+needle+'\n'+source[end:])
records=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for version,html in [('r7',base),('r8',candidate)]:
  page=b.new_page(viewport={'width':1440,'height':1050});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.goto(html.as_uri());page.wait_for_function("document.querySelector('#status').textContent.startsWith('0 hareket · Blood')",timeout=120000)
  def open_atelier():
   t=time.monotonic();page.locator('#atelierOpen').click();page.wait_for_function("document.querySelector('#atelierStatus').textContent.includes('3B etkileşim')||document.querySelector('#atelierStatus').textContent.includes('açılamadı')",timeout=120000)
   assert '3B etkileşim' in page.locator('#atelierStatus').inner_text()
   return round(time.monotonic()-t,2)
  def shot(suffix):
   path=out/f'{version}-{suffix}.png'; page.screenshot(path=path,clip=page.locator('#atelierStage').bounding_box(timeout=120000),timeout=120000,animations='disabled');return path
  blank_time=open_atelier();shot('blank');page.locator('#atelierTop').click();shot('blank-top');page.locator('#atelierClose').click()
  # Same actual native lale recipe, the standard R6 Sanatkâr.
  page.locator('#style').select_option('8');page.locator('#seed').fill('1428');page.locator('#auto').click()
  page.wait_for_function("!document.querySelector('#save').disabled&&/^[1-9][0-9]* hareket · Blood/.test(document.querySelector('#status').textContent)",timeout=240000)
  raw=page.locator('#paint').evaluate('(c)=>c.toDataURL()')
  n=int(page.locator('#status').inner_text().split()[0])
  painted_time=open_atelier();shot('paint');page.locator('#atelierTop').click();shot('paint-top')
  # Slider maximum vs exact raw mode, same native image and all physics preserved.
  page.locator('#filmFinish').evaluate("(e)=>{e.value=0;e.dispatchEvent(new Event('input'))}");zero=shot('finish-zero')
  page.locator('#filmFinish').evaluate("(e)=>{e.value=100;e.dispatchEvent(new Event('input'))}");full=shot('finish-full')
  page.locator('#atelierClose').click();after=page.locator('#paint').evaluate('(c)=>c.toDataURL()')
  assert raw==after and not errors,errors
  rec={'version':version,'operations':n,'raw_sha256':hashlib.sha256(raw.encode()).hexdigest(),'blank_open_seconds':blank_time,'paint_open_seconds':painted_time,'errors':errors}
  print(rec,flush=True);records.append(rec);page.close()
 b.close()
assert records[0]['raw_sha256']==records[1]['raw_sha256']
for suffix in ['blank','blank-top','paint','paint-top','finish-zero','finish-full']:
 ims=[Image.open(out/f'{ver}-{suffix}.png').convert('RGB') for ver in ['r7','r8']]
 for im in ims:im.thumbnail((850,650))
 combined=Image.new('RGB',(sum(im.width for im in ims),max(im.height for im in ims)),(32,36,32));x=0
 for im in ims:combined.paste(im,(x,0));x+=im.width
 combined.save(out/f'{suffix}-comparison.jpg',quality=94)
(out/'comparison.json').write_text(json.dumps({'actual_browser':True,'exact_same_native_recipe':True,'raw_unchanged':True,'records':records},indent=2))
