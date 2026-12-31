"""Real R6 worker termination/cancellation test with 12 cold pulses."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,tempfile
path=Path(os.getenv('EBRU_R6_HTML','Ebru-Blood-R6-physics.html')).resolve()
a=9/16;base=[0,.26,.33,.14,0x123456,0,0,0,0,.30,.53,.13,0xabc123,0,0,0,0,.36,.72,.12,0xeee4cc,0,0,0]
events=[]
for i in range(12):
    events += [13,.10+(i%4)*.12,.24+(i//4)*.26,.21+(i%3)*.04,.25+(i%4)*.16,-.32 if i%2 else .37,.12+(i%3)*.06,.25]
recipe={'format':'Ebru-Blood-Recipe','version':2,'aspect':a,'actions':base+events,'settings':{}}
with tempfile.TemporaryDirectory() as d,sync_playwright() as p:
    f=Path(d)/'recipe.json';f.write_text(json.dumps(recipe))
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':1440,'height':1050},accept_downloads=True)
    errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
    downloads=[];page.on('download',lambda ev:downloads.append(ev.suggested_filename))
    page.goto(path.as_uri())
    page.wait_for_function("document.querySelector('#status').textContent.includes('0 hareket · Blood') && !document.querySelector('#save').disabled")
    page.locator('#recipeOpen').click();page.locator('#recipeFile').set_input_files(str(f))
    page.wait_for_function("document.querySelector('#status').textContent.includes('Film hesaplanıyor')",timeout=10000)
    # Escape closes the recipe modal; Clear then terminates active render workers.
    page.keyboard.press('Escape');page.locator('#clear').click()
    page.wait_for_function("document.querySelector('#status').textContent.includes('0 hareket · Blood') && !document.querySelector('#save').disabled",timeout=120000)
    blank=page.locator('#paint').evaluate('(c)=>c.toDataURL()')
    assert page.locator('#paint').evaluate("(c)=>Array.from(c.getContext('2d').getImageData(c.width>>1,c.height>>1,1,1).data)")[:3]==[238,228,204]
    page.wait_for_timeout(1500);assert page.locator('#paint').evaluate('(c)=>c.toDataURL()')==blank
    page.locator('#recipeOpen').click();page.locator('#recipeFile').set_input_files(str(f))
    page.wait_for_function("document.querySelector('#status').textContent.includes('15 hareket · Blood') && !document.querySelector('#save').disabled",timeout=120000)
    page.locator('#recipeClose').click();art=page.locator('#paint').evaluate('(c)=>c.toDataURL()');assert art!=blank
    page.locator('#paperOpen').click();page.wait_for_function("!document.querySelector('#paperSave').disabled",timeout=120000)
    preview=page.locator('#paperCanvas').evaluate('(c)=>c.toDataURL()')
    page.locator('#paperSave').click();page.wait_for_function("document.querySelector('#paperStatus').textContent.includes('Yüksek çözünürlüklü')",timeout=10000)
    page.keyboard.press('Escape');assert not page.locator('#paperDialog').is_visible()
    page.wait_for_timeout(1200);assert not downloads
    # Reopen after worker cancellation: exact print recreated, source unchanged.
    page.locator('#paperOpen').click();page.wait_for_function("!document.querySelector('#paperSave').disabled",timeout=120000)
    assert page.locator('#paperCanvas').evaluate('(c)=>c.toDataURL()')==preview
    page.keyboard.press('Escape');assert page.locator('#paint').evaluate('(c)=>c.toDataURL()')==art
    assert not errors,errors
    b.close()
result={'fileURL':True,'coldRecipeCanceled':True,'clearNoStaleResult':True,'recipeRecovery':True,'paperExportCanceledNoDownload':True,'paperRecoveredExact':True,'sourceCanvasUnchanged':True,'pageErrors':[]}
print(json.dumps(result,indent=2))
if os.getenv('EBRU_CANCEL_JSON'):Path(os.environ['EBRU_CANCEL_JSON']).write_text(json.dumps(result,indent=2)+'\n')
