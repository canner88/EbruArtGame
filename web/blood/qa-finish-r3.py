from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image,ImageChops
import json,os
Path('r4evidence').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':1050});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(Path(os.getenv('EBRU_HTML','Ebru-Blood-R4.html')).resolve().as_uri())
 page.wait_for_function("document.querySelector('#status').textContent.startsWith('0 hareket · Blood')")
 page.locator('#style').select_option('2');page.locator('#auto').click()
 page.wait_for_function("document.querySelector('#status').textContent.startsWith('280 hareket · Blood')",timeout=180000)
 before=page.locator('#paint').evaluate("(c)=>c.toDataURL()")
 page.locator('#atelierOpen').click()
 page.wait_for_function("document.querySelector('#atelierStatus').textContent.includes('3B etkileşim')",timeout=120000)
 page.screenshot(path='r4evidence/atelier-final-perspective.png')
 page.locator('#filmFinish').evaluate("(e)=>{e.value=0;e.dispatchEvent(new Event('input'))}")
 page.locator('#atelierStage canvas').screenshot(path='r4evidence/finish-0.png')
 page.locator('#filmFinish').evaluate("(e)=>{e.value=100;e.dispatchEvent(new Event('input'))}")
 page.locator('#atelierStage canvas').screenshot(path='r4evidence/finish-100.png')
 page.locator('#filmFinish').evaluate("(e)=>{e.value=35;e.dispatchEvent(new Event('input'))}")
 page.locator('#atelierTop').click();page.screenshot(path='r4evidence/atelier-final-top.png')
 page.locator('#atelierClose').click()
 assert before==page.locator('#paint').evaluate("(c)=>c.toDataURL()")
 a,bim=[Image.open('r4evidence/finish-'+n+'.png').convert('RGB') for n in ['0','100']]
 diff=ImageChops.difference(a,bim);changed=sum(1 for q in diff.getdata() if max(q)>0);assert changed>1000,changed
 max_delta=max(max(q) for q in diff.getdata());assert max_delta<=60,max_delta
 assert not errs,errs
 Path('r4evidence/finish-qa.json').write_text(json.dumps({'actual_webgl':True,'changed_pixels':changed,'max_channel_delta':max_delta,'raw_unchanged':True,'errors':errs},indent=2));b.close()
