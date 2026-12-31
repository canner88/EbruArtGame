"""Actual packed R7 / native Blood host; no synthetic rendering fixture."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
import os,json,zipfile,io,hashlib
out=Path(os.getenv('EBRU_COLLECTION_OUT','r7evidence/collection'));out.mkdir(parents=True,exist_ok=True)
html=Path(os.getenv('EBRU_HTML','fixture/Ebru-Blood-R7.html')).resolve();assert html.is_file()
KEY='ebru.collection.r7.v1';PREF='ebru.collection.r7.optin';OLD='EbruAtlas.Blood.R5.gallery.v1'
res={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=b.new_context(viewport={'width':1440,'height':1050},accept_downloads=True);page=ctx.new_page();errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 def ready(pg,n=0):
  print('waiting for',n,'status=',pg.locator('#status').inner_text(),flush=True)
  pg.wait_for_function("(n)=>document.querySelector('#status').textContent.startsWith(n+' hareket · Blood')&&!document.querySelector('#save').disabled",arg=str(n),timeout=120000)
 def q(k):return page.locator('[data-col="'+k+'"]')
 def textwait(s):page.wait_for_function("(s)=>document.querySelector('[data-col=status]').textContent.includes(s)",arg=s,timeout=120000)
 def draw(pg,at=(.43,.48)):
  pg.locator('[data-tool=drop]').click();paint=pg.locator('#paint');paint.scroll_into_view_if_needed();box=paint.bounding_box();paint.click(position={'x':box['width']*at[0],'y':box['height']*at[1]})
 def raw(pg):return pg.locator('#paint').evaluate('(c)=>c.toDataURL()')
 def open_col(pg):
  pg.locator('#r7Collection').click();pg.locator('[data-collection-r7=true]').wait_for()
 def close_col(pg):pg.locator('#r7Close').click();pg.locator('#r7Dialog').wait_for(state='hidden')
 def loadstate():return page.evaluate("(key)=>JSON.parse(localStorage.getItem(key))",KEY)
 def dl(key,filename):
  with page.expect_download(timeout=120000) as d:q(key).click()
  d.value.save_as(out/filename);return d.value.suggested_filename
 page.goto(html.as_uri());ready(page)
 page.evaluate("(k)=>localStorage.setItem(k,'[]')",OLD)
 open_col(page);q('new-title').fill('Boş');q('save').click();textwait('tamamlanmış');assert q('count').inner_text()=='0 / 24';close_col(page)
 draw(page);ready(page,1);original=raw(page);open_col(page)
 assert page.evaluate("(k)=>localStorage.getItem(k)",KEY) is None
 q('album-name').fill('Osmanlı Çiçekleri');q('add-album').click();textwait('oturumda')
 q('new-title').fill('Mercan lale');q('new-notes').fill('Birinci çalışma <em>metin</em>');q('new-tags').fill('lale, mercan, lale');q('new-frame').select_option('walnut')
 q('save').click();textwait('geçici oturuma eklendi');assert q('count').inner_text()=='1 / 24' and raw(page)==original;print('session save verified',flush=True)
 assert page.locator('[data-col=card] strong').inner_text()=='Mercan lale'
 assert page.locator('[data-col=preview] canvas').count()==1
 close_col(page);open_col(page);assert q('count').inner_text()=='1 / 24' and q('edit-title').input_value()=='Mercan lale'
 res['session_survives_modal_close']=True
 q('persist').click();textwait('yerel kayıt açık');st=loadstate();assert st['items'][0]['title']=='Mercan lale' and st['items'][0]['tags']==['lale','mercan'] and len(st['albums'])==1
 assert st['items'][0]['album']==st['albums'][0]['id'];assert len(st['items'][0]['thumbnail'])<=90000
 dims=page.evaluate("""async src=>{const i=new Image();i.src=src;await i.decode();return [i.width,i.height]}""",st['items'][0]['thumbnail']);assert max(dims)<=256
 assert len(json.dumps(st))<1500000
 q('manage-album').select_option(st['albums'][0]['id']);q('rename-album-name').fill('Usta işleri');q('rename-album').click();textwait('güncellendi');assert loadstate()['albums'][0]['name']=='Usta işleri'
 q('edit-title').fill('Mercan lale 01');q('edit-tags').fill('lale, mercan, ustalik');q('edit-notes').fill('Düzenlendi <script>yok</script>');q('edit-frame').select_option('brass');q('save-meta').click();textwait('güncellendi')
 st=loadstate();assert st['items'][0]['frame']=='brass' and st['items'][0]['title']=='Mercan lale 01' and st['items'][0]['notes']=='Düzenlendi <script>yok</script>'
 q('search').fill('olmayan');assert page.locator('[data-col=card]').count()==0;q('search').fill('ustalik');assert page.locator('[data-col=card]').count()==1;q('search').fill('')
 page.screenshot(path=out/'collection-desktop.png',timeout=120000)
 # Reload persistence; old gallery remains untouched.
 page.reload();ready(page);open_col(page);assert q('count').inner_text()=='1 / 24' and q('badge').inner_text()=='Yerel kayıt açık' and q('edit-title').input_value()=='Mercan lale 01'
 assert page.evaluate("(k)=>localStorage.getItem(k)",OLD)=='[]'
 # PNG and frame export of exact same real scale; inner art pixel-for-pixel.
 q('edit-frame').select_option('none');dl('frame-png','unframed.png');textwait('PNG indirildi')
 q('edit-frame').select_option('brass');dl('frame-png','framed.png');textwait('PNG indirildi')
 im=Image.open(out/'unframed.png').convert('RGB');fr=Image.open(out/'framed.png').convert('RGB');assert fr.width>im.width and fr.height>im.height
 ox=(fr.width-im.width)//2;oy=(fr.height-im.height)//2;assert ImageChops.difference(fr.crop((ox,oy,ox+im.width,oy+im.height)),im).getbbox() is None
 dl('recipe-json','recipe.json');recipe=json.loads((out/'recipe.json').read_text());assert recipe==st['items'][0]['recipe']
 # Three module ZIP exports; test real PNG + manifest + exact recipe.
 zipchecks=[]
 for module in ['hat','tezhip','cilt']:
  q('module-target').select_option(module)
  if module=='cilt':
   q('export-source').select_option('paper');q('export-paper').select_option('2');q('absorb').check();q('mirror').check()
  dl('asset-export',module+'.zip');textwait('tek ZIP')
  with zipfile.ZipFile(out/(module+'.zip')) as z:
   assert z.testzip() is None and set(z.namelist())=={'eser.png','manifest.json','recete.json'}
   m=json.loads(z.read('manifest.json'));assert m['module']==module and m['artScope']=='Osmanlı ebru' and not m['framed']
   assert json.loads(z.read('recete.json'))==recipe
   with Image.open(io.BytesIO(z.read('eser.png'))) as pic:assert (pic.width,pic.height)==(m['width'],m['height']);pix=pic.convert('RGB')
   if module!='cilt':assert ImageChops.difference(pix,im).getbbox() is None and m['source']=='raw'
   else:assert m['source']=='paper' and m['paper']=={'id':2,'name':'El yapımı lifli kâğıt','absorb':True,'mirror':True} and pix.width>im.width
   zipchecks.append(m)
 res['zip_manifests']=zipchecks;print('all three ZIPs verified',flush=True)
 # Confirm cancel preserves work and actual host apply changes only after approval.
 q('open').click();q('confirm-no').click();assert page.locator('#r7Dialog').is_visible();print('open cancel verified',flush=True)
 close_col(page);draw(page,(.7,.25));ready(page,1);draw(page,(.35,.67));ready(page,2);two=raw(page);assert two!=original
 open_col(page);q('open').click();assert page.locator('[data-col=confirm]').is_visible() and raw(page)==two
 q('confirm-yes').click();page.locator('#r7Dialog').wait_for(state='hidden',timeout=120000);ready(page,1);assert raw(page)==original
 page.locator('#undo').click();ready(page,2);assert raw(page)==two;print('apply + undo verified',flush=True)
 # album removal won't delete works, delete cancellation and explicit confirm.
 open_col(page);q('manage-album').select_option(st['albums'][0]['id']);q('remove-album').click();q('confirm-yes').click();textwait('güncellendi');assert len(loadstate()['albums'])==0 and len(loadstate()['items'])==1 and loadstate()['items'][0]['album']==''
 q('delete').click();q('confirm-no').click();assert q('count').inner_text()=='1 / 24' and len(loadstate()['items'])==1
 q('delete').click();q('confirm-yes').click();textwait('güncellendi');assert q('count').inner_text()=='0 / 24' and len(loadstate()['items'])==0
 print('album + delete verified',flush=True);assert raw(page)==two and page.evaluate("(k)=>localStorage.getItem(k)",OLD)=='[]'
 res.update({'native_wasm_host':True,'metadata_persistent_reload':True,'thumbnail_dimensions':dims,'frame_inner_pixel_exact':True,'unframed_dimensions':list(im.size),'framed_dimensions':list(fr.size),'recipe_json_exact':True,'cancel_apply_delete':True,'transactional_host_apply_and_undo':True,'album_delete_keeps_works':True,'old_gallery_untouched':True,'raw_sha256':hashlib.sha256(original.encode()).hexdigest(),'errors':errs})
 assert not errs,errs;ctx.close()
 # Storage blocked and narrow mobile: session survives modal close; no old store overwritten.
 ctx=b.new_context(viewport={'width':390,'height':844},accept_downloads=True)
 ctx.add_init_script("""(()=>{const old=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='ebru.collection.r7.v1')throw new DOMException('Blocked fixture','QuotaExceededError');return old.call(this,k,v)}})()""")
 page=ctx.new_page();page.goto(html.as_uri());ready(page);draw(page);ready(page,1);open_col(page)
 q('new-title').fill('Oturum eseri');q('save').click();textwait('geçici oturuma eklendi');q('persist').click();textwait('depolamaya izin vermedi');assert q('count').inner_text()=='1 / 24'
 close_col(page);open_col(page);assert q('count').inner_text()=='1 / 24'
 w=page.locator('[data-collection-r7=true]').evaluate('(e)=>[e.scrollWidth,e.clientWidth]');assert w[0]<=w[1]+2,w
 page.screenshot(path=out/'collection-mobile.png',timeout=120000);res['blocked_storage_session_fallback']=True;res['mobile_width']=w;ctx.close()
 b.close()
(out/'collection-qa.json').write_text(json.dumps(res,ensure_ascii=False,indent=2))
print(json.dumps(res,ensure_ascii=False),flush=True)
