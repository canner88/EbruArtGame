from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,sys
tag=sys.argv[1]
uri=Path(sys.argv[2] if len(sys.argv)>2 else ('../Ebru-Blood-R3/Ebru-Blood-R3.html' if tag=='R3' else 'Ebru-Blood-R4.html')).resolve().as_uri()
Path('r4evidence').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':1050});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(uri)
 def wait(n):page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')",arg=str(n),timeout=180000)
 def open3d():page.locator('#atelierOpen').click();page.wait_for_function("document.querySelector('#atelierStatus').textContent.includes('3B etkileşim')",timeout=120000)
 def capture(name):page.screenshot(path=f'r4evidence/{tag}-{name}.png')
 wait(0)
 open3d()
 page.locator('#clarity').evaluate("(e)=>{e.value=100;e.dispatchEvent(new Event('input'))}")
 capture('clear-perspective')
 page.locator('#atelierTop').click();capture('clear-top')
 page.locator('#atelierClose').click()
 page.locator('#style').select_option('2');page.locator('#auto').click();wait(280)
 before=page.locator('#paint').evaluate("(c)=>c.toDataURL()")
 open3d()
 page.locator('#atelierPerspective').click()
 page.locator('#filmFinish').evaluate("(e)=>{e.value=0;e.dispatchEvent(new Event('input'))}")
 capture('paint-perspective-off')
 page.locator('#filmFinish').evaluate("(e)=>{e.value=100;e.dispatchEvent(new Event('input'))}")
 capture('paint-perspective')
 page.locator('#atelierTop').click();capture('paint-top')
 page.locator('#atelierClose').click()
 assert page.locator('#paint').evaluate("(c)=>c.toDataURL()")==before
 assert not errs,errs
 import hashlib
 Path(f'r4evidence/{tag}-capture.json').write_text(json.dumps({'actualWebGL':True,'paintCanvasSHA256':hashlib.sha256(before.encode()).hexdigest(),'rawUnchanged':True,'errors':errs},indent=2))
 b.close()
