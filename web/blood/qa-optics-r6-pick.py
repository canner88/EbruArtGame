"""R6 shared utensil rack: retains all seven generous raycast-only rest targets."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,math
out=Path('r6evidence/picking');out.mkdir(parents=True,exist_ok=True)
h=out/'fixture.html'
h.write_text('<!doctype html><meta charset="utf-8"><body style="margin:0"><div id="stage" style="width:480px;height:320px"></div><script src="'+Path('visual/dist/atelier.iife.js').resolve().as_uri()+'"></script>')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':480,'height':320});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
 page.goto(h.resolve().as_uri());page.wait_for_function('typeof EbruAtelier.createAtelier==="function"')
 page.evaluate("""()=>{const canvas=document.createElement('canvas');canvas.width=300;canvas.height=200;window.selected=[];window.surface=[];window.at=EbruAtelier.createAtelier({canvas,container:document.querySelector('#stage'),tools:EbruAtelier.TOOL_IDS,materialSamples:{pixels:new Uint8Array(300*200*4),width:300,height:200},onToolSelect:id=>selected.push(id),onSurfacePointer:e=>surface.push(e.type)})}""")
 tools=['drop','pipette','spray','broad','comb','air','ring'];rot=[.029,-.016,.035,-.020,0,-.024,.022];res=[]
 for view in ['top','perspective']:
  page.evaluate('(v)=>at.setView(v)',view)
  for i,id in enumerate(tools):
   # Empty edge of the historical rest area, outside visible tool geometry.
   x0,z0=-.071,.015;angle=rot[i]
   x=.320+x0*math.cos(angle)+z0*math.sin(angle)
   z=-.155+i*.052-x0*math.sin(angle)+z0*math.cos(angle)
   if view=='perspective':
    t=(.0198-.0054)/(.595-.0054)
    x=x+t*(.162-x);z=z+t*(.659-z)
   q=page.evaluate('([u,v])=>at.projectUV(u,v)',[.5+x/.45,.5+z/.30])
   page.mouse.click(q['x'],q['y'])
   actual=page.evaluate('()=>selected.at(-1)')
   assert actual==id and page.evaluate('()=>surface.length')==0,(view,id,actual,q)
   res.append([view,id]);print(view,id,'PASS',flush=True)
  q=page.evaluate('()=>at.projectUV(.98,.5)');page.mouse.click(q['x'],q['y'])
  assert page.evaluate('()=>surface.at(-1)==="up"'),view
  page.evaluate('()=>surface=[]')
 assert not errs,errs
 (out/'pick-qa.json').write_text(json.dumps({'actual_webgl':True,'empty_rest_clicks':res,'surface_near_rack_unblocked':True,'errors':errs},indent=2))
 page.evaluate('()=>at.dispose()');b.close()
