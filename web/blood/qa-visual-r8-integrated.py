from pathlib import Path
from playwright.sync_api import sync_playwright
import os,time,json,hashlib
out=Path(os.environ.get('EBRU_VISUAL_R8_OUT','r8evidence/visual-final')).resolve();out.mkdir(parents=True,exist_ok=True)
html=Path(os.environ.get('EBRU_R8_HTML','Ebru-Blood-R8.html')).resolve()
sha=hashlib.sha256(html.read_bytes()).hexdigest()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1024,'height':768});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.goto(html.as_uri());page.wait_for_function("document.querySelector('#status').textContent.startsWith('0 hareket · Blood')",timeout=120000)
 page.locator('#style').select_option('8');page.locator('#seed').fill('1428');page.locator('#auto').click();page.wait_for_function("!document.querySelector('#save').disabled&&/^[1-9][0-9]* hareket · Blood/.test(document.querySelector('#status').textContent)",timeout=240000)
 before=page.locator('#paint').evaluate('(c)=>c.toDataURL()');n=int(page.locator('#status').inner_text().split()[0]);print('candidate native',n,flush=True)
 t=time.monotonic();page.locator('#atelierOpen').click();page.wait_for_function("document.querySelector('#atelierStatus').textContent.includes('3B etkileşim')||document.querySelector('#atelierStatus').textContent.includes('açılamadı')",timeout=120000)
 status=page.locator('#atelierStatus').inner_text();assert '3B etkileşim' in status,status
 secs=round(time.monotonic()-t,2);page.screenshot(path=out/'R8-integrated-atelier.png',timeout=120000,clip=page.locator('#atelierStage').bounding_box(timeout=120000),animations='disabled')
 page.locator('#atelierTop').click();page.screenshot(path=out/'R8-integrated-top.png',timeout=120000,clip=page.locator('#atelierStage').bounding_box(timeout=120000),animations='disabled')
 page.locator('#atelierClose').click();after=page.locator('#paint').evaluate('(c)=>c.toDataURL()');assert before==after and not errors,errors
 report={'integrated_html_sha256':sha,'native_operations':n,'painted_3d_open_seconds':secs,'raw_exact_unchanged':True,'raw_sha256':hashlib.sha256(before.encode()).hexdigest(),'errors':errors}
 (out/'qa.json').write_text(json.dumps(report,indent=2));print(report,flush=True);b.close()
