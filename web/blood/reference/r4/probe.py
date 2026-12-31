from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import json,os
root=Path.cwd()
Path("r4evidence").mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
 page=b.new_page(viewport={'width':1024,'height':720});errs=[];console=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:console.append({'type':m.type,'text':m.text}))
 page.set_content("<body style='margin:0'><div id='stage' style='height:720px;width:1024px'></div>")
 page.add_script_tag(path=str(root/'visual/dist/atelier.iife.js'))
 page.evaluate("""() =>{
 const cn=document.createElement('canvas');cn.width=480;cn.height=320;
 const cv=cn.getContext('2d');cv.fillStyle='#eee4cc';cv.fillRect(0,0,480,320);
 const mc=document.createElement('canvas');mc.width=480;mc.height=320;const mx=mc.getContext('2d');mx.fillStyle='#000';mx.fillRect(0,0,480,320);
 // Two identical raw RGB values: one explicitly painted, other bare;
 // opaque red and dark blue samples ensure the finish-off transform
 // remains identity. These are a test pattern, not claimed ebru art.
 function fill(x,y,color){cv.fillStyle=color;cv.beginPath();cv.ellipse(x,y,45,40,0,0,Math.PI*2);cv.fill();mx.fillStyle='#fff';mx.beginPath();mx.ellipse(x,y,45,40,0,0,Math.PI*2);mx.fill();}
 fill(120,100,'#eee4cc');fill(240,150,'#b94738');fill(340,222,'#153f50');
 const scene=EbruAtelier.createAtelier({canvas:cn,coverageCanvas:mc,container:document.getElementById('stage'),tools:['drop','pipette','spray','broad','comb','air','ring']});
 window.test={scene,cn,mc,raw:cn.toDataURL(),mask:mc.toDataURL()};
 scene.setView('top');scene.setClarity(1);scene.setFilmFinish(0);
 }""")
 page.screenshot(path='r4evidence/R4-probe-top-off.png',timeout=120000)
 im=Image.open('r4evidence/R4-probe-top-off.png').convert('RGB')
 samples=[]
 for x,y,expected in [(120,100,(238,228,204)),(240,150,(185,71,56)),(340,222,(21,63,80)),(40,80,(238,228,204))]:
  q=page.evaluate(f'test.scene.projectUV({x/480},{y/320})')
  pix=im.getpixel((round(q['x']),round(q['y'])))
  delta=max(abs(a-b) for a,b in zip(expected,pix))
  samples.append({'x':x,'y':y,'expected':expected,'pixel':pix,'maxDelta':delta})
 assert max(x['maxDelta'] for x in samples[:3])<=1,samples
 assert samples[3]['maxDelta']>8,samples
 page.evaluate('test.scene.setFilmFinish(1)')
 page.screenshot(path='r4evidence/R4-probe-top-on.png',timeout=120000)
 page.evaluate('test.scene.setView("perspective")')
 page.screenshot(path='r4evidence/R4-probe-perspective-on.png',timeout=120000)
 stats=page.evaluate('test.scene.stats()')
 assert stats['handMeshes']==0 and len(stats['displayTools'])==7
 assert page.evaluate('test.cn.toDataURL()===test.raw && test.mc.toDataURL()===test.mask')
 page.evaluate('test.scene.dispose()')
 assert page.locator('#stage canvas').count()==0
 bad=[x for x in console if x['type']=='error' or 'Shader Error' in x['text']]
 assert not bad and not errs,(bad,errs)
 result={'actualWebGL':True,'renderer':'Chromium SwiftShader','samples':samples,'stats':stats,'rawAndMaskUnchanged':True,'disposed':True,'shaderErrors':bad,'pageErrors':errs}
 Path('r4evidence/R4-probe.json').write_text(json.dumps(result,indent=2)); print(result,flush=True)
 b.close()
