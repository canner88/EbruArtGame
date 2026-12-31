from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':1050});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(Path(os.getenv('EBRU_HTML','Ebru-Blood-R7.html')).resolve().as_uri())
 def wait(n):page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')&&!document.querySelector('#save').disabled",arg=n,timeout=90000)
 wait(0)
 page.locator('#r7Career').click();page.get_by_role('button',name='Mevcut eseri değerlendir').first.click();page.wait_for_function("document.querySelector('.career-r7 .cr7-note').textContent.includes('Kriterler tamamlanmadı')")
 page.locator('#r7Close').click()
 page.locator('[data-tool=spray]').click();page.locator('#radius').evaluate("(e)=>{e.value=20;e.dispatchEvent(new Event('input'))}")
 paint=page.locator('#paint');paint.scroll_into_view_if_needed()
 for i,(ux,uy) in enumerate([(0.24,.30),(.68,.30),(.45,.70),(.75,.70),(.28,.68),(.5,.4)]):
  page.locator('#swatches button').nth(i%3).click()
  box=paint.bounding_box();page.mouse.click(box['x']+box['width']*ux,box['y']+box['height']*uy);wait((i+1)*10)
 raw=paint.evaluate('(c)=>c.toDataURL()')
 page.locator('#r7Career').click();page.get_by_role('button',name='Mevcut eseri değerlendir').first.click()
 page.wait_for_function("document.querySelector('.career-r7 .cr7-note').textContent.includes('Sipariş tamamlandı')",timeout=90000)
 assert 'Seviye 2' in page.locator('.career-r7 .cr7-card').first.inner_text()
 before=page.evaluate("localStorage.getItem('EbruAtlas.Blood.R7.career.v1')")
 page.get_by_role('button',name='Mevcut eseri değerlendir').first.click();page.wait_for_function("document.querySelector('.career-r7 .cr7-note').textContent.includes('zaten değerlendirildi')")
 assert before==page.evaluate("localStorage.getItem('EbruAtlas.Blood.R7.career.v1')")
 page.get_by_role('button',name='Sergi ve müzayede').click();assert page.get_by_role('button',name='Müzayede seviye 10’da').is_disabled()
 page.screenshot(path='/tmp/r7-career-ui.png')
 page.locator('#r7Close').click();assert raw==paint.evaluate('(c)=>c.toDataURL()')
 # Different actual recipe earns a second reward; use the special tool via actual controls.
 page.locator('#swatches button').nth(3).click();box=paint.bounding_box();page.mouse.click(box['x']+box['width']*.82,box['y']+box['height']*.48);wait(70)
 raw2=paint.evaluate('(c)=>c.toDataURL()');page.locator('#r7Career').click();page.get_by_role('button',name='Mevcut eseri değerlendir').first.click();page.wait_for_function("document.querySelector('.career-r7 .cr7-note').textContent.includes('Sipariş tamamlandı')")
 page.get_by_role('button',name='Alet atölyesi').click();card=page.locator('.career-r7 .cr7-card').filter(has_text='İnce usta bizi');card.get_by_role('button',name='Oyun puanıyla al').click();card.get_by_role('button',name='Ayarı kullan').click();page.wait_for_function("document.querySelector('.career-r7 .cr7-note').textContent.includes('kullanıldı')")
 page.locator('#r7Close').click();assert raw2==paint.evaluate('(c)=>c.toDataURL()')
 assert page.locator('[data-tool=swirl]').evaluate("(e)=>e.classList.contains('active')")
 assert page.locator('#radius').input_value()=='3' and page.locator('#force').input_value()=='3'
 actualstate=page.evaluate("localStorage.getItem('EbruAtlas.Blood.R7.career.v1')");page.reload();wait(0);page.locator('#r7Career').click();assert 'Seviye 3' in page.locator('.career-r7 .cr7-card').first.inner_text()
 assert actualstate==page.evaluate("localStorage.getItem('EbruAtlas.Blood.R7.career.v1')")
 # Isolated QA fixture only: simulate attained level 10, never applied to user's profile.
 page.locator('#r7Close').click();page.evaluate("()=>{const k='EbruAtlas.Blood.R7.career.v1',d=JSON.parse(localStorage.getItem(k));d.xp=900;localStorage.setItem(k,JSON.stringify(d))}");page.reload();wait(0);page.locator('#r7Career').click();page.get_by_role('button',name='Sergi ve müzayede').click()
 page.get_by_role('button',name='Sanal teklif:',exact=False).first.click();assert page.get_by_role('button',name='Satıldı (oyun)').first.is_disabled()
 page.screenshot(path='/tmp/r7-career-auction-qa.png')
 assert not errs,errs
 print(json.dumps({'actual_manual_sprays':7,'actual_operations':70,'empty_work_rejected':True,'earned_level':3,'duplicate_no_reward':True,'auction_locked_level10':True,'actual_purchase_and_tool_settings':True,'storage_survives_reload':True,'raw_preserved':True,'auction_level10_test_fixture_sale_once':True,'errors':errs},indent=2))
 b.close()
