from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,struct
out=Path('r7evidence');out.mkdir(exist_ok=True)
html=Path(os.getenv('EBRU_HTML','../Ebru-R7-source/web/blood/Ebru-Blood-R7.html')).resolve()
f=lambda v:struct.unpack('<f',struct.pack('<f',v))[0]
recipe={'format':'Ebru-Blood-Recipe','version':2,'aspect':1.5,'actions':[f(v) for v in [
0,.43,.35,.17,0x123a77,0,0,0,0,.79,.64,.11,0xc74c41,0,0,0,4,.57,.47,.30,0,.11,-.06,0,0,1.10,.75,.08,0xd6b16f,0,0,0]],'settings':{'theme':1,'seed':42,'planMode':'art','kitre':44}}
fixture=out/'r7-main-fixture.json';fixture.write_text(json.dumps(recipe))
inject='''(()=>{const post=Worker.prototype.postMessage;let corrupt=0;window.__failNextNativeTile=()=>{corrupt=1;};window.__nativeFaults=()=>window.__nativeFaultCount||0;Worker.prototype.postMessage=function(data,transfer){if(corrupt&&data?.id&&data.actions&&data.width>=600&&!data.coverage&&!data.print){corrupt--;window.__nativeFaultCount=(window.__nativeFaultCount||0)+1;const a=new Float32Array(data.actions.length+8);a.set(data.actions);a.set([13,.4,.4,.1199996,.5,.1,0,.25],data.actions.length);return post.call(this,{...data,actions:a},[a.buffer]);}return post.apply(this,arguments);};})();'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1366,'height':900},accept_downloads=True);errors=[];page.add_init_script(inject);page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(html.as_uri())
 reference=b.new_page(viewport={'width':400,'height':300});reference.goto(Path('timeline-harness.html').resolve().as_uri());reference.wait_for_function('window.h?.ready')
 def direct(recipe,n,dimensions):return reference.evaluate('({r,n,w,h})=>window.h.native(r,n,w,h)',{'r':recipe,'n':n,'w':dimensions[0],'h':dimensions[1]})
 def wait_main(n):page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')&&!document.querySelector('#save').disabled",arg=n,timeout=90000)
 def main():return page.locator('#paint').evaluate('(c)=>c.toDataURL()')
 def timeline():return page.locator('#r7TimeCanvas').evaluate('(c)=>c.toDataURL()')
 def dims(sel):return page.locator(sel).evaluate('(c)=>[c.width,c.height]')
 def settled(n):page.wait_for_function("(n)=>{const t=document.querySelector('.rt-timeline');return t?.dataset.pending==='false'&&+t.dataset.shown===n}",arg=n,timeout=90000)
 def call(id):page.locator('#'+id).click()
 def open_timeline():
  btn=page.locator('#r7Timeline,#timelineOpen')
  if btn.count():btn.click()
  else:page.get_by_role('button',name='Zaman çizelgesi').click()
 def dump(name):
  call('recipeOpen')
  with page.expect_download() as d:call('recipeSave')
  path=out/(name+'.json');d.value.save_as(path);call('recipeClose');return json.loads(path.read_text())
 wait_main(0);call('recipeOpen');page.locator('#recipeFile').set_input_files(str(fixture));wait_main(4);call('recipeClose');original=main();orig_recipe=dump('r7-original')
 open_timeline();settled(4);preview_dims=dims('#r7TimeCanvas');same_resolution=preview_dims==dims('#paint')
 assert timeline()==direct(orig_recipe,4,preview_dims);assert original==direct(orig_recipe,4,dims('#paint'))
 if same_resolution:assert timeline()==original
 # Scrub and play real frames; original main image untouched.
 call('r7TimeFirst');settled(0);assert main()==original and timeline()==direct(orig_recipe,0,preview_dims)
 call('r7TimeNext');settled(1);assert main()==original and timeline()==direct(orig_recipe,1,preview_dims)
 call('r7TimeNext');settled(2);assert main()==original and timeline()==direct(orig_recipe,2,preview_dims)
 # simple edit tested as draft then cancel
 page.locator('#r7TimeOps').select_option('0');settled(1);page.locator('#r7TimeRadius').fill('0.22');page.locator('#r7TimeColor').fill('#a32662');call('r7TimeEdit');settled(4)
 assert not page.locator('#r7TimeApply').is_disabled() and main()==original
 call('r7TimeCancel');page.wait_for_function("!document.querySelector('.rt-timeline')");assert main()==original;assert dump('r7-after-cancel')['actions']==orig_recipe['actions']
 # open again, edit and reorder to make candidate; induce real native failure on apply.
 open_timeline();settled(4);page.locator('#r7TimeOps').select_option('0');settled(1);page.locator('#r7TimeRadius').fill('0.22');page.locator('#r7TimeColor').fill('#a32662');call('r7TimeEdit');settled(4);call('r7TimeDown');settled(4)
 expected=orig_recipe['actions'][:];expected[3]=f(.22);expected[4]=0xa32662;expected[:16]=expected[8:16]+expected[:8]
 candidate={**orig_recipe,'actions':expected};proof_img=timeline();assert proof_img==direct(candidate,4,preview_dims);page.screenshot(path=str(out/'r7-main-timeline.png'))
 page.evaluate('__failNextNativeTile()');call('r7TimeApply');page.wait_for_function("document.querySelector('#r7TimeStatus')?.textContent.includes('Uygulanamadı')",timeout=90000)
 assert main()==original and page.evaluate('__nativeFaults()')==1 and not page.locator('#r7TimeApply').is_disabled()
 # Retry explicit Apply should use verified recipe, close modal and transactionally update real history.
 call('r7TimeApply');page.wait_for_function("!document.querySelector('.rt-timeline')",timeout=90000);wait_main(4);after=main();assert after!=original
 assert after==direct(candidate,4,dims('#paint'))
 if same_resolution:assert after==proof_img
 assert dump('r7-applied')['actions']==expected
 call('undo');wait_main(4);assert main()==original
 call('redo');wait_main(4);assert main()==after
 # Cancel an in-flight seek, then use the main editor.
 open_timeline();settled(4);call('r7TimeFirst');call('r7TimeCancel');page.wait_for_function("!document.querySelector('.rt-timeline')");assert main()==after
 assert not errors,errors
 result={'real_main_snapshot_preserved_during_scrub_edit_cancel':True,'native_failed_apply_rollback_exact':True,'native_apply_recipe_exact':True,'preview_direct_native_pixels_exact':True,'main_direct_native_pixels_exact':True,'preview_pixels':preview_dims,'undo_redo_main_exact':True,'cancel_pending_seek_safe':True,'errors':errors}
 (out/'timeline-r7-integration-qa.json').write_text(json.dumps(result,indent=2));print('R7 MAIN integration PASS',result,flush=True)
 reference.close();b.close()
