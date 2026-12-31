"""R8 actual Blood HTML / independent localStorage fault & migration regression."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,hashlib
html=Path(os.getenv('EBRU_HTML','Ebru-Blood-R8.html')).resolve();assert html.is_file()
K='ebru.collection.r7.v1'; P='ebru.collection.r7.optin'; OLD='EbruAtlas.Blood.R5.gallery.v1'
res={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=b.new_context(viewport={'width':1440,'height':1050},accept_downloads=True)
 ctx.add_init_script("""(()=>{const original=Storage.prototype.setItem; window.r8FailKey=null;window.r8Writes=[];Storage.prototype.setItem=function(k,v){window.r8Writes.push(k);if(k===window.r8FailKey)throw new DOMException('QA quota','QuotaExceededError');return original.call(this,k,v)}})()""")
 page=ctx.new_page();errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 def ready(n=0):
  page.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')&&!document.querySelector('#save').disabled",arg=str(n),timeout=120000)
 def q(k):return page.locator('[data-col="'+k+'"]')
 def status(s):page.wait_for_function("(s)=>document.querySelector('[data-col=status]').textContent.includes(s)",arg=s,timeout=120000)
 def opened():
  page.locator('#r7Collection').click();page.locator('[data-collection-r7=true]').wait_for()
 def closed():
  page.locator('#r7Close').click();page.locator('#r7Dialog').wait_for(state='hidden');page.wait_for_timeout(120)
 def value(k):return page.evaluate("(k)=>localStorage.getItem(k)",k)
 def state():return json.loads(value(K))
 def writes():return page.evaluate("window.r8Writes")
 def fail(k):page.evaluate("(k)=>{window.r8FailKey=k;window.r8Writes=[]}",k)
 def reload():
  page.reload();ready();opened()
 def badge(t):assert q('badge').inner_text()==t,(q('badge').inner_text(),t)
 page.goto(html.as_uri());ready();page.evaluate("localStorage.setItem('"+OLD+"','R8-QA-SENTINEL')")
 # Actual gesture on the Blood canvas; no synthetic artwork.
 page.locator('[data-tool=drop]').click();paint=page.locator('#paint');paint.scroll_into_view_if_needed();box=paint.bounding_box();paint.click(position={'x':box['width']*.46,'y':box['height']*.49});ready(1)
 raw=paint.evaluate('(c)=>c.toDataURL()');opened();q('new-title').fill('Gerçek damla R8');q('save').click();status('geçici oturuma eklendi')
 assert value(K) is None and value(P) is None;q('count').inner_text()
 # Original fault: obsolete preference-write failure must be irrelevant;
 # the new implementation commits data+consent together exactly once.
 fail(P);q('persist').click();status('yerel kayıt açık');badge('Yerel kayıt açık');assert writes()==[K] and value(P) is None
 first=state();assert first['version']==1 and first['localOptIn'] is True and first['items'][0]['title']=='Gerçek damla R8'
 res['obsolete_preference_failure_single_atomic_commit']=True;print('atomic enable PASS',flush=True)
 # Failed opt-out preserves previous data and preference, accurately reports state.
 previous=value(K);fail(K);q('persist').click();status('yerel kayıt açık ve önceki veri korunuyor');badge('Yerel kayıt açık')
 assert value(K)==previous and writes()==[K]
 fail(None);q('persist').click();status('yazma durduruldu');badge('Geçici oturum');assert writes()==[K]
 disabled=state();assert disabled['localOptIn'] is False and disabled['items']==first['items'] and disabled['albums']==first['albums']
 res['atomic_disable_failure_preserves_prior']=True
 # Even a stale original R7 "1" preference cannot re-enable R8 consent.
 page.evaluate("(p)=>localStorage.setItem(p,'1')",P);closed();reload();badge('Geçici oturum')
 assert q('count').inner_text()=='0 / 24' and state()['items']==first['items']
 # Failed opt-in cannot store a temporary record or change old state.
 previous=value(K);fail(K);q('persist').click();status('depolamaya izin vermedi');badge('Geçici oturum');assert writes()==[K] and value(K)==previous
 fail(None);q('persist').click();status('yerel kayıt açık');badge('Yerel kayıt açık');assert writes()==[K] and state()['items']==first['items']
 res['failed_enable_byte_exact_and_retry_merge']=True;print('disable + re-enable PASS',flush=True)
 # Legacy R7 fixture derived from actual artwork, deliberately no new consent.
 closed();legacy={k:v for k,v in first.items() if k!='localOptIn'}
 page.evaluate("({k,p,v})=>{localStorage.setItem(k,JSON.stringify(v));localStorage.setItem(p,'1')}",{'k':K,'p':P,'v':legacy})
 oldraw=value(K);reload();badge('Yerel kayıt açık');assert value(K)==oldraw and not writes() and q('edit-title').input_value()=='Gerçek damla R8'
 res['legacy_opted_in_reads_without_migration']=True
 # First attempted user edit fails; older durable value must not replace new
 # session state on close/reopen. Active consent must not silently change.
 fail(K);q('edit-title').fill('Bekleyen gerçek eser');q('save-meta').click();status('Yerel yazma başarısız')
 badge('Yerel kayıt açık · yazma bekliyor');assert value(K)==oldraw and value(P)=='1';assert writes()==[K] and q('persist-retry').is_visible()
 closed();opened();status('oturumda bekliyor');badge('Yerel kayıt açık · yazma bekliyor');assert q('edit-title').input_value()=='Bekleyen gerçek eser' and value(K)==oldraw
 fail(None);q('persist-retry').click();status('Yerel koleksiyon güncellendi');badge('Yerel kayıt açık');assert writes()==[K] and state()['localOptIn'] is True and state()['items'][0]['title']=='Bekleyen gerçek eser' and value(P)=='1'
 assert not q('persist-retry').is_visible();closed();reload();assert q('edit-title').input_value()=='Bekleyen gerçek eser'
 res['dirty_session_survives_reopen_and_migrates_only_on_successful_explicit_retry']=True;print('legacy + dirty retry PASS',flush=True)
 # If another tab changed the record, do not silently overwrite it.
 current=state();external={**current,'items':[dict(current['items'][0],title='Diğer sekme')]};page.evaluate("({k,v})=>localStorage.setItem(k,JSON.stringify(v))",{'k':K,'v':external});externalraw=value(K)
 fail(None);q('edit-title').fill('Oturum düzenlemesi');q('save-meta').click();status('Yerel yazma başarısız');assert value(K)==externalraw and writes()==[]
 badge('Yerel kayıt açık · yazma bekliyor')
 # Turning off must preserve external durable data and not write pending edit.
 q('persist').click();status('yazma durduruldu');assert state()['localOptIn'] is False and state()['items'][0]['title']=='Diğer sekme'
 assert q('edit-title').input_value()=='Oturum düzenlemesi' and value(OLD)=='R8-QA-SENTINEL'
 res['concurrent_record_preserved_on_edit_and_disable']=True
 assert not errs,errs;res.update({'actual_native_canvas_recipe':first['items'][0]['recipe']['actions'],'html_sha256':hashlib.sha256(html.read_bytes()).hexdigest(),'page_errors':errs})
 print(json.dumps(res,ensure_ascii=False,indent=2),flush=True);b.close()
if os.getenv('EBRU_COLLECTION_R8_JSON'):Path(os.environ['EBRU_COLLECTION_R8_JSON']).write_text(json.dumps(res,ensure_ascii=False,indent=2)+'\n')
