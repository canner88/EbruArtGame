"""Real Chromium R5/R6 reference comparison at identical recipe and set of camera views."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import hashlib,json,os,time
out=Path('r6evidence/optics');out.mkdir(parents=True,exist_ok=True)
baseline=Path(os.getenv('EBRU_R5_HTML','baseline.html')).resolve()
candidate=Path(os.getenv('EBRU_R6_HTML','Ebru-Blood-R6-optics.html')).resolve()
def stage_shot(page,path):
 box=page.locator('#atelierStage canvas').bounding_box(timeout=120000);assert box
 page.screenshot(path=path,clip=box,timeout=120000,animations='disabled')
records=[]
if os.getenv('EBRU_REUSE_R5')=='1':
 records.append(json.loads((out/'baseline-record.json').read_text())['records'][0])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for name,src in [('r6',candidate)] if records else [('r5',baseline),('r6',candidate)]:
  page=b.new_page(viewport={'width':1440,'height':1050});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.goto(src.as_uri());page.wait_for_function("document.querySelector('#status').textContent.startsWith('0 hareket · Blood')",timeout=120000)
  t=time.monotonic();page.locator('#atelierOpen').click();page.wait_for_function("document.querySelector('#atelierStatus').textContent.includes('3B etkileşim')||document.querySelector('#atelierStatus').textContent.includes('açılamadı')",timeout=120000)
  status=page.locator('#atelierStatus').inner_text();assert '3B etkileşim' in status,status
  load=time.monotonic()-t;stage_shot(page,out/(name+'-blank.png'));print(name,'blank',round(load,2),flush=True)
  page.locator('#atelierTop').click();stage_shot(page,out/(name+'-blank-top.png'));page.locator('#atelierClose').click()
  # Deliberately use identical old style/seed, not newer composition; compare optics only.
  for sel in ['#smartPlan','#breeze','#nonlinearAir']:
   if page.locator(sel).count():page.locator(sel).evaluate("(e)=>{e.checked=false;e.dispatchEvent(new Event('change'))}")
  page.locator('#style').select_option('2');page.locator('#auto').click()
  page.wait_for_function("document.querySelector('#status').textContent.startsWith('280 hareket · Blood')&&!document.querySelector('#save').disabled",timeout=240000)
  before=page.locator('#paint').evaluate("(c)=>c.toDataURL()")
  t=time.monotonic();page.locator('#atelierOpen').click();page.wait_for_function("document.querySelector('#atelierStatus').textContent.includes('3B etkileşim')||document.querySelector('#atelierStatus').textContent.includes('açılamadı')",timeout=120000)
  status=page.locator('#atelierStatus').inner_text();assert '3B etkileşim' in status,status
  load_painted=time.monotonic()-t;stage_shot(page,out/(name+'-paint.png'))
  page.locator('#atelierTop').click();stage_shot(page,out/(name+'-paint-top.png'));page.locator('#atelierClose').click()
  assert before==page.locator('#paint').evaluate("(c)=>c.toDataURL()") and not errors,errors
  records.append({'name':name,'raw_hash':hashlib.sha256(before.encode()).hexdigest(),'blank_open_secs':round(load,2),'painted_open_secs':round(load_painted,2),'errors':errors});print(name,'paint',round(load_painted,2),flush=True);page.close()
 b.close()
assert records[0]['raw_hash']==records[1]['raw_hash'],records
for scene in ['blank','paint','paint-top']:
 images=[Image.open(out/(name+'-'+scene+'.png')).convert('RGB') for name in ['r5','r6']]
 for i in images:i.thumbnail((900,650))
 result=Image.new('RGB',(sum(i.width for i in images),max(i.height for i in images)),(34,34,31));x=0
 for i in images:result.paste(i,(x,0));x+=i.width
 result.save(out/(scene+'-comparison.jpg'),quality=92)
(out/'comparison.json').write_text(json.dumps({'actual_chromium_webgl':True,'same_280_op_recipe':True,'raw_unchanged':True,'records':records},indent=2))
