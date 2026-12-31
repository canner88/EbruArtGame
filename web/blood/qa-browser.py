from playwright.sync_api import sync_playwright
from pathlib import Path
import json, time, os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH', '/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
 errs=[];page.on('pageerror',lambda err:errs.append(str(err)))
 page.goto(Path('Ebru-Blood-R1.html').resolve().as_uri())
 page.wait_for_function("document.querySelector('#engine').textContent.includes('hazır')")
 page.locator('#style').select_option('2')
 page.locator('#auto').click()
 assert page.locator('#save').is_disabled()
 page.wait_for_function("document.querySelector('#status').textContent.startsWith('123 hareket · Blood')",timeout=60000)
 assert page.locator('#save').is_enabled()
 page.screenshot(path='evidence/studio-tarakli.png')
 assert not errs,errs
 page.locator('#clear').click()
 assert '0 hareket' in page.locator('#status').inner_text()
 page.locator('#paint').click(position={'x':450,'y':300},button='right')
 assert '0 hareket' in page.locator('#status').inner_text()
 page.locator('#paint').click(position={'x':450,'y':300})
 assert page.locator('#save').is_disabled()
 page.wait_for_function("document.querySelector('#status').textContent.startsWith('1 hareket · Blood')")
 page.locator('[data-tool=comb]').click()
 page.locator('#paint').click(position={'x':450,'y':300})
 assert '2 hareket' in page.locator('#status').inner_text()
 page.locator('#undo').click();assert '1 hareket' in page.locator('#status').inner_text()
 with page.expect_download(timeout=30000) as dl: page.locator('#save').click()
 dl.value.save_as('evidence/export-test.png')
 from PIL import Image
 assert Image.open('evidence/export-test.png').size==(1500,1000)
 page.set_viewport_size({'width':390,'height':844});page.reload()
 page.wait_for_function("document.querySelector('#engine').textContent.includes('hazır')")
 assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
 page.screenshot(path='evidence/studio-mobile.png')
 assert not errs,errs
 Path('evidence/browser-qa.json').write_text(json.dumps({'file_url':True,'wasm_ready':True,'auto_tarakli_123':True,'manual_drop':True,'comb':True,'undo':True,'clear':True,'png_1500x1000':True,'export_blocked_during_animation':True,'right_click_ignored':True,'mobile_no_overflow':True,'errors':errs},indent=2))
 b.close()
