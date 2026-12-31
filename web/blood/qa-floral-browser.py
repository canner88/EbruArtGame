from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import os,json
out=Path('r4evidence');out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':1050},accept_downloads=True);err=[];page.on('pageerror',lambda e:err.append(str(e)))
 page.goto(Path(os.getenv('EBRU_HTML','Ebru-Blood-R4.html')).resolve().as_uri())
 def ready():page.wait_for_function("document.querySelector('#status').textContent.includes(' · Blood ile hesaplandı') && !document.querySelector('#save').disabled",timeout=180000)
 def raw():return page.locator('#paint').evaluate("(c)=>c.toDataURL()")
 ready()
 assert page.locator('#style option').count()==11
 page.locator('#style').select_option('8');page.locator('#auto').click();ready()
 n=int(page.locator('#status').inner_text().split()[0]);assert n>=300,n
 before=raw();page.screenshot(path=str(out/'floral-lale-studio.png'))
 page.locator('#recipeOpen').click()
 with page.expect_download() as d:page.locator('#recipeSave').click()
 f=out/'floral-qa-recipe.json';d.value.save_as(f)
 recipe=json.loads(f.read_text());assert len(recipe['actions'])//8==n
 assert set(recipe['actions'][::8])=={0,4,7,8}
 page.locator('#recipeClose').click();page.locator('#clear').click();ready()
 page.locator('#recipeOpen').click();page.locator('#recipeFile').set_input_files(str(f));ready()
 assert before==raw();page.locator('#recipeClose').click()
 page.locator('#paperOpen').click();page.wait_for_function("!document.querySelector('#paperSave').disabled",timeout=150000)
 page.locator('#paperType').select_option('2');page.screenshot(path=str(out/'floral-lale-paper.png'));page.locator('#paperClose').click();assert before==raw()
 page.locator('#atelierOpen').click();page.wait_for_function("document.querySelector('#atelierStatus').textContent.includes('3B etkileşim')",timeout=150000)
 page.screenshot(path=str(out/'floral-lale-atelier.png'));page.locator('#atelierTop').click();page.screenshot(path=str(out/'floral-lale-top.png'));page.locator('#atelierClose').click();assert before==raw()
 assert not err,err
 (out/'floral-browser-qa.json').write_text(json.dumps({'styleCount':11,'autoLaleActions':n,'recipeRoundTripExact':True,'paperPreview':True,'atelierTopPerspective':True,'rawUnchanged':True,'errors':err},indent=2))
 b.close()
