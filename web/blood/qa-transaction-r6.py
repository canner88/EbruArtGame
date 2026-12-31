from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,time,hashlib,struct
OUT=Path('r6evidence');OUT.mkdir(exist_ok=True)
BASE=Path(os.getenv('EBRU_R5_HTML','../Ebru-R5-delivery/Ebru-Blood-R5.html')).resolve()
R6=Path(os.getenv('EBRU_HTML','Ebru-Blood-R6.html')).resolve()
def f32(x):return struct.unpack('<f',struct.pack('<f',x))[0]
def rec(a,aspect=1.5,settings=None):
 return {'format':'Ebru-Blood-Recipe','version':2,'aspect':aspect,'actions':a,'settings':settings or {}}
one=[0,.45,.41,.12,0x123f80,0,0,0];two=one+[0,.82,.6,.09,0xd94732,0,0,0]
bad=two+[13,.48,.4,.1199996,.5,.2,0,.25]
fixture={'one':rec(one),'two':rec(two),'bad':rec(bad),'validNew':rec([0,.3,.5,.1,0x779933,0,0,0],.5625,{'seed':8342,'theme':2,'kitre':95,'liner':'copper','customColor':'#225533','customActive':True,'planMode':'classic'}),'boundary':rec(one+[13,.5,.5,.12,.5,.0,0,.25]),'edge':rec(one+[13,f32(16/9),1,f32(.12),.5,f32(.55),0,0],16/9), 'edgeBad':rec(one+[13,16/9+.0000007,1,.12,.5,0,0,0],16/9+.0000008)}
for k,v in fixture.items():(OUT/(k+'.json')).write_text(json.dumps(v))
inject='''(()=>{const post=Worker.prototype.postMessage;let corrupt=0;window.__failNextNativeTile=()=>{corrupt=1;};window.__nativeFaults=()=>window.__nativeFaultCount||0;Worker.prototype.postMessage=function(data,transfer){if(corrupt&&data?.id&&data.actions&&data.width>=600&&!data.coverage&&!data.print){corrupt--;window.__nativeFaultCount=(window.__nativeFaultCount||0)+1;const a=new Float32Array(data.actions.length+8);a.set(data.actions);a.set([13,.4,.4,.1199996,.5,.1,0,.25],data.actions.length);return post.call(this,{...data,actions:a},[a.buffer]);}return post.apply(this,arguments);};})();'''
# Native fault injection changes actual worker payload, never its result.
# Bad radius passes JS transport but real Blood prepare rejects. No production hook.
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 errors=[]
 def pg(url,inj=False):
  g=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
  if inj:g.add_init_script(inject)
  g.on('pageerror',lambda e:errors.append(str(e)));g.goto(url.as_uri());wait(g,0);return g
 def wait(g,n):
  g.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')&&!document.querySelector('#save').disabled",arg=n,timeout=90000)
 def im(g):return g.locator('#paint').evaluate('(c)=>c.toDataURL()')
 def dims(g):return g.locator('#paint').evaluate('(c)=>[c.width,c.height]')
 def load(g,k,n=None):
  if not g.locator('#recipeDialog').is_visible():g.locator('#recipeOpen').click()
  g.locator('#recipeFile').set_input_files(str(OUT/(k+'.json')))
  if n is not None:wait(g,n);g.locator('#recipeClose').click()
 def dump(g,name):
  if not g.locator('#recipeDialog').is_visible():g.locator('#recipeOpen').click()
  with g.expect_download(timeout=20000) as d:g.locator('#recipeSave').click()
  path=OUT/(name+'.json');d.value.save_as(path);return json.loads(path.read_text())
 def exported_png_hash(g,name):
  with g.expect_download(timeout=60000) as d:g.locator('#save').click()
  path=OUT/(name+'.png');d.value.save_as(path);return hashlib.sha256(path.read_bytes()).hexdigest()
 def preserved(g,old,record,msg,dimension):
  g.wait_for_function("document.querySelector('#recipeMessage').textContent.includes('mevcut desen korunuyor')",timeout=60000)
  message=g.locator('#recipeMessage').inner_text();assert (msg in message or (msg=='Blood tile rejected' and 'Blood flow map rejected' in message)),message
  assert im(g)==old and dims(g)==dimension
  assert dump(g,'replay-after-fail')['actions']==record['actions']
  g.locator('#recipeClose').click()
 # Reproduce exact old R5 defect in delivered HTML first.
 r5=pg(BASE);load(r5,'two',2);raw=im(r5);load(r5,'bad')
 r5.wait_for_function("document.querySelector('#status').textContent.includes('Blood tile rejected')",timeout=60000)
 bad_record=dump(r5,'r5-mismatch');assert len(bad_record['actions'])==24 and im(r5)==raw and not r5.locator('#save').is_disabled();r5.close();print('R5 mismatch reproduced',flush=True)
 # R6 preserves prior art and redo stack upon same invalid import.
 g=pg(R6,True);load(g,'one',1);first=im(g);load(g,'two',2);second=im(g);g.locator('#undo').click();wait(g,1);assert im(g)==first and not g.locator('#redo').is_disabled()
 g.locator('#materialSettings summary').click();g.locator('#materialPreset').select_option('dense');g.locator('#materialSettings summary').click()
 g.locator('[data-tool=swirl]').click();g.locator('#toolProfile').select_option('3');png_before=exported_png_hash(g,'png-before-reject')
 baseline=dump(g,'r6-baseline');g.locator('#recipeClose').click();load(g,'bad');preserved(g,first,baseline,'Geçersiz', [1200,800]);assert not g.locator('#redo').is_disabled();assert g.evaluate('__nativeFaults()')==0
 # Valid changed ratio/settings import, actual native rejection, complete rollback.
 g.evaluate('__failNextNativeTile()');load(g,'validNew');preserved(g,first,baseline,'Blood tile rejected',[1200,800]);assert g.evaluate('__nativeFaults()')==1
 assert g.locator('#seed').input_value()==str(baseline['settings']['seed']);assert g.locator('#theme').input_value()==str(baseline['settings']['theme']);assert g.locator('#kitre').input_value()==str(baseline['settings']['kitre']);assert g.locator('#planMode').input_value()==baseline['settings']['planMode'];assert not g.locator('#redo').is_disabled();assert g.locator('#materialPreset').input_value()=='dense' and g.locator('#toolProfile').input_value()=='3';assert exported_png_hash(g,'png-after-reject')==png_before
 g.locator('#redo').click();wait(g,2);assert im(g)==second;print('Import rollback and exact PNG PASS',flush=True)
 # Undo native rejection leaves two actions and exact pixels; subsequent undo works.
 g.evaluate('__failNextNativeTile()');g.locator('#undo').click();g.wait_for_function("/Blood (tile|flow map) rejected/.test(document.querySelector('#status').textContent)&&!document.querySelector('#save').disabled",timeout=60000);assert im(g)==second
 assert len(dump(g,'failed-undo')['actions'])==16;g.locator('#recipeClose').click();assert not g.locator('#undo').is_disabled() and g.locator('#redo').is_disabled()
 g.locator('#undo').click();wait(g,1);assert im(g)==first
 g.evaluate('__failNextNativeTile()');g.locator('#redo').click();g.wait_for_function("/Blood (tile|flow map) rejected/.test(document.querySelector('#status').textContent)&&!document.querySelector('#save').disabled",timeout=60000);assert im(g)==first and not g.locator('#redo').is_disabled()
 g.locator('#redo').click();wait(g,2);assert im(g)==second;print('Undo/redo rollback PASS',flush=True)
 # Exact canonical lower boundary accepted; slightly below rejected.
 load(g,'boundary',2);boundary_img=im(g);g.locator('#recipeOpen').click();g.locator('#recipeOps').select_option('1');g.locator('#opRadius').fill('0.1199996');g.locator('#opApply').click();assert 'Geçersiz' in g.locator('#recipeMessage').inner_text();assert im(g)==boundary_img
 g.locator('#opRadius').fill('0.13');g.evaluate('__failNextNativeTile()');g.locator('#opApply').click();g.wait_for_function("/Blood (tile|flow map) rejected/.test(document.querySelector('#recipeMessage').textContent)",timeout=60000);assert im(g)==boundary_img;boundary_rec=dump(g,'boundary-after-fail');assert abs(boundary_rec['actions'][11]-.12)<1e-7
 g.locator('#recipeClose').click();print('Canonical radius and edit PASS',flush=True)
 # Cancel actual drag; no state/history corruption.
 g.locator('[data-tool=swirl]').click();g.locator('#paint').scroll_into_view_if_needed();box=g.locator('#paint').bounding_box()
 g.evaluate("document.querySelector('#paint').addEventListener('pointerdown',e=>window.__pid=e.pointerId,{once:true})")
 g.mouse.move(box['x']+box['width']*.4,box['y']+box['height']*.4);g.mouse.down();g.mouse.move(box['x']+box['width']*.65,box['y']+box['height']*.5,steps=6)
 g.evaluate("document.querySelector('#paint').dispatchEvent(new PointerEvent('pointercancel',{pointerId:window.__pid,bubbles:true}))");g.mouse.up();g.wait_for_function("!document.querySelector('#save').disabled",timeout=60000);assert im(g)==boundary_img;assert dump(g,'after-cancel')['actions']==boundary_rec['actions'];g.locator('#recipeClose').click()
 # Explicitly clear while auto is running, then undo exact original.
 g.locator('#planMode').select_option('classic');g.locator('#auto').click();g.locator('#clear').click();wait(g,0);g.locator('#undo').click();wait(g,2);assert im(g)==boundary_img;print('Pointer cancellation and auto-clear PASS',flush=True)
 load(g,'edge');g.wait_for_function("document.querySelector('#paint').height===675&&!document.querySelector('#save').disabled",timeout=60000);edge_rec=dump(g,'edge-canonical');edge_image=im(g);assert abs(edge_rec['actions'][9]-f32(16/9))<1e-8;g.locator('#recipeClose').click();load(g,'edgeBad');preserved(g,edge_image,edge_rec,'Geçersiz',[1200,675])
 assert not g.locator('#traySettings').evaluate('(e)=>e.open') and not g.locator('#materialSettings').evaluate('(e)=>e.open')
 for width,height in [(1440,900),(1024,768),(390,844),(320,740)]:
  g.set_viewport_size({'width':width,'height':height});g.evaluate('window.scrollTo(0,0)');assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
  if width>=781:assert g.locator('.panel').evaluate('(e)=>e.clientHeight<e.scrollHeight')
  assert g.locator('#paint').bounding_box()['height']>100
 g.set_viewport_size({'width':1440,'height':1000});g.screenshot(path=str(OUT/'compact-studio.png'))
 assert not errors,errors
 result={'r5_defect_reproduced':True,'canonical_invalid_import_rejected':True,'real_native_fault_injection':g.evaluate('__nativeFaults()'),'native_rejected_import_restored_ratio_settings_pixels_history':True,'png_before_after_byte_exact':True,'exact_f32_aspect_boundary':True,'undo_redo_faults_safe':True,'kind13_exact_lower_f32_boundary':True,'invalid_edit_and_failed_native_edit_restored':True,'pointercancel_restored':True,'auto_clear_undo_preserved':True,'compact_responsive':[1440,1024,390,320],'errors':errors}
 (OUT/'transaction-r6-qa.json').write_text(json.dumps(result,indent=2));print('R6 transactional QA PASS',result,flush=True)
 b.close()
