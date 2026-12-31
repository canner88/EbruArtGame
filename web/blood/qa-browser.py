from playwright.sync_api import sync_playwright
from pathlib import Path
import json, time, os
from PIL import Image
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':1050},accept_downloads=True);errs=[];page.on('pageerror',lambda err:errs.append(str(err)))
 page.goto(Path('Ebru-Blood-R2.html').resolve().as_uri())
 def wait(n): page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')",arg=str(n),timeout=120000)
 wait(0)
 page.locator('#style').select_option('2')
 page.locator('#auto').click()
 assert page.locator('#save').is_disabled()
 wait(187)
 assert page.locator('#save').is_enabled()
 page.screenshot(path='evidence/studio-r2-tarakli.png')
 # Worker should not block the UI: animation may be cancelled, then cleared
 page.locator('#style').select_option('4');page.locator('#auto').click()
 page.locator('#clear').click();wait(0)
 time.sleep(.3);assert page.locator('#status').inner_text().startswith('0 hareket')
 # Primary button and actual timed material drop
 page.locator('#paint').click(position={'x':450,'y':300},button='right');wait(0)
 page.locator('#paint').click(position={'x':450,'y':300})
 assert page.locator('#save').is_disabled()
 wait(1)
 # Multiple manual directional samples, no click-only global operation
 before=page.locator('#paint').evaluate("(c)=>c.toDataURL()")
 page.locator('[data-tool=swirl]').click()
 box=page.locator('#paint').bounding_box()
 page.mouse.move(box['x']+350,box['y']+300);page.mouse.down()
 page.mouse.move(box['x']+520,box['y']+330,steps=15);page.mouse.up()
 page.wait_for_function("document.querySelector('#status').textContent.includes(' · Blood ile hesaplandı') && !document.querySelector('#save').disabled",timeout=120000)
 text=page.locator('#status').inner_text();n=int(text.split()[0]);assert n>1,n
 after=page.locator('#paint').evaluate("(c)=>c.toDataURL()")
 assert before!=after,'needle drag did not change artwork'
 page.locator('#undo').click();wait(1)
 assert page.locator('#paint').evaluate("(c)=>c.toDataURL()")==before,'whole stroke undo differs'
 # Rapid single-event jump must be sampled, not stretched into twelve.
 page.locator('#radius').evaluate("(e)=>{e.value=2;e.dispatchEvent(new Event('input'))}")
 page.mouse.move(box['x']+120,box['y']+200);page.mouse.down()
 page.mouse.move(box['x']+760,box['y']+320,steps=1);page.mouse.up()
 page.wait_for_function("document.querySelector('#status').textContent.includes(' · Blood ile hesaplandı') && !document.querySelector('#save').disabled",timeout=120000)
 rapid=int(page.locator('#status').inner_text().split()[0])-1
 assert rapid>12,rapid
 page.locator('#undo').click();wait(1)
 page.locator('#radius').evaluate("(e)=>{e.value=8;e.dispatchEvent(new Event('input'))}")
 page.locator('[data-tool=comb]').click();page.mouse.move(box['x']+420,box['y']+240);page.mouse.down()
 page.mouse.move(box['x']+420,box['y']+400,steps=10);page.mouse.up()
 page.wait_for_function("document.querySelector('#status').textContent.includes(' · Blood ile hesaplandı') && !document.querySelector('#save').disabled",timeout=120000)
 ncomb=int(page.locator('#status').inner_text().split()[0]);assert ncomb>1
 assert page.locator('#paint').evaluate("(c)=>c.toDataURL()")!=before,'comb drag did not change artwork'
 page.locator('[data-tool=spray]').click();page.locator('#paint').click(position={'x':450,'y':300})
 wait(ncomb+10)
 with page.expect_download(timeout=30000) as dl: page.locator('#save').click()
 dl.value.save_as('evidence/export-r2.png');assert Image.open('evidence/export-r2.png').size==(1500,1000)
 page.set_viewport_size({'width':390,'height':844});page.reload();wait(0)
 assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
 page.screenshot(path='evidence/studio-r2-mobile.png')
 assert not errs,errs
 Path('evidence/browser-qa-r2.json').write_text(json.dumps({'file_url':True,'worker':True,'auto_complete':187,'cancel_clear':True,'manual_drop':True,'needle_stroke_operations':n-1,'rapid_stroke_operations':rapid,'comb_stroke_operations':ncomb-1,'spray_operations':10,'whole_stroke_undo':True,'png_1500x1000':True,'export_blocked_during_motion':True,'right_click_ignored':True,'mobile_no_overflow':True,'errors':errs},indent=2))
 b.close()
