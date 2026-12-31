"""Regression for asynchronous dialog close races, accessible naming and narrow layout."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
html=Path(os.environ.get('EBRU_HTML','Ebru-Blood-R8.html')).resolve()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1366,'height':768});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(html.as_uri());page.wait_for_function("!document.querySelector('#save').disabled",timeout=120000)
 ids=['r7Mentor','r7Timeline','r7Prep','r7Career','r7Collection']
 titles=['Akıllı usta','Desen zaman çizelgesi','Malzeme hazırlığı','Çıraklık ve kariyer','Eser koleksiyonu']
 ready=lambda: page.wait_for_function("document.querySelector('#r7Dialog').open&&document.querySelector('#r7Body').children.length>0",timeout=120000)
 def close():
  page.locator('#r7Close').click();page.locator('#r7Dialog').wait_for(state='hidden');page.wait_for_timeout(70)
 casecount=0
 for i,first in enumerate(ids):
  for j,nextid in enumerate(ids):
   if i==j:continue
   page.locator('#'+first).click();ready()
   page.evaluate("""id=>{document.querySelector('#r7Close').click();document.getElementById(id).click()}""",nextid)
   page.wait_for_function("""title=>document.querySelector('#r7Dialog').open&&document.querySelector('#r7Title').textContent===title&&document.querySelector('#r7Body').children.length>0""",arg=titles[j],timeout=120000)
   page.wait_for_timeout(120)
   assert page.locator('#r7Body').evaluate('e=>e.children.length')>0
   assert page.get_by_role('dialog',name=titles[j]).is_visible();casecount+=1;close()
 print('20 immediate modal transitions passed',flush=True)
 # A direct native close, then immediate next opening also waits for cleanup.
 page.locator('#r7Mentor').click();ready()
 page.evaluate("()=>{document.querySelector('#r7Dialog').close();document.querySelector('#r7Prep').click()}")
 page.get_by_role('dialog',name=titles[2]).wait_for();ready();page.wait_for_timeout(250)
 assert page.locator('[data-r7-tab="2"]').is_visible();close();casecount+=1
 for width in (320,390,1366):
  page.set_viewport_size({'width':width,'height':844})
  for i,id in enumerate(ids):
   button=page.locator('#'+id);button.focus();page.keyboard.press('Enter');ready()
   dlg=page.get_by_role('dialog',name=titles[i]);assert dlg.is_visible()
   assert dlg.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
   assert page.locator('#r7Dialog').get_by_role('button',name='Kapat',exact=True).count()==1
   page.keyboard.press('Escape');page.locator('#r7Dialog').wait_for(state='hidden');page.wait_for_timeout(70)
   assert page.evaluate('document.activeElement.id')==id;casecount+=1
 assert not errors,errors
 print(json.dumps({'cases':casecount,'rapidSwitch':20,'nativeCloseSwitch':True,'accessibleNameAndEscapeFocus':15,'pageErrors':errors},ensure_ascii=False))
 b.close()
