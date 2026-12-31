from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,time,math
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True);errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(Path(os.getenv('EBRU_HTML','Ebru-Blood-R6.html')).resolve().as_uri())
 def wait(n):page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')&&!document.querySelector('#save').disabled",arg=n,timeout=90000)
 wait(0);page.locator('#materialSettings summary').click();page.locator('#observedTiming').check()
 for key,val in [('kitre',50),('od',100),('density',50),('radius',8)]:
  page.locator('#'+key).evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))}",val)
 page.locator('#paint').scroll_into_view_if_needed()
 timer=time.monotonic();box=page.locator('#paint').bounding_box();page.mouse.click(box['x']+box['width']*.5,box['y']+box['height']*.5)
 page.wait_for_function("document.querySelector('#status').textContent.includes('Pigment açılıyor')",timeout=10000)
 page.wait_for_timeout(2200);progress=page.locator('#status').inner_text();wait(1);seconds=time.monotonic()-timer
 assert 31.5<seconds<39, seconds
 page.locator('#recipeOpen').click()
 with page.expect_download(timeout=15000) as dl:page.locator('#recipeSave').click()
 f=Path(dl.value.path());recipe=json.loads(f.read_text())
 r=recipe['actions'][3];expected=.08*math.sqrt(1.331)
 assert abs(r-expected)<1e-6,(r,expected)
 assert not errs,errs
 print(json.dumps({'actual_file_url':True,'observedElapsedSeconds':seconds,'progressAfter2Seconds':progress,'committedRadius':r,'expectedNewRelativeRadius':expected,'errors':errs},indent=2))
 b.close()
