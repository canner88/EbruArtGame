"""Actual packed R8 end-to-end parity: prepared material → native automatic plan → mentor → confirmed final lesson → same main pixels."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,hashlib,re,base64
html=Path(os.environ.get('EBRU_HTML','Ebru-Blood-R8.html')).resolve()
out=Path(os.environ.get('EBRU_MATERIAL_OUT','/tmp/ebru-r8-material-qa'));out.mkdir(parents=True,exist_ok=True)
def m(key):return '[data-r7m="'+key+'"]'
def ready(page):page.wait_for_function("!document.querySelector('#save').disabled && document.querySelector('#status').textContent.includes('Blood ile hesaplandı')",timeout=120000)
def step(page):page.wait_for_function("document.querySelector('[data-r7m=status]')?.textContent.startsWith('Adım hazır') && !document.querySelector('[data-r7m=apply]').disabled",timeout=120000)
def image(page):return page.locator('#paint').evaluate("(c)=>c.toDataURL()")
def recipe(page,label):
    page.locator('#recipeOpen').click()
    with page.expect_download() as d:page.locator('#recipeSave').click()
    path=out/(label+'.json');d.value.save_as(path);page.locator('#recipeClose').click()
    return json.loads(path.read_bytes())
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    for case in [
      {'name':'bath-pigment-prepared','prepared':True,'kitre':62,'od':66,'density':72,'observedTiming':False,'breeze':False,'mode':'art','style':'8','theme':'0','seed':'1428'},
      {'name':'observed-wind','kitre':20,'od':85,'density':35,'observedTiming':True,'breeze':True,'mode':'smart','style':'3','theme':'1','seed':'8031'}
    ]:
        page=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(html.as_uri());ready(page)
        if case.get('prepared'):
            # Real R7 preparation workflow, not a patched material state.
            page.locator('#r7Prep').click();page.locator('.r7prep').wait_for()
            r=lambda name:page.locator('.r7prep [data-r7="'+name+'"]')
            tab=lambda n:page.locator('.r7prep [data-r7-tab="'+str(n)+'"]')
            page.locator('[data-r7-bath-preset="80"]').click()
            for _ in range(6):r('bathNext').click()
            tab(1).click();page.locator('[data-r7-profile="rich"]').click()
            r('od').fill(str(case['od']));r('density').fill(str(case['density']))
            for _ in range(4):r('paintNext').click()
            r('apply').click()
            page.wait_for_function("document.querySelector('.r7prep [data-r7=readyLabel]').textContent.includes('uygulandı')")
            page.locator('#r7Close').click()
            page.wait_for_function("!document.querySelector('#r7Dialog').open && !document.querySelector('#r7Body').children.length")
        else:
            page.locator('#materialSettings summary').click()
            for name in ['kitre','od','density']:
                page.locator('#'+name).evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}",str(case[name]))
            page.locator('#observedTiming').set_checked(case['observedTiming'])
            page.locator('#materialSettings summary').click()
        page.locator('#breeze').set_checked(case['breeze'])
        page.locator('#planMode').select_option(case['mode'])
        page.locator('#style').select_option(case['style'])
        page.locator('#theme').select_option(case['theme'])
        page.locator('#seed').fill(case['seed'])
        page.locator('#auto').click();ready(page)
        original=image(page);auto=recipe(page,case['name']+'-auto');print('native auto complete',case['name'],len(auto['actions'])//8,flush=True)
        assert auto['actions'] and all(auto['settings'][k]==case[k] for k in ['kitre','od','density','observedTiming','breeze']),auto['settings']
        page.locator('#r7Mentor').click();step(page);print('mentor initial preview complete',case['name'],flush=True)
        # Advance to actual final operation (the last lesson group), no hidden host shortcuts.
        last=page.locator('.r7m-step').last
        last.click();step(page);print('mentor final preview complete',case['name'],flush=True)
        n,total=map(int,re.search(r'· (\d+)/(\d+) işlem',page.locator(m('progress')).inner_text()).groups())
        assert n==total==len(auto['actions'])//8
        assert image(page)==original
        material_note=page.locator(m('material')).inner_text()
        for k,native in [('kitre','Kitre'),('od','Öd'),('density','Pigment')]:assert f'{native} {case[k]}' in material_note
        if case['breeze']:
            assert 'doğal esinti dahil' in material_note,material_note
            assert auto['actions'][-16]==auto['actions'][-8]==6 and auto['actions'][-9]==auto['actions'][-1]==1.5
        if case['observedTiming']:assert '32 sn bekletmez' in material_note
        page.locator(m('apply')).click();page.locator(m('confirm')).click()
        page.wait_for_function("document.querySelector('[data-r7m=status]')?.textContent.includes('çalışma alanına aktarıldı')",timeout=120000)
        ready(page);print('mentor apply complete',case['name'],flush=True)
        assert image(page)==original,'Main canvas pixel difference'
        assert 'birebir aynı' in page.locator(m('match')).inner_text()
        page.screenshot(path=out/(case['name']+'-mentor.png'))
        page.locator('#r7Close').click()
        page.wait_for_function("!document.querySelector('#r7Dialog').open")
        following=recipe(page,case['name']+'-mentor')
        assert auto==following,'Recipe (including all settings and canonical Float32 actions) not identical'
        assert not errors,errors
        res.append({'case':case['name'],'actions':total,'pixels_sha256':hashlib.sha256(base64.b64decode(original.split(',')[1])).hexdigest(),'recipeActions_exact':True,'settings_exact':True,'mainPixels_exact':True,'previewDoesNotAlterMain':True,'materialLabel':material_note,'errors':errors})
        page.close()
    b.close()
(out/'material-browser-r8.json').write_text(json.dumps(res,ensure_ascii=False,indent=2))
print(json.dumps(res,ensure_ascii=False,indent=2))
