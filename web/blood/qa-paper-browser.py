from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import json,os
Path('r4evidence').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':1050},accept_downloads=True);errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(Path(os.getenv('EBRU_HTML','Ebru-Blood-R4.html')).resolve().as_uri())
 def wait(n):page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood') && !document.querySelector('#save').disabled",arg=str(n),timeout=180000)
 def raw():return page.locator('#paint').evaluate("(c)=>c.toDataURL()")
 def paper():return page.locator('#paperCanvas').evaluate("(c)=>c.toDataURL()")
 wait(0)
 page.locator('#paint').click(position={'x':310,'y':220});wait(1)
 before=raw()
 page.locator('#paperOpen').click();page.wait_for_function("!document.querySelector('#paperSave').disabled",timeout=120000)
 variants=[]
 for i in range(5):
  page.locator('#paperType').select_option(str(i));variants.append(paper())
 assert len(set(variants))==5
 page.locator('#paperMirror').check();assert paper()!=variants[-1];page.locator('#paperMirror').uncheck();assert paper()==variants[-1]
 with page.expect_download(timeout=150000) as dl:page.locator('#paperSave').click()
 dl.value.save_as('r4evidence/paper-export.png');assert Image.open('r4evidence/paper-export.png').size==(1500,1000)
 page.keyboard.press('Escape');assert not page.locator('#paperDialog').is_visible();assert raw()==before
 page.locator('#undo').click();wait(0);page.locator('#redo').click();wait(1);assert raw()==before
 # Close during a dense recipe render, then immediately use another tool.
 page.locator('#style').select_option('2');page.locator('#auto').click();page.wait_for_function("!document.querySelector('#paperOpen').disabled && document.querySelector('#status').textContent.includes('hareket · Blood')",timeout=180000)
 before=raw();page.locator('#paperOpen').click();page.keyboard.press('Escape');assert not page.locator('#paperDialog').is_visible();assert raw()==before
 page.locator('#paperOpen').click();page.wait_for_function("!document.querySelector('#paperSave').disabled",timeout=120000)
 page.locator('#paperType').select_option('2');page.screenshot(path='r4evidence/paper-preview.png')
 page.locator('#paperSave').click();page.keyboard.press('Escape');assert not page.locator('#paperDialog').is_visible();assert raw()==before
 page.locator('#clear').click();wait(0)
 page.set_viewport_size({'width':390,'height':844});page.locator('#paperOpen').click()
 page.wait_for_function("!document.querySelector('#paperSave').disabled")
 assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
 page.keyboard.press('Escape');assert not errs,errs
 Path('r4evidence/paper-qa.json').write_text(json.dumps({'variants':5,'mirror':True,'raw_unchanged':True,'undo_redo':True,'preview_cancel':True,'export_cancel':True,'export_size':[1500,1000],'mobile_no_overflow':True,'errors':errs},indent=2))
 b.close()
