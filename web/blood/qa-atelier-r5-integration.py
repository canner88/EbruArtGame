from playwright.sync_api import sync_playwright
from pathlib import Path
import os, json, time
Path('r5evidence').mkdir(exist_ok=True)
new=Path(os.getenv('EBRU_HTML','Ebru-Blood-R5.html')).resolve()
old=Path(os.getenv('EBRU_R4_HTML','Ebru-Blood-R4.html')).resolve()
recipe=json.loads(Path('r5evidence/gallery.json').read_text())
legacy={'format':'Ebru-Blood-Recipe','version':1,'aspect':1.5,'actions':recipe['actions']}
Path('r5evidence/legacy-r4.json').write_text(json.dumps(legacy))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 errors=[];page=b.new_page(viewport={'width':1440,'height':1050},accept_downloads=True);page.on('pageerror',lambda e:errors.append(str(e)))
 def wait(pg,n=None):
  try:pg.wait_for_function("""(n)=>{const s=document.querySelector('#status').textContent;return s.includes(' · Blood ile hesaplandı')&&(n===null||s.startsWith(n+' hareket'))&&!document.querySelector('#save').disabled}""",arg=n,timeout=120000)
  except Exception as e:
   print('WAIT FAILED',n,pg.locator('#status').inner_text(),errors,flush=True);pg.screenshot(path='r5evidence/integration-fail.png');raise e
 def image(pg):return pg.locator('#paint').evaluate('(c)=>c.toDataURL()')
 def open_recipe(pg,file):
  pg.locator('#recipeOpen').click();pg.locator('#recipeFile').set_input_files(file);wait(pg,len(json.loads(Path(file).read_text())['actions'])//8);pg.locator('#recipeClose').click()
 page.goto(new.as_uri());wait(page,0);open_recipe(page,'r5evidence/legacy-r4.json');before=image(page)
 r4=b.new_page(viewport={'width':1440,'height':1050});r4.goto(old.as_uri());wait(r4,0);open_recipe(r4,'r5evidence/legacy-r4.json');assert image(r4)==before; r4.close();print('R4 raw equality pass',flush=True)
 page.locator('#clear').click();wait(page,0)
 # exact setting restore on gallery load and undo settings
 if page.locator('#traySettings').count():page.locator('#traySettings summary').click()
 if page.locator('#materialSettings').count():page.locator('#materialSettings summary').click()
 page.locator('#theme').select_option('2');page.locator('#materialPreset').select_option('strong');page.locator('#customColor').fill('#87162c');page.locator('#customUse').click();page.locator('#linerStyle').select_option('copper');page.locator('#trayFormat').select_option('9:16');page.locator('#trayApply').click();wait(page,0)
 # actual 3D projection in portrait orientation, center should be x=.28125, y=.5
 page.locator('#atelierOpen').click();page.wait_for_function("document.querySelector('#atelierStatus').textContent.includes('Blood yüzeyi · 3B etkileşim')",timeout=120000)
 page.locator('#atelierTop').click();attrs=page.locator('#atelierStage').evaluate('(e)=>[Number(e.dataset.waterX),Number(e.dataset.waterY)]')
 page.mouse.click(*attrs);wait(page,1);page.screenshot(path='r5evidence/portrait-atelier-top.png')
 page.locator('#atelierClose').click()
 page.locator('#recipeOpen').click()
 with page.expect_download() as d:page.locator('#recipeSave').click()
 d.value.save_as('r5evidence/portrait-3d-recipe.json');rr=json.loads(Path('r5evidence/portrait-3d-recipe.json').read_text());assert abs(rr['actions'][1]-.28125)<.02 and abs(rr['actions'][2]-.5)<.02,rr['actions'];assert rr['actions'][4]==0x87162c and rr['settings']['liner']=='copper';projection={'aspect':rr['aspect'],'x':rr['actions'][1],'y':rr['actions'][2]}
 page.locator('#recipeClose').click();print('3D projection pass',flush=True)
 # Actual opt-in nonlinear render changes raw pixels and remains exactly undoable.
 original=image(page);page.locator('[data-tool=air]').click();page.locator('#nonlinearAir').check();page.locator('#paint').scroll_into_view_if_needed();box=page.locator('#paint').bounding_box();page.mouse.move(box['x']+box['width']*.5,box['y']+box['height']*.5);page.mouse.down();page.mouse.move(box['x']+box['width']*.8,box['y']+box['height']*.53,steps=10);page.mouse.up();wait(page,2);after=image(page);assert after!=original
 page.locator('#undo').click();wait(page,1);assert image(page)==original;page.locator('#redo').click();wait(page,2);assert image(page)==after
 page.locator('#recipeOpen').click()
 with page.expect_download() as d:page.locator('#recipeSave').click()
 d.value.save_as('r5evidence/nonlinear-recipe.json');rr=json.loads(Path('r5evidence/nonlinear-recipe.json').read_text());assert rr['actions'][8]==13 and abs(rr['actions'][15]-.25)<1e-6;
 page.locator('#recipeClose').click();page.locator('#clear').click();wait(page,0);open_recipe(page,'r5evidence/nonlinear-recipe.json');assert image(page)==after;print('Nonlinear roundtrip pass',flush=True)
 # Actual 32-sec observed mode with progress and final ordinary pigment.
 page.locator('#clear').click();wait(page,0);page.locator('[data-tool=drop]').click();page.locator('#observedTiming').check();box=page.locator('#paint').bounding_box();t=time.monotonic();page.locator('#paint').click(position={'x':box['width']*.5,'y':box['height']*.5})
 page.wait_for_function("document.querySelector('#status').textContent.includes('Pigment açılıyor')",timeout=15000)
 page.wait_for_timeout(2400);progress=page.locator('#status').inner_text();assert 'Pigment açılıyor' in progress and int(progress.split()[-1][:-1])<30,progress
 wait(page,1);elapsed=time.monotonic()-t;assert elapsed>=31,elapsed
 assert not errors,errors
 Path('r5evidence/atelier-integration-qa.json').write_text(json.dumps({'legacy_v1_raw_equals_r4':True,'portrait_3d_projection':projection,'nonlinear_ui_moved_pigment':True,'nonlinear_undo_redo_roundtrip':True,'observed_real_duration_seconds':elapsed,'observed_progress':progress,'errors':errors},indent=2))
 print('R5 integration PASS',elapsed)
 b.close()
