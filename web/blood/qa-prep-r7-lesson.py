"""Actual manual apprentice path via preparation paper completion, not mock."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,hashlib
path=Path(os.getenv('EBRU_R7_HTML','../Ebru-R7-source/web/blood/Ebru-Blood-R7.html')).resolve()
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(path.as_uri());page.wait_for_function("document.querySelector('#status').textContent.includes('0 hareket · Blood') && !document.querySelector('#save').disabled")
  done=lambda:page.locator('#lessonList li[data-done=true]').count()
  assert done()==0
  page.locator('[data-tool=spray]').click()
  for i in range(3):
    page.locator('#swatches button').nth(i).click();box=page.locator('#paint').bounding_box()
    page.locator('#paint').click(position={'x':box['width']*(.28+.21*i),'y':box['height']*.43})
    page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood') && !document.querySelector('#save').disabled",arg=str((i+1)*10),timeout=120000)
  assert done()==1
  def stroke(tool,expected):
    page.locator('[data-tool='+tool+']').click();box=page.locator('#paint').bounding_box();page.mouse.move(box['x']+.38*box['width'],box['y']+.45*box['height']);page.mouse.down()
    page.mouse.move(box['x']+.61*box['width'],box['y']+.55*box['height'],steps=8);page.mouse.up()
    page.wait_for_function("(n)=>document.querySelectorAll('#lessonList li[data-done=true]').length===n && !document.querySelector('#save').disabled",arg=expected,timeout=120000)
  stroke('comb',2);stroke('swirl',3);assert done()==3
  source=page.locator('#paint').evaluate('(c)=>c.toDataURL()')
  def open_paper():
    page.locator('#r7Prep').click();page.locator('.r7prep [data-r7-tab="2"]').click()
    page.locator('.r7prep [data-r7=paperNext]').click();page.wait_for_function("document.querySelector('.r7prep [data-r7=paperView]').dataset.paperStage==='1'",timeout=120000)
  open_paper()
  # Incomplete exercise/cancel cannot count.
  page.locator('.r7prep [data-r7=paperNext]').click();assert done()==3
  page.locator('#r7Close').click();assert done()==3
  open_paper()
  for stage in [2,3,4]:
    page.locator('.r7prep [data-r7=paperNext]').click();assert done()==3;assert page.locator('.r7prep [data-r7=paperView]').get_attribute('data-paper-stage')==str(stage)
  page.locator('.r7prep [data-r7=paperNext]').click();assert page.locator('.r7prep [data-r7=paperView]').get_attribute('data-paper-stage')=='5'
  page.wait_for_function("document.querySelectorAll('#lessonList li[data-done=true]').length===4",timeout=30000)
  assert 'Aktarım alıştırması tamamlandı' in page.locator('.r7prep [data-r7=status]').inner_text()
  page.locator('#r7Close').click();assert page.locator('#paint').evaluate('(c)=>c.toDataURL()')==source
  # Repeating same exercise is idempotent. Lesson remains completed, no new award status.
  open_paper()
  for _ in [2,3,4,5]:page.locator('.r7prep [data-r7=paperNext]').click()
  assert done()==4 and 'Aktarım alıştırması tamamlandı' not in page.locator('.r7prep [data-r7=status]').inner_text()
  page.locator('#r7Close').click();assert page.locator('#paint').evaluate('(c)=>c.toDataURL()')==source
  assert not errors,errors;b.close()
report={'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'3ManualColors':True,'manualCombAndBiz':True,'incompletePrepNoCredit':True,'allFiveActualStagesCredit':True,'repeatIdempotent':True,'sourceUnchanged':True,'pageErrors':errors}
print(json.dumps(report,indent=2))
if os.getenv('EBRU_PREP_LESSON_JSON'):Path(os.environ['EBRU_PREP_LESSON_JSON']).write_text(json.dumps(report,indent=2)+'\n')
