"""Actual WebGL; standalone visual bundle with known material RGBA, not simulated screenshot.
Run after npm run build:visual in web/blood. Leaves only local evidence files.
"""
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
import os,json

out=Path(os.getenv('EBRU_OPTICS_OUT','r5evidence/optics'));out.mkdir(parents=True,exist_ok=True)
bundle=Path('visual/dist/atelier.iife.js').resolve()
assert bundle.is_file(),'Build visual bundle first.'
fixture=out/'optics-fixture.html'
fixture.write_text('<!doctype html><meta charset="utf-8"><body style="margin:0"><div id="stage" style="width:1200px;height:780px"></div><script src="'+bundle.as_uri()+'"></script><script>window.EbruAtelier=EbruAtelier</script>')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1200,'height':780});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
 page.goto(fixture.resolve().as_uri());page.wait_for_function('typeof EbruAtelier.createAtelier==="function"')
 init="""([w,h])=>{
  window.at?.dispose();window.events=[];
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#eee4cc';ctx.fillRect(0,0,w,h);
  window.originalCanvas=canvas;window.originalRaw=canvas.toDataURL();
  // Poisonous green RGB deliberately stored at zero-alpha: must never tint adjacent partial or full pigment.
  const pixels=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const t=x/w,i=(y*w+x)*4;
   if(t<.2)pixels.set([0,255,0,0],i);
   else if(t<.4)pixels.set([18,52,86,64],i);
   else if(t<.6)pixels.set([18,52,86,128],i);
   else if(t<.8)pixels.set([18,52,86,255],i);
   else pixels.set([238,228,204,255],i); // exactly matches bath colour, still pigment.
  }
  window.originalMaterial=pixels.slice();
  window.at=EbruAtelier.createAtelier({canvas,container:document.querySelector('#stage'),materialSamples:{pixels,width:w,height:h},onSurfacePointer:e=>window.events.push({type:e.type,x:e.x,y:e.y,uvX:e.uvX,uvY:e.uvY})});
  pixels.fill(255); // immutable upload contract
  at.setView('top');at.setClarity(0);at.setFilmFinish(0);
  return at.stats();
 }"""
 st=page.evaluate(init,[300,200]);assert st['maskMethod']=='material-alpha' and st['partialCount']==24000 and st['fullCount']==24000 and st['bareCount']==12000,st
 assert st['handMeshes']==0 and st['bristles']>=300 and st['combTeeth']==19,st
 page.wait_for_timeout(400)
 def screenshot_samples(name):
  f=out/(name+'.png');page.screenshot(path=f);pix=Image.open(f).convert('RGB')
  pts=page.evaluate('()=>[.1,.3,.5,.7,.9].map(u=>at.projectUV(u,.50))')
  return [pix.getpixel((round(p['x']),round(p['y']))) for p in pts]
 actual=screenshot_samples('alpha-ground-top')
 # sRGB blend via linear, not gamma or zero-alpha RGB.
 def decode(v):v=v/255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
 def encode(v):return round(255*(v*12.92 if v<=.0031308 else 1.055*v**(1/2.4)-.055))
 def expected(a):return tuple(encode(decode(g)*(1-a/255)+decode(c)*a/255) for g,c in zip((238,228,204),(18,52,86)))
 target=[(238,228,204),expected(64),expected(128),(18,52,86),(238,228,204)]
 assert max(abs(a-b) for i,j in zip(actual,target) for a,b in zip(i,j))<=2,(actual,target)
 page.evaluate('()=>at.setClarity(1)')
 clear=screenshot_samples('alpha-water-top')
 assert clear[3]==(18,52,86) and clear[4]==(238,228,204) and clear[0]!=(238,228,204),clear
 liner_samples={}
 for style in ('metal','copper','stone','wood','black'):
  page.evaluate('(style)=>at.setLiner(style)',style)
  liner_samples[style]=screenshot_samples('liner-'+style)[0]
 assert len(set(liner_samples.values()))==5,liner_samples
 assert page.evaluate('()=>originalRaw===originalCanvas.toDataURL()')
 # Material replacement at lower res, and ratio-independent pointer projection.
 page.evaluate("""()=>{const w=150,h=100,p=new Uint8Array(w*h*4);p.set([23,45,67,255],0);at.update({pixels:p,width:w,height:h});}""")
 changed=page.evaluate('()=>at.stats()');assert changed['materialSampleWidth']==150 and changed['materialSampleHeight']==100 and changed['fullCount']==1
 # Keep geometry/projection QA quick on CPU software graphics. Full-resolution screenshots above.
 page.evaluate("()=>{const e=document.querySelector('#stage');e.style.width='480px';e.style.height='320px'}")
 ratios=[]
 for w,h in [(300,200),(200,300),(320,180),(180,320),(200,200),(300,225),(297,210),(210,297)]:
  m=page.evaluate(init,[w,h]);assert abs(m['trayWidth']/m['trayDepth']-w/h)<1e-9
  for view in ('top','perspective'):
   page.evaluate('(view)=>at.setView(view)',view)
   q=page.evaluate('()=>at.projectUV(.31,.73)')
   page.mouse.click(q['x'],q['y'])
   e=page.evaluate('()=>events.filter(e=>e.type==="down").at(-1)')
   assert e and abs(e['x']-.31*w/h)<1e-4 and abs(e['y']-.73)<1e-4,(w,h,view,e)
  ratios.append({'width':w,'height':h,'aspect':m['aspect'],'tray':(m['trayWidth'],m['trayDepth'])});print('projection',w,h,'top/perspective PASS',flush=True)
 page.evaluate('()=>at.dispose()');assert page.locator('#stage canvas').count()==0
 assert not errs,errs
 (out/'optics-qa.json').write_text(json.dumps({'actual_webgl':True,'exact_linear_alpha_expected':target,'actual':actual,'water':clear,'distinct_liners':liner_samples,'stats':st,'ratios':ratios,'projection':'16 real pointer events, tolerance 1e-4','raw_and_material_immutable':True,'replaced_lower_resolution':True,'disposed':True,'errors':errs},indent=2))
 b.close()
