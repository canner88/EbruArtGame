from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, hashlib, base64, re, time

target=Path(os.environ.get('EBRU_HTML','../Ebru-R7-source/web/blood/Ebru-Blood-R7.html')).resolve()
out=Path(os.environ.get('EBRU_MENTOR_EVIDENCE','evidence'));out.mkdir(exist_ok=True,parents=True)
def role(key):return '[data-r7m="'+key+'"]'
def wait_main(page,count=None):
    page.wait_for_function("""(n)=>{const s=document.querySelector('#status').textContent;return s.includes(' · Blood ile hesaplandı')&&(n===null||s.startsWith(n+' hareket'))&&!document.querySelector('#save').disabled}""",arg=count,timeout=120000)
def wait_step(page):
    page.wait_for_function("""()=>document.querySelector('[data-r7m="status"]')?.textContent.startsWith('Adım hazır')&&!document.querySelector('[data-r7m="apply"]').disabled""",timeout=120000)
def main_image(page):return page.locator('#paint').evaluate('(c)=>c.toDataURL()')
def recipe(page,path):
    page.locator('#recipeOpen').click()
    with page.expect_download() as d:page.locator('#recipeSave').click()
    d.value.save_as(str(out/path));page.locator('#recipeClose').click()
    return json.loads((out/path).read_text())
def raw_canvas(page,sel):
    result=page.locator(sel).evaluate("""c=>{const b=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return {width:c.width,height:c.height,pixels:btoa(s)}}""")
    return result['width'],result['height'],base64.b64decode(result['pixels'])
errors=[];checks={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1440,'height':1050},accept_downloads=True);page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(target.as_uri());wait_main(page,0)
    page.locator('#paint').click(position={'x':200,'y':180});wait_main(page,1)
    original=main_image(page);original_recipe=recipe(page,'mentor-original.json')
    page.locator('#r7Mentor').click();wait_step(page)
    assert '1/512 işlem' in page.locator(role('stats')).inner_text()
    assert main_image(page)==original
    page.locator(role('style')).select_option('8')
    page.locator(role('seed')).fill('1428');page.locator(role('seed')).blur()
    page.locator(role('mode')).select_option('art')
    page.locator(role('prepare')).click();wait_step(page)
    assert 'Lale' in page.locator(role('lessonTitle')).inner_text()
    p1=raw_canvas(page,role('canvas'))
    assert main_image(page)==original
    page.locator(role('next')).click();wait_step(page)
    p2=raw_canvas(page,role('canvas'));assert p1!=p2
    assert main_image(page)==original
    progress=page.locator(role('progress')).inner_text()
    n,total=map(int,re.search(r'· (\d+)/(\d+) işlem',progress).groups())
    assert 0<n<total<=512
    (out/'mentor-preview.rgba').write_bytes(p2[2])
    page.screenshot(path=str(out/'mentor-desktop.png'))
    checks['actualNewStepChangesPreviewNotMain']=True
    checks['progress']={'actions':n,'target':total,'width':p2[0],'height':p2[1],'sha256':hashlib.sha256(p2[2]).hexdigest()}
    page.locator(role('apply')).click();assert page.locator(role('confirmation')).is_visible();assert main_image(page)==original
    page.locator(role('cancel')).click();assert not page.locator(role('confirmation')).is_visible();assert main_image(page)==original
    checks['twoStepCancelRetainsMain']=True
    page.locator(role('apply')).click();page.locator(role('confirm')).click()
    page.wait_for_function("""()=>document.querySelector('[data-r7m="status"]')?.textContent.includes('çalışma alanına aktarıldı')""",timeout=120000)
    wait_main(page,n);assert main_image(page)!=original
    assert f'{n}/512 işlem' in page.locator(role('stats')).inner_text()
    assert 'birebir' in page.locator(role('match')).inner_text()
    page.locator(role('close')).click()
    page.wait_for_function("!document.querySelector('#r7Dialog').open")
    applied=recipe(page,'mentor-applied-prefix.json')
    assert len(applied['actions'])==n*8 and applied['settings']['style']==8 and applied['settings']['seed']==1428
    checks['explicitAppliedPrefix']=True
    page.locator('#undo').click();wait_main(page,1)
    assert main_image(page)==original
    undo=recipe(page,'mentor-undo.json');assert undo==original_recipe
    checks['undoRestoresExactArtworkAndRecipe']=True
    page.locator('#r7Mentor').click()
    page.keyboard.press('Escape');page.wait_for_function("!document.querySelector('#r7Dialog').open",timeout=10000)
    wait_main(page,1);assert main_image(page)==original
    checks['escapePreventsUnexpectedOverwrite']=True
    page.locator('#r7Mentor').click();wait_step(page);page.locator(role('close')).click()
    assert main_image(page)==original
    checks['reopenAfterCancel']=True
    # A second viewport proves the interface remains usable on narrow screens.
    for width in [390,320]:
        mobile=b.new_page(viewport={'width':width,'height':844});mobile.on('pageerror',lambda e:errors.append(str(e)))
        mobile.goto(target.as_uri());wait_main(mobile,0);mobile.locator('#r7Mentor').click();wait_step(mobile)
        result=mobile.locator('#r7Body').evaluate("""el=>({w:el.clientWidth,scroll:el.scrollWidth,dlg:el.closest('dialog').clientWidth,dlgScroll:el.closest('dialog').scrollWidth})""")
        assert result['scroll']<=result['w']+2 and result['dlgScroll']<=result['dlg']+2,result
        mobile.screenshot(path=str(out/f'mentor-mobile-{width}.png'))
        mobile.locator(role('close')).click();assert not mobile.locator('#r7Dialog').is_visible();mobile.close()
        checks[f'mobile{width}NoHorizontalOverflow']=result
    assert not errors,errors
    b.close()
checks['pageErrors']=errors
(out/'mentor-browser-qa.json').write_text(json.dumps(checks,indent=2))
print(json.dumps(checks,ensure_ascii=False))
