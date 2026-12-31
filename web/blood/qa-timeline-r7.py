from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,time
out=Path('r7evidence');out.mkdir(exist_ok=True)
url=Path('timeline-harness.html').resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1366,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(url);page.wait_for_function('window.h?.ready')
 main=lambda:page.locator('#main').evaluate('(c)=>c.toDataURL()')
 im=lambda:page.locator('#r7TimeCanvas').evaluate('(c)=>c.toDataURL()')
 state=lambda:page.evaluate('h.state()')
 def settled(n=None):
  page.wait_for_function('''(n)=>{const t=document.querySelector('.rt-timeline');return t?.dataset.pending==='false'&&(n===null||+t.dataset.shown===n)}''',arg=n,timeout=30000)
 def compare(recipe,n):assert im()==page.evaluate('({r,n})=>h.native(r,n)',{'r':recipe,'n':n}),n
 def call(id):page.locator('#'+id).click()
 original=state();original_img=main();call('open');settled(4);compare(original,4);assert page.locator('#r7TimeApply').is_disabled()
 call('r7TimeFirst');settled(0);compare(original,0)
 for n in [1,2,3,4]:
  call('r7TimeNext');settled(n);compare(original,n);assert main()==original_img and state()==original
 # latest-wins seeks during actual concurrent pressure; exactly one native preview outstanding.
 page.evaluate('h.delay(120)');call('r7TimeFirst')
 page.evaluate("()=>{const e=document.querySelector('#r7TimeRange');for(const n of [3,1,4,2]){e.value=n;e.dispatchEvent(new Event('input'))}}")
 settled(2);compare(original,2);assert page.evaluate('h.maxActive()')==1
 # playback verifies actual chronological prefixes, pause halts future requests, no main mutation.
 call('r7TimeFirst');settled(0);page.locator('#r7TimeSpeed').select_option('4');start=page.evaluate('h.calls.length');call('r7TimePlay')
 page.wait_for_function("document.querySelector('.rt-timeline')?.dataset.playing==='false'&&document.querySelector('.rt-timeline')?.dataset.shown==='4'",timeout=30000)
 assert page.evaluate('(i)=>h.calls.slice(i).map(c=>c.n)',start)==[1,2,3,4];compare(original,4)
 call('r7TimeFirst');settled(0);page.locator('#r7TimeSpeed').select_option('.5') if False else page.locator('#r7TimeSpeed').select_option('0.5')
 call('r7TimePlay');page.wait_for_function("document.querySelector('.rt-timeline')?.dataset.shown==='1'");call('r7TimePlay');settled(1);stopped=page.evaluate('h.calls.length');page.wait_for_timeout(800);assert page.evaluate('h.calls.length')==stopped
 assert main()==original_img and state()==original and page.evaluate('h.applyCalls.length')==0
 # field edit + native verification of full candidate
 page.locator('#r7TimeOps').select_option('0');settled(1);page.locator('#r7TimeRadius').fill('0.22');page.locator('#r7TimeColor').fill('#a32662');call('r7TimeEdit');settled(4)
 changed=json.loads(json.dumps(original));changed['actions'][3]=page.evaluate('Math.fround(.22)');changed['actions'][4]=0xa32662;compare(changed,4);assert not page.locator('#r7TimeApply').is_disabled() and main()==original_img
 # validation rejection and genuine Blood rejection retain existing successful draft
 page.locator('#r7TimeRadius').fill('-1');call('r7TimeEdit');settled(4);assert 'reddedildi' in page.locator('#r7TimeStatus').inner_text();compare(changed,4)
 page.locator('#r7TimeRadius').fill('0.19');page.evaluate('h.previewFault()');call('r7TimeEdit');settled(4);assert 'Blood' in page.locator('#r7TimeStatus').inner_text() and 'reddedildi' in page.locator('#r7TimeStatus').inner_text();compare(changed,4);assert main()==original_img
 # Reorder, remove, trim native proofs.
 call('r7TimeDown');settled(4);changed['actions'][:16]=changed['actions'][8:16]+changed['actions'][:8];compare(changed,4)
 call('r7TimeRemove');settled(3);changed['actions'][8:16]=[];compare(changed,3)
 page.locator('#r7TimeRange').fill('2');settled(2);call('r7TimeTrim');settled(2);changed['actions']=changed['actions'][:16];compare(changed,2)
 page.screenshot(path=str(out/'timeline-draft.png'))
 assert main()==original_img and state()==original
 # cancel discards draft and invalidates pending preview.
 call('r7TimeCancel');assert not page.locator('#d').is_visible() and state()==original and main()==original_img and page.evaluate('h.applyCalls.length')==0
 call('open');settled(4);call('r7TimeFirst');call('r7TimeCancel');page.wait_for_timeout(250);assert page.locator('#mount').evaluate('(e)=>e.children.length')==0
 # explicit Apply only after validated native preview; failure leaves draft and original.
 call('open');settled(4);page.locator('#r7TimeOps').select_option('2');settled(3);page.locator('#r7TimeStrength').fill('0.2');call('r7TimeEdit');settled(4)
 final=json.loads(json.dumps(original));final['actions'][2*8+5]=page.evaluate('Math.fround(.2)');compare(final,4)
 page.evaluate('h.applyFault()');call('r7TimeApply');page.wait_for_function("document.querySelector('#r7TimeStatus')?.textContent.includes('Uygulanamadı')");assert state()==original and main()==original_img and page.locator('#d').is_visible()
 call('r7TimeApply');page.wait_for_function("!document.querySelector('#d').open");assert state()==final and main()==page.evaluate('h.native(h.state(),4)') and page.evaluate('h.applyCalls.length')==2
 # dimensions and mobile modal content no overflow.
 for width,height in [(390,844),(320,740)]:
  page.set_viewport_size({'width':width,'height':height});call('open');settled(4)
  assert page.locator('#d').evaluate('(d)=>d.scrollWidth<=d.clientWidth+1'),width
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  call('r7TimeCancel')
 assert not errors,errors
 result={'actual_native_prefixes':[0,1,2,3,4],'native_prefix_pixels_exact':True,'max_concurrent_previews':page.evaluate('h.maxActive()'),'playback_pause_speed':True,'isolated_field_edit_reorder_remove_trim':True,'invalid_and_native_failure_prior_draft_retained':True,'cancel_original_exact':True,'failed_apply_original_exact':True,'explicit_apply_native_exact':True,'responsive':[1366,390,320],'errors':errors}
 (out/'timeline-r7-qa.json').write_text(json.dumps(result,indent=2));print('R7 timeline QA PASS',result)
 b.close()
