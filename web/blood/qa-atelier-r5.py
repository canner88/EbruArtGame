from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import os,json
Path('r5evidence').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':1100},accept_downloads=True);errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(Path(os.getenv('EBRU_HTML','Ebru-Blood-R5.html')).resolve().as_uri())
 def w(n=None):
  page.wait_for_function("""(n)=>{const s=document.querySelector('#status').textContent;return s.includes(' · Blood ile hesaplandı')&&(n===null||s.startsWith(n+' hareket'))&&!document.querySelector('#save').disabled}""",arg=n,timeout=120000)
 def image():return page.locator('#paint').evaluate('(c)=>c.toDataURL()')
 def dims():return page.locator('#paint').evaluate('(c)=>[c.width,c.height]')
 def drop(x,y):page.locator('#paint').click(position={'x':x,'y':y})
 def drag(tool):
  page.locator('[data-tool='+tool+']').click()
  page.locator('#paint').scroll_into_view_if_needed();box=page.locator('#paint').bounding_box()
  page.mouse.move(box['x']+box['width']*.4,box['y']+box['height']*.4);page.mouse.down();page.mouse.move(box['x']+box['width']*.6,box['y']+box['height']*.55,steps=10);page.mouse.up();w()
 w(0);assert dims()==[1200,800];assert not page.evaluate("localStorage.getItem('EbruAtlas.Blood.R5.gallery.v1')")
 page.locator('#academy summary').click()
 # real manual deposits with actual different pigment operations
 for i in range(3):
  page.locator('#swatches button').nth(i).click();drop(270+i*75,230+i*35);w(i+1)
 assert page.locator('#lessonStatus').inner_text().startswith('1/4')
 drag('comb');assert page.locator('#lessonStatus').inner_text().startswith('2/4')
 drag('swirl');assert page.locator('#lessonStatus').inner_text().startswith('3/4')
 original=image();page.locator('#paperOpen').click();page.wait_for_function("!document.querySelector('#paperSave').disabled",timeout=90000);assert page.locator('#lessonStatus').inner_text().startswith('Alıştırma tamamlandı')
 page.locator('#paperClose').click();assert image()==original
 # store gallery and change tray; undo restores exact canvas, redo resets
 page.locator('#galleryOpen').click();page.locator('#workTitle').fill('Üç renk çalışması');page.locator('#gallerySave').click();assert page.locator('.gallery-card').count()==1;assert 'kaydedildi' in page.locator('#galleryStatus').inner_text()
 page.screenshot(path='r5evidence/gallery.png')
 with page.expect_download(timeout=30000) as d:page.locator('.gallery-card button').filter(has_text='JSON indir').click()
 d.value.save_as('r5evidence/gallery.json')
 recipe=json.loads(Path('r5evidence/gallery.json').read_text());assert recipe['version']==2 and recipe['aspect']==1.5
 page.locator('#galleryClose').click()
 if page.locator('#traySettings').count():page.locator('#traySettings summary').click()
 page.locator('#trayFormat').select_option('16:9');page.locator('#trayApply').click();w(0);assert dims()==[1200,675]
 page.locator('#undo').click();w();assert dims()==[1200,800] and image()==original
 page.locator('#redo').click();w(0);assert dims()==[1200,675]
 page.locator('#trayRotate').click();w(0);assert dims()==[675,1200]
 page.locator('[data-tool=pipette]').click();page.locator('#toolProfile').select_option('4');assert page.locator('#radius').input_value()=='19';assert page.locator('#force').is_disabled();assert page.locator('#force').input_value()=='7'
 if page.locator('#materialSettings').count():page.locator('#materialSettings summary').click()
 page.locator('#materialPreset').select_option('dense');assert page.locator('#kitre').input_value()=='85'
 page.locator('#customColor').fill('#d41581');page.locator('#customUse').click()
 page.locator('#paint').scroll_into_view_if_needed();box=page.locator('#paint').bounding_box();drop(box['width']*.45,box['height']*.45);w(1)
 with page.expect_download(timeout=120000) as d:page.locator('#save').click()
 d.value.save_as('r5evidence/portrait.png');assert Image.open('r5evidence/portrait.png').size==(837,1488)
 portrait=image()
 page.locator('#paperOpen').click();page.wait_for_function("!document.querySelector('#paperSave').disabled",timeout=90000)
 assert page.locator('#paperCanvas').evaluate('(c)=>[c.width,c.height]')==[504,896]
 with page.expect_download(timeout=120000) as d:page.locator('#paperSave').click()
 d.value.save_as('r5evidence/paper-portrait.png');assert Image.open('r5evidence/paper-portrait.png').size==(837,1488)
 page.locator('#paperClose').click();assert image()==portrait
 # Gallery replay exact dimensions/pixels, manually opened recipe never gets lesson credit
 page.locator('#galleryOpen').click();page.locator('.gallery-card button').filter(has_text='Aç').click();w();assert dims()==[1200,800] and image()==original;assert page.locator('#lessonStatus').inner_text().startswith('0/4')
 page.reload();w(0);page.locator('#galleryOpen').click();assert page.locator('.gallery-card').count()==1;page.locator('.gallery-card button').filter(has_text='Aç').click();w();assert image()==original
 # invalid aspect import explicitly preserves existing artwork
 page.locator('#recipeOpen').click();bad=Path('r5evidence/bad.json');bad.write_text(json.dumps({**recipe,'aspect':9}))
 page.locator('#recipeFile').set_input_files(str(bad));page.wait_for_function("document.querySelector('#recipeMessage').textContent.includes('mevcut desen korunuyor')");assert image()==original;page.locator('#recipeClose').click()
 # prove gallery deletion and no mobile overflow.
 page.locator('#galleryOpen').click();page.locator('.gallery-card button').filter(has_text='Sil').click();assert page.locator('.gallery-card').count()==0;page.locator('#galleryClose').click()
 for width in [320,390,768]:
  page.set_viewport_size({'width':width,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
  page.locator('#galleryOpen').click();assert page.locator('#galleryDialog').evaluate('(d)=>d.scrollWidth<=d.clientWidth+1'),width;page.locator('#galleryClose').click()
 assert not errs,errs
 Path('r5evidence/atelier-experience-qa.json').write_text(json.dumps({'manual_academy_4_steps':True,'exact_gallery_replay':True,'gallery_persist_reload':True,'invalid_import_preserved':True,'tray_undo_redo_exact':True,'portrait_9_16_pixels':[837,1488],'paper_same_aspect':True,'tool_and_material_presets':True,'custom_color':True,'responsive':[320,390,768],'errors':errs},indent=2))
 print('R5 atelier browser QA PASS')
 b.close()
