"""Real file:// browser worker comparison, same R5/R6 recipe and old UI.
Run EBRU_R5_HTML=... EBRU_R6_HTML=... CHROMIUM_PATH=... python qa-r6-cache-browser.py."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from statistics import median
import hashlib,json,os,tempfile
r5=Path(os.environ.get('EBRU_R5_HTML','../Ebru-R5-delivery/Ebru-Blood-R5.html')).resolve()
r6=Path(os.environ.get('EBRU_R6_HTML','Ebru-Blood-R6-physics.html')).resolve()
# 9:16 tray actual 12 distinct time-evolved pulses (all legal in narrow tray).
aspect=9/16
base=[0,.26,.33,.14,0x123456,0,0,0,0,.30,.53,.13,0xabc123,0,0,0,0,.36,.72,.12,0xeee4cc,0,0,0]
events=[]
for i in range(12):
    events += [13,.10+(i%4)*.12,.24+(i//4)*.26,.21+(i%3)*.04,.25+(i%4)*.16,-.32 if i%2 else .37,.12+(i%3)*.06,.25]
recipe={'format':'Ebru-Blood-Recipe','version':2,'aspect':aspect,'actions':base+events,'settings':{}}
with tempfile.TemporaryDirectory() as d, sync_playwright() as p:
    f=Path(d)/'recipe.json';f.write_text(json.dumps(recipe))
    updated=Path(d)/'updated.json';changed={**recipe,'actions':(base+events)[:-1]+[.12]};updated.write_text(json.dumps(changed))
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    stats={}
    for name,path in [('R5',r5),('R6',r6)]:
        page=b.new_page(viewport={'width':1440,'height':1050},accept_downloads=True)
        errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto(path.as_uri())
        page.wait_for_function("document.querySelector('#status').textContent.includes('0 hareket · Blood') && !document.querySelector('#save').disabled")
        page.locator('#recipeOpen').click()
        def import_recipe(file):
            page.evaluate("""()=>{window.__bench?.observer.disconnect();const target=document.getElementById('status');
            const x={start:0,done:0};x.observer=new MutationObserver(()=>{const s=target.textContent;
            if(s.includes('Film hesaplanıyor')&&!x.start)x.start=performance.now();
            if(x.start&&s.includes('15 hareket · Blood')){x.done=performance.now();x.observer.disconnect()}});
            x.observer.observe(target,{childList:true,characterData:true,subtree:true});window.__bench=x;}""")
            page.locator('#recipeFile').set_input_files(str(file))
            page.wait_for_function("window.__bench.done>0",timeout=120000)
            return page.evaluate("window.__bench.done-window.__bench.start")
        cold=import_recipe(f)
        canvas=page.locator('#paint').evaluate('(c)=>c.toDataURL()')
        warm=[import_recipe(f) for _ in range(3)]
        assert page.locator('#paint').evaluate('(c)=>c.toDataURL()')==canvas
        changed_time=import_recipe(updated)
        changed_canvas=page.locator('#paint').evaluate('(c)=>c.toDataURL()')
        assert changed_canvas!=canvas
        page.locator('#recipeClose').click()
        # Existing user-facing undo reduces to exact previous recipe.
        page.locator('#undo').click();page.wait_for_function("!document.querySelector('#save').disabled && document.querySelector('#status').textContent.includes('15 hareket · Blood')",timeout=120000)
        assert page.locator('#paint').evaluate('(c)=>c.toDataURL()')==canvas
        # Paper on/off must not modify underlying artwork. Browser UI calls
        # its actual native print path on the worker. Compare produced pixels.
        page.locator('#paperOpen').click()
        page.wait_for_function("!document.querySelector('#paperSave').disabled",timeout=120000)
        paper=page.locator('#paperCanvas').evaluate('(c)=>c.toDataURL()')
        page.keyboard.press('Escape')
        assert page.locator('#paint').evaluate('(c)=>c.toDataURL()')==canvas
        assert not errors,errors
        stats[name]={'coldMs':cold,'warmMs':warm,'warmMedianMs':median(warm),'elapsedEditMs':changed_time,'canvasHash':hashlib.sha256(canvas.encode()).hexdigest(),'paperHash':hashlib.sha256(paper.encode()).hexdigest(),'errors':errors}
        page.close()
    b.close()
assert stats['R5']['canvasHash']==stats['R6']['canvasHash'],'canvas differs'
assert stats['R5']['paperHash']==stats['R6']['paperHash'],'paper differs'
stats['warmImprovementPercent']=100*(1-stats['R6']['warmMedianMs']/stats['R5']['warmMedianMs'])
assert stats['warmImprovementPercent']>=50,stats
print(json.dumps(stats,indent=2))
out=os.environ.get('EBRU_BROWSER_JSON')
if out:Path(out).write_text(json.dumps(stats,indent=2)+'\n')
