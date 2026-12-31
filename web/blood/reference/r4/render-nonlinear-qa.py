"""Measured WASM scalar-field visualization, not a pigment/render simulator."""
import json,sys,math
from PIL import Image,ImageDraw,ImageFont
s=json.load(open(sys.argv[1] if len(sys.argv)>1 else "grid-actual.json"))
r=json.load(open(sys.argv[2] if len(sys.argv)>2 else "nonlinear-grid-qa.json"))
target=sys.argv[3] if len(sys.argv)>3 else "R4-nonlinear-vorticity.png"
w,h=s['w'],s['h']
fontdir='/usr/share/fonts/truetype/dejavu/'
def font(n,size):
 try:return ImageFont.truetype(fontdir+n+'.ttf',size)
 except OSError:return ImageFont.load_default()
f=font('DejaVuSans',22); b=font('DejaVuSans-Bold',30); sm=font('DejaVuSans',18)
data=[s['initial'],s['diffusion'],s['nonlinear'],[a-b for a,b in zip(s['nonlinear'],s['diffusion'])]]
scale=max(abs(x) for field in data[:3] for x in field)
diffmax=max(abs(x) for x in data[3])
canvas=Image.new('RGB',(1360,1300),(26,29,31))
d=ImageDraw.Draw(canvas)
d.text((35,27),"Ebru Atlası · Blood R4 physics laboratory",font=b,fill=(244,231,206))
d.text((36,68),"Actual WASM · unforced 2D free-slip grid · 49 × 33 nodes · t = 0.20 s",font=f,fill=(176,186,188))
cols=[(34,124),(700,124),(34,630),(700,630)]
labels=["Initial vorticity","Viscous diffusion only, ν = .007","Nonlinear advection + diffusion","Difference: nonlinear − diffusion"]
def rgb(v,m):
 t=max(-1,min(1,v/max(m,1e-12)))
 z=abs(t)**.65; neutral=(230,230,226)
 col=(181,36,40) if t>0 else (37,79,150)
 return tuple(round(a*(1-z)+b*z) for a,b in zip(neutral,col))
for k,((x,y),field,label) in enumerate(zip(cols,data,labels)):
 m=scale if k<3 else diffmax
 img=Image.new('RGB',(w,h));img.putdata([rgb(v,m) for v in field])
 ww,hh=615,410;img=img.resize((ww,hh),Image.Resampling.BILINEAR)
 d.text((x,y),label,font=f,fill=(244,231,206))
 canvas.paste(img,(x,y+35))
 for j in range(225):
  d.line((x+j,y+454,x+j,y+472),fill=rgb((j/224*2-1)*m,m))
 d.text((x+235,y+452),f"±{m:.2f} vorticity units",font=sm,fill=(175,187,194))
d.text((36,1140),f"Nonlinear field difference: {100*r['relativeNonlinearChange']:.2f}% RMS · half-step error: {r['halfStepRelativeError']:.2e}",font=f,fill=(209,223,211))
d.text((36,1183),"Same initial field and viscosity. All panels use the same signed scale except the magnified difference.",font=sm,fill=(180,189,192))
d.text((36,1214),"No pigment coupling or experimental bath calibration claimed. Not part of the production renderer.",font=sm,fill=(180,189,192))
canvas.save(target)
