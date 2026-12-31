"""Actual standalone app; isolated Chromium profile and injected storage failure."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
KEY='EbruAtlas.Blood.R7.career.v1'
html=Path(os.getenv('EBRU_HTML','Ebru-Blood-R8.html')).resolve()
assert html.is_file(),html
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':1050},accept_downloads=True);errs=[]
 page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(html.as_uri())
 def wait(n):page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')&&!document.querySelector('#save').disabled",arg=n,timeout=120000)
 def open_career():page.locator('#r7Career').click();page.locator('.career-r7 .cr7-card').first.wait_for(state='visible',timeout=15000)
 def close():page.locator('#r7Close').click();page.locator('.career-r7').wait_for(state='detached',timeout=15000)
 def summary():return page.locator('.career-r7 .cr7-card').first.inner_text()
 def evaluate():page.get_by_role('button',name='Mevcut eseri değerlendir').first.click();page.wait_for_function("document.querySelector('.career-r7 .cr7-note').textContent.includes('Sipariş tamamlandı')",timeout=120000)
 def saved():return page.evaluate('(k)=>localStorage.getItem(k)',KEY)
 wait(0)
 page.locator('[data-tool=spray]').click();page.locator('#radius').evaluate("(e)=>{e.value=20;e.dispatchEvent(new Event('input'))}")
 paint=page.locator('#paint');paint.scroll_into_view_if_needed()
 def spray(i,x,y):
  page.locator('#swatches button').nth(i).click()
  rect=paint.bounding_box();page.mouse.click(rect['x']+rect['width']*x,rect['y']+rect['height']*y)
 for i,(ux,uy) in enumerate([(0.24,.30),(.68,.30),(.45,.70),(.75,.70),(.28,.68),(.5,.4)]):
  spray(i%3,ux,uy);wait((i+1)*10)
 open_career();evaluate();assert 'Seviye 2' in summary();old=saved();assert json.loads(old)['xp']==110
 close()
 spray(3,.82,.48);wait(70);image=paint.evaluate('(c)=>c.toDataURL()')
 page.evaluate("""(key)=>{window.r8DisableCareerWrite=true;const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key&&window.r8DisableCareerWrite)throw new DOMException('injected quota','QuotaExceededError');return set.call(this,k,v)}}""",KEY)
 open_career();evaluate();assert 'Seviye 3' in summary() and '220 deneyim' in summary() and '48 atölye puanı' in summary()
 assert 'yalnız bu oturumda' in summary() and saved()==old
 with page.expect_download() as dl:page.get_by_role('button',name='Oturum yedeğini indir').click()
 download=dl.value;assert download.suggested_filename=='Ebru-kariyer-oturum.json'
 backup=json.loads(download.path().read_text());assert backup['xp']==220 and backup['coins']==48 and len(backup['records'])==2
 close();open_career();assert '220 deneyim' in summary() and '48 atölye puanı' in summary() and 'yalnız bu oturumda' in summary()
 page.get_by_role('button',name='Mevcut eseri değerlendir').first.click();page.wait_for_function("document.querySelector('.career-r7 .cr7-note').textContent.includes('zaten değerlendirildi')",timeout=120000)
 assert saved()==old
 page.get_by_role('button',name='Yerel kaydı yeniden dene').click();assert '220 deneyim' in summary() and saved()==old
 # Retry after recovery without re-awarding. A separate reload proves actual persistence.
 page.evaluate("window.r8DisableCareerWrite=false")
 page.get_by_role('button',name='Yerel kaydı yeniden dene').click();assert 'yerel tarayıcıda saklanır' in summary()
 new=saved();assert json.loads(new)['xp']==220 and json.loads(new)['coins']==48 and len(json.loads(new)['records'])==2
 close();assert image==paint.evaluate('(c)=>c.toDataURL()')
 page.reload();wait(0);open_career();assert '220 deneyim' in summary() and '48 atölye puanı' in summary() and new==saved()
 assert not errs,errs
 print(json.dumps({'actual_blood_operations':70,'career_xp_before':110,'career_xp_after_failure_reopen':220,'local_old_protected':True,'dirty_retry_failure_safe':True,'session_backup_exact':True,'no_second_reward':True,'retry_exact_persisted':True,'reload_xp':220,'raw_preserved':True,'errors':errs}))
 b.close()
