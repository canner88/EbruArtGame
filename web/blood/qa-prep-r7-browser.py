"""Actual integrated R7 preparation -> native drop -> paper transfer.
Set EBRU_R7_HTML and CHROMIUM_PATH. No fake host or pixel generator.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
from time import perf_counter
import hashlib,json,os,tempfile
path=Path(os.getenv('EBRU_R7_HTML','../Ebru-R7-source/web/blood/Ebru-Blood-R7.html')).resolve()
out=Path(os.getenv('EBRU_PREP_QA_DIR','prep-r7-evidence'));out.mkdir(exist_ok=True)
actions=[0,.43,.55,.2,0x123456,0,0,0,0,.77,.48,.13,0xcda05a,0,0,0,0,1.03,.65,.17,0xeee4cc,0,0,0]
recipe={'format':'Ebru-Blood-Recipe','version':2,'aspect':1.5,'actions':actions,'settings':{'seed':1428,'kitre':50,'od':50,'density':50,'paper':0,'customColor':'#153f50','customActive':False,'theme':0,'colorIndex':0,'observedTiming':False,'paperMirror':False,'paperAbsorb':False,'tool':'drop','radius':8}}
with tempfile.TemporaryDirectory() as d,sync_playwright() as p:
    f=Path(d)/'input.json';f.write_text(json.dumps(recipe));b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
    errs=[];page.on('pageerror',lambda err:errs.append(str(err)))
    page.goto(path.as_uri())
    page.wait_for_function("document.querySelector('#status').textContent.includes('0 hareket · Blood') && !document.querySelector('#save').disabled",timeout=30000)
    page.locator('#recipeOpen').click();page.locator('#recipeFile').set_input_files(str(f))
    page.wait_for_function("document.querySelector('#status').textContent.includes('3 hareket · Blood') && !document.querySelector('#save').disabled",timeout=120000)
    page.locator('#recipeClose').click()
    canvas=lambda:page.locator('#paint').evaluate('(c)=>c.toDataURL()')
    source=canvas();page.locator('#r7Prep').click();page.locator('.r7prep').wait_for()
    r=lambda name:page.locator('.r7prep [data-r7="'+name+'"]')
    tab=lambda n:page.locator('.r7prep [data-r7-tab="'+str(n)+'"]')
    assert r('apply').is_disabled()
    r('grams').fill('0');assert r('bathNext').is_disabled();assert '3,5–14' in r('bathWarning').inner_text()
    page.locator('[data-r7-bath-preset="80"]').click();assert r('consistency').inner_text()=='62 / 100'
    for _ in range(6):r('bathNext').click()
    assert r('bathNext').is_disabled();assert tab(0).get_attribute('data-ready')=='true'
    page.screenshot(path=str(out/'r7-bath.png'))
    tab(1).click();r('pickA').select_option('#b94738');r('pickB').select_option('#cda05a');r('mix').fill('35')
    page.locator('[data-r7-profile="rich"]').click();r('od').fill('66');r('density').fill('72')
    assert r('mixColor').inner_text()=='#C05E42'
    assert 'Blood modeli' in r('metrics').inner_text(),r('metrics').inner_text()
    for _ in range(4):r('paintNext').click()
    assert tab(1).get_attribute('data-ready')=='true';assert not r('apply').is_disabled()
    page.screenshot(path=str(out/'r7-pigments.png'))
    tab(2).click();page.locator('[data-r7-paper="4"]').click();r('absorb').check();r('mirror').check()
    r('apply').click();page.wait_for_function("document.querySelector('.r7prep [data-r7=readyLabel]').textContent.includes('uygulandı')")
    assert r('apply').is_disabled();r('paperNext').click();page.wait_for_function("document.querySelector('.r7prep [data-r7=paperView]').dataset.paperStage==='1'",timeout=120000)
    for expected in (2,3,4,5):
        r('paperNext').click();assert r('paperView').get_attribute('data-paper-stage')==str(expected)
    paper=r('paperCanvas').evaluate('(c)=>c.toDataURL()');assert r('paperNext').is_disabled()
    page.screenshot(path=str(out/'r7-paper.png'))
    r('close').click();assert not page.locator('#r7Dialog').is_visible();assert canvas()==source
    vals={key:page.locator('#'+key).input_value() for key in ['kitre','od','density','customColor','paperType']}
    assert vals=={'kitre':'62','od':'66','density':'72','customColor':'#c05e42','paperType':'4'},vals
    assert page.locator('#paperAbsorb').is_checked() and page.locator('#paperMirror').is_checked()
    assert not page.locator('#observedTiming').is_checked()
    # Prepared print equals normal application print and source canvas still exact.
    page.locator('#paperOpen').click();page.wait_for_function("!document.querySelector('#paperSave').disabled",timeout=120000)
    assert page.locator('#paperCanvas').evaluate('(c)=>c.toDataURL()')==paper
    page.keyboard.press('Escape');assert canvas()==source
    # A genuine new drop consumes mixed color and native radius/time factors.
    page.locator('[data-tool=drop]').click()
    box=page.locator('#paint').bounding_box();t=perf_counter();page.locator('#paint').click(position={'x':box['width']*.45,'y':box['height']*.46})
    page.wait_for_function("document.querySelector('#status').textContent.includes('4 hareket · Blood') && !document.querySelector('#save').disabled",timeout=120000)
    duration=perf_counter()-t
    page.locator('#recipeOpen').click()
    with page.expect_download() as dl:page.locator('#recipeSave').click()
    file=Path(d)/'output.json';dl.value.save_as(file);result=json.loads(file.read_text())
    assert result['actions'][:24]==[float(x) if isinstance(x,int) else x for x in result['actions'][:24]] # finite
    for a,b0 in zip(result['actions'][:24],actions):assert abs(a-b0)<.000001
    op=result['actions'][24:];assert op[0]==0 and op[4]==0xc05e42
    expected=.08*(.76+.48*.66)/(.85+.30*.62)/(.90+.20*.72)
    expectedTime=3.1*(.65+.70*.62)*(.86+.28*.72)/(.80+.40*.66)
    assert abs(op[3]-expected)<1e-6,(op[3],expected)
    assert duration>=expectedTime-.25,(duration,expectedTime)
    page.locator('#recipeClose').click()
    # Cancellation: start a real preview, immediately close outer dialog,
    # reopen and check no stale module or broken workers.
    page.locator('#r7Prep').click();tab(2).click();r('paperNext').click();page.locator('#r7Close').click();assert not page.locator('#r7Dialog').is_visible()
    page.locator('#r7Prep').click();tab(2).click();r('paperNext').click();page.wait_for_function("document.querySelector('.r7prep [data-r7=paperView]').dataset.paperStage==='1'",timeout=120000)
    assert r('paperCanvas').evaluate('(c)=>c.width')>1
    page.locator('#r7Close').click()
    # 390 and 320 px: actual shared dialog and module respect internal width.
    mobile=[]
    for width in (390,320):
        page.set_viewport_size({'width':width,'height':820});page.locator('#r7Prep').click()
        for i in (0,1,2):
            tab(i).click()
            info=page.evaluate("()=>[document.documentElement.scrollWidth,innerWidth,document.querySelector('.r7prep').scrollWidth,document.querySelector('.r7prep').clientWidth,document.querySelector('#r7Dialog').scrollWidth,document.querySelector('#r7Dialog').clientWidth]")
            assert info[0]<=info[1]+1 and info[2]<=info[3]+1 and info[4]<=info[5]+2,(width,i,info)
            mobile.append([width,i,info])
        page.locator('#r7Close').click()
    assert not errs,errs;b.close()
report={'actualIntegratedFileSHA256':hashlib.sha256(path.read_bytes()).hexdigest(),'sourceCanvasUnchangedAfterApply':True,'settings':vals,'nativeDrop':op,'expectedRadius':expected,'measuredSeconds':duration,'expectedModelSeconds':expectedTime,'paperPreviewEqualsMain':True,'paperStages':[1,2,3,4,5],'closeDuringPreviewRecovered':True,'mobile':mobile,'errors':errs}
(out/'prep-browser-qa.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
