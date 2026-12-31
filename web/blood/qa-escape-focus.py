from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,time
Path('r4evidence').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':1050});errs=[];page.on('pageerror',lambda err:errs.append(str(err)))
 page.goto(Path(os.getenv('EBRU_HTML','Ebru-Blood-R4.html')).resolve().as_uri())
 def wait(n):
  page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')",arg=str(n),timeout=45000);print('settled',n,flush=True)
 wait(0)
 page.locator('#atelierOpen').click();page.wait_for_function("document.querySelector('#atelierStatus').textContent.includes('3B etkileşim')",timeout=45000);print('opened',flush=True)
 page.locator('#atelierTop').click()
 page.locator('[data-atelier-tool=drop]').click();x,y=page.locator('#atelierStage').evaluate("(e)=>[+e.dataset.waterX,+e.dataset.waterY]");print('point',x,y,flush=True)
 page.mouse.click(x,y);wait(1)
 page.locator('[data-atelier-tool=swirl]').click();page.locator('#atelierTop').click();x,y=page.locator('#atelierStage').evaluate("(e)=>[+e.dataset.waterX,+e.dataset.waterY]");page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+100,y+30,steps=4);print('drag',page.locator('#status').inner_text(),flush=True)
 page.keyboard.press('Escape');page.mouse.up();print('closed?',not page.locator('#atelierDialog').is_visible(),flush=True);wait(1)
 page.locator('[data-tool=drop]').click();page.locator('#paint').click(position={'x':380,'y':250});print('clicked2d',flush=True);wait(2)
 assert not errs,errs
 Path('r4evidence/escape-focus-qa.json').write_text(json.dumps({'actual_3d_draw':True,'escape_rollback':True,'resumed_2d':True,'errors':errs},indent=2));b.close()
