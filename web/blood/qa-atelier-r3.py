from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
Path('r4evidence').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':1050});errs=[];page.on('pageerror',lambda err:errs.append(str(err)))
 page.goto(Path(os.getenv('EBRU_HTML','Ebru-Blood-R4.html')).resolve().as_uri())
 def wait(n):page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')",arg=str(n),timeout=120000)
 wait(0)
 page.locator('#atelierOpen').click()
 page.wait_for_function("document.querySelector('#atelierStatus').textContent.includes('3B etkileşim')",timeout=120000)
 assert page.locator('#atelierStage canvas').count()==1
 page.locator('#atelierTop').click()
 x,y=page.locator('#atelierStage').evaluate("(e)=>[+e.dataset.waterX,+e.dataset.waterY]")
 assert x>0 and y>0
 # click real projected tray, not synthetic state update
 page.locator('[data-atelier-tool=drop]').click()
 page.mouse.click(x,y);wait(1)
 page.locator('#atelierPerspective').click()
 page.screenshot(path='r4evidence/atelier-live-drop.png')
 # Escape mid captured stroke must roll back partial operations and restore 2D.
 page.locator('#atelierTop').click()
 x,y=page.locator('#atelierStage').evaluate("(e)=>[+e.dataset.waterX,+e.dataset.waterY]")
 page.locator('[data-atelier-tool=swirl]').click();page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+100,y+30,steps=4)
 page.keyboard.press('Escape');page.mouse.up();wait(1)
 assert not page.locator('#atelierDialog').is_visible() and page.locator('#atelierStage canvas').count()==0
 assert page.locator('#save').is_enabled()
 page.locator('[data-tool=drop]').click();page.locator('#paint').click(position={'x':380,'y':250});wait(2)
 page.locator('#undo').click();wait(1)
 page.locator('#style').select_option('2');page.locator('#auto').click()
 page.wait_for_function("document.querySelector('#status').textContent.includes(' · Blood ile hesaplandı') && !document.querySelector('#save').disabled",timeout=180000)
 n=int(page.locator('#status').inner_text().split()[0]);assert n>=200
 before=page.locator('#paint').evaluate("(c)=>c.toDataURL()")
 page.locator('#atelierOpen').click();page.wait_for_function("document.querySelector('#atelierStatus').textContent.includes('3B etkileşim')",timeout=120000)
 page.screenshot(path='r4evidence/atelier-full-perspective.png')
 page.locator('#atelierTop').click();page.screenshot(path='r4evidence/atelier-full-top.png')
 page.locator('#clarity').evaluate("(e)=>{e.value=20;e.dispatchEvent(new Event('input'))}");page.locator('#filmFinish').evaluate("(e)=>{e.value=80;e.dispatchEvent(new Event('input'))}");page.locator('#atelierClose').click()
 assert page.locator('#paint').evaluate("(c)=>c.toDataURL()")==before
 assert not errs,errs
 Path('r4evidence/atelier-qa.json').write_text(json.dumps({'actual_webgl':True,'projected_surface_click':True,'manual_action_created':1,'full_pattern':n,'top_perspective':True,'raw_unchanged_after_preview_clarity_finish':True,'renderer_disposed':True,'escape_cancels_drag_and_resumes_2d':True,'errors':errs},indent=2))
 b.close()
