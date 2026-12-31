"""Actual R8 Chromium regression. Real manual gestures, real Blood renders.
Set EBRU_R8_HTML and optionally CHROMIUM_PATH; profile always ephemeral.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib,json,os
html=Path(os.getenv('EBRU_R8_HTML','Ebru-Blood-R8.html')).resolve()
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(html.as_uri())
  def wait(n=None):
    page.wait_for_function("(n)=>!document.querySelector('#save').disabled&&(n===null||document.querySelector('#status').textContent.startsWith(n+' hareket · Blood'))",arg=n,timeout=120000)
  done=lambda:page.locator('#lessonList li[data-done=true]').count()
  raw=lambda:page.locator('#paint').evaluate('(c)=>c.toDataURL()')
  count=lambda:int(page.locator('#status').inner_text().split()[0])
  wait(0);assert done()==0
  page.locator('[data-tool=spray]').click()
  for i in range(3):
    page.locator('#swatches button').nth(i).click();box=page.locator('#paint').bounding_box()
    page.locator('#paint').click(position={'x':box['width']*(.28+.21*i),'y':box['height']*.43});wait((i+1)*10)
  assert done()==1
  def stroke(tool,expected):
    page.locator('[data-tool='+tool+']').click();box=page.locator('#paint').bounding_box()
    page.mouse.move(box['x']+.38*box['width'],box['y']+.45*box['height']);page.mouse.down()
    page.mouse.move(box['x']+.61*box['width'],box['y']+.55*box['height'],steps=8);page.mouse.up()
    page.wait_for_function("(n)=>document.querySelectorAll('#lessonList li[data-done=true]').length===n && !document.querySelector('#save').disabled",arg=expected,timeout=120000)
  stroke('comb',2);stroke('swirl',3);assert done()==3
  source=raw();n=count()
  print('real manual 3/4, '+str(n)+' operations',flush=True)
  def close_modal():
    page.locator('#r7Dialog').wait_for(state='hidden',timeout=120000)
    page.wait_for_function("document.querySelector('#r7Body').children.length===0")
  def settle_timeline(n=None):
    page.wait_for_function("(n)=>{const t=document.querySelector('.rt-timeline');return t?.dataset.pending==='false'&&(n===null||+t.dataset.shown===n)}",arg=n,timeout=120000)
  def open_timeline():
    page.locator('#r7Timeline').click();settle_timeline(count())
  def edit_radius(value):
    page.locator('#r7TimeOps').select_option('0');settle_timeline(1)
    page.locator('#r7TimeRadius').fill(str(value));page.locator('#r7TimeEdit').click()
    settle_timeline(count())
  def apply():
    page.locator('#r7TimeApply').click();close_modal();wait()
  def undo():
    page.locator('#undo').click();wait()
  open_timeline();edit_radius(.075)
  assert 'korunacak' in page.locator('#r8TimeLessonText').inner_text()
  assert page.locator('#r8TimeLessonConfirm').is_hidden() and not page.locator('#r7TimeApply').is_disabled()
  assert raw()==source and done()==3
  apply();assert done()==3 and count()==n and raw()!=source;changed=raw()
  undo();assert raw()==source and done()==3
  page.locator('#redo').click();wait();assert raw()==changed and done()==3
  print('safe radius edit retained 3/4, undo and redo exact',flush=True)
  # An actual paper preview earned print credit for current recipe.
  page.locator('#paperOpen').click();page.wait_for_function("document.querySelectorAll('#lessonList li[data-done=true]').length===4",timeout=120000)
  page.locator('#paperClose').click();page.locator('#paperDialog').wait_for(state='hidden')
  assert done()==4
  open_timeline();edit_radius(.095)
  assert 'kâğıda aktarım adımı yeniden' in page.locator('#r8TimeLessonText').inner_text()
  assert page.locator('#r7TimeApply').is_disabled() and done()==4 and raw()==changed
  page.locator('#r8TimeLessonConfirm').check();assert not page.locator('#r7TimeApply').is_disabled()
  apply();assert count()==n and done()==3;print('print proof dropped only on explicit confirmation',flush=True)
  undo();assert raw()==changed and done()==4
  # Structural delete: warning/confirmation, cancellation silent, undo restores.
  open_timeline();page.locator('#r7TimeOps').select_option('0');settle_timeline(1);page.locator('#r7TimeRemove').click();settle_timeline(n-1)
  assert 'sıfırlanacak' in page.locator('#r8TimeLessonText').inner_text() and page.locator('#r7TimeApply').is_disabled()
  page.locator('#r7TimeCancel').click();close_modal();assert done()==4 and raw()==changed
  open_timeline();page.locator('#r7TimeOps').select_option('0');settle_timeline(1);page.locator('#r7TimeRemove').click();settle_timeline(n-1)
  page.locator('#r8TimeLessonConfirm').check();apply();assert done()==0 and count()==n-1
  undo();assert done()==4 and raw()==changed
  print('structural reset explicitly confirmed; cancellation and undo exact',flush=True)
  # Color edit invalidates historical pigment evidence, not silently.
  open_timeline();page.locator('#r7TimeOps').select_option('0');settle_timeline(1)
  page.locator('#r7TimeColor').fill('#abcdef');page.locator('#r7TimeEdit').click();settle_timeline(n)
  assert 'sıfırlanacak' in page.locator('#r8TimeLessonText').inner_text() and page.locator('#r7TimeApply').is_disabled()
  page.locator('#r8TimeLessonConfirm').check();apply();assert done()==0
  undo();assert done()==4 and raw()==changed
  print('color edit invalidates evidence only on confirmation',flush=True)
  # Export + reimport exact current recipe; no exported session evidence.
  page.locator('#recipeOpen').click()
  with page.expect_download() as d:page.locator('#recipeSave').click()
  recipe_file=Path(d.value.path());payload=json.loads(recipe_file.read_text())
  assert 'academyEvents' not in payload
  page.locator('#recipeFile').set_input_files(str(recipe_file));wait(n)
  page.locator('#recipeClose').click();page.locator('#recipeDialog').wait_for(state='hidden')
  assert done()==0 and raw()==changed
  open_timeline();edit_radius(.12);assert page.locator('#r8TimeLesson').is_hidden() and not page.locator('#r7TimeApply').is_disabled();apply();assert done()==0
  print('import + numeric edit does not fabricate manual evidence',flush=True)
  assert not errors,errors;b.close()
report={'sha256':hashlib.sha256(html.read_bytes()).hexdigest(),'manualOperations':n,'safeNumericRetains3of4':True,'geometryUndoRedoExact':True,'confirmedPrintInvalidationOnly':True,'structureResetConfirmed':True,'cancelPreservesOriginal':True,'colorResetConfirmed':True,'undoRestoresLessonAndPixels':True,'importDoesNotFabricateEvidence':True,'pageErrors':errors}
print(json.dumps(report,indent=2))
if os.getenv('EBRU_R8_TIMELINE_JSON'):Path(os.environ['EBRU_R8_TIMELINE_JSON']).write_text(json.dumps(report,indent=2)+'\n')
