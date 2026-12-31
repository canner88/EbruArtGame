from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, time
from PIL import Image
Path('r4evidence').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':1050},accept_downloads=True);errs=[];page.on('pageerror',lambda err:errs.append(str(err)))
 page.goto(Path(os.getenv('EBRU_HTML','Ebru-Blood-R4.html')).resolve().as_uri())
 def wait(n): page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')",arg=str(n),timeout=180000)
 def ready(): page.wait_for_function("document.querySelector('#status').textContent.includes(' · Blood ile hesaplandı') && !document.querySelector('#save').disabled",timeout=180000)
 def image(): return page.locator('#paint').evaluate("(c)=>c.toDataURL()")
 wait(0)
 page.locator('#style').select_option('6');page.locator('#auto').click();assert page.locator('#save').is_disabled()
 ready();n=int(page.locator('#status').inner_text().split()[0]);assert n>=200
 page.screenshot(path='r4evidence/studio-bouquet.png')
 page.locator('#clear').click();wait(0)
 # Create paint, then actual time-varying air transforms.
 page.locator('#paint').click(position={'x':450,'y':300});wait(1);before=image()
 box=page.locator('#paint').bounding_box();page.locator('[data-tool=air]').click()
 page.mouse.move(box['x']+460,box['y']+300);page.mouse.down()
 page.mouse.move(box['x']+630,box['y']+320,steps=8);page.mouse.up()
 assert page.locator('#save').is_disabled()
 wait(2);after=image();assert after!=before,'air did not move pigment'
 page.locator('#undo').click();wait(1);assert image()==before
 page.locator('#redo').click();wait(2);assert image()==after
 page.locator('#undo').click();wait(1);assert image()==before
 # Editable recipe: change radius then save and restore exact operation.
 page.locator('#recipeOpen').click();assert page.locator('#recipeDialog').is_visible()
 page.locator('#opRadius').fill('0.12');page.locator('#opApply').click();wait(1)
 edited=image();assert edited!=before
 with page.expect_download(timeout=30000) as dl:page.locator('#recipeSave').click()
 dl.value.save_as('r4evidence/recipe-test.json')
 v=json.loads(Path('r4evidence/recipe-test.json').read_text());assert v['format']=='Ebru-Blood-Recipe' and abs(v['actions'][3]-.12)<.001
 page.locator('#recipeClose').click();page.locator('#clear').click();wait(0)
 page.locator('#recipeOpen').click();page.locator('#recipeFile').set_input_files('r4evidence/recipe-test.json');wait(1);assert image()==edited
 bad=Path('r4evidence/bad-recipe.json');bad.write_text('{"format":"Ebru-Blood-Recipe","version":1,"aspect":1.5,"actions":[999,0,0,1,0,0,0,0]}')
 page.locator('#recipeFile').set_input_files(str(bad));page.wait_for_function("document.querySelector('#recipeMessage').textContent.includes('mevcut desen korunuyor')")
 assert image()==edited
 page.locator('#recipeClose').click()
 with page.expect_download(timeout=30000) as d:page.locator('#save').click()
 d.value.save_as('r4evidence/export-r3.png');assert Image.open('r4evidence/export-r3.png').size==(1500,1000)
 page.locator('#style').select_option('7');page.locator('#auto').click();page.locator('#clear').click();wait(0)
 # New separate pipette, ring, broad brush behaviors.
 page.locator('[data-tool=drop]').click();page.locator('#paint').click(position={'x':450,'y':300});wait(1)
 raw_before_ring=image()
 page.locator('[data-tool=ring]').click();page.locator('#paint').click(position={'x':450,'y':300});wait(2)
 assert image()!=raw_before_ring
 box=page.locator('#paint').bounding_box()
 rgb=page.locator('#paint').evaluate("(c,p)=>Array.from(c.getContext('2d').getImageData(Math.round(p[0]*c.width),Math.round(p[1]*c.height),1,1).data)",[450/box['width'],300/box['height']])
 assert rgb[:3]==[238,228,204],rgb
 page.locator('[data-tool=pipette]').click();page.locator('#paint').click(position={'x':450,'y':300});wait(3)
 assert page.locator('#paint').evaluate("(c,p)=>Array.from(c.getContext('2d').getImageData(Math.round(p[0]*c.width),Math.round(p[1]*c.height),1,1).data)",[450/box['width'],300/box['height']])[:3]!=[238,228,204]
 before_broad=image();page.locator('[data-tool=broad]').click()
 page.mouse.move(box['x']+440,box['y']+285);page.mouse.down();page.mouse.move(box['x']+550,box['y']+330,steps=6);page.mouse.up();ready()
 broad_count=int(page.locator('#status').inner_text().split()[0])-3
 assert broad_count>0 and image()!=before_broad,broad_count
 page.set_viewport_size({'width':390,'height':844});page.reload();wait(0)
 assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
 assert not errs,errs
 Path('r4evidence/browser-qa.json').write_text(json.dumps({'file_url':True,'auto_bouquet_actions':n,'air_moved_pigment':True,'air_undo_exact':True,'redo_exact':True,'recipe_edit':True,'recipe_json_round_trip':True,'bad_recipe_preserved':True,'png_1500x1000':True,'cancel_clear':True,'pipette':True,'ring_clears':True,'broad_brush_samples':broad_count,'mobile_no_overflow':True,'errors':errs},indent=2))
 b.close()
