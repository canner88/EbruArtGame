"""R6: approximate blue-pigment equivalent radius from same published still.
Run: pdftoppm -f 9 -l 9 -r 145 -png sun_phd_ch4.pdf fig
then python measure-surfactant.py fig-09.png
No copyrighted image or video stored in repository. Primary source citation:
Yue Sun, PhD thesis, chapter 4, p.105 Figure 4.3A.
https://sun-yue.com/assets/pdf/thesis/sun_phd_ch4.pdf#page=9
"""
import json,sys
import numpy as np
from PIL import Image
from scipy.ndimage import label
im=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(np.int16)
assert im.shape[:2]==(1595,1233),im.shape
# Nine interior deposits per panel, exclude overlaid text/top row.
centres=[([257,396,543],[655,782,913]),([720,856,1002],[655,782,913])]
records=[]
for th in (25,35,45,55):
 panels=[]
 for xs,ys in centres:
  entries=[];cs=[]
  for y in ys:
   for x in xs:
    rgb=im[y-60:y+61,x-60:x+61]
    mask=(rgb[:,:,2]-rgb[:,:,0]>th)&(rgb[:,:,1]-rgb[:,:,0]>5)
    components,_=label(mask); code=components[60,60];assert code
    member=components==code
    assert not (member[0,:].any() or member[-1,:].any() or member[:,0].any() or member[:,-1].any())
    yy,xx=np.where(member)
    entries.append({'center': [float(x-60+xx.mean()),float(y-60+yy.mean())],'areaPx':int(member.sum()),'equivalentRadiusPx':float(np.sqrt(member.sum()/np.pi))})
    cs.append(entries[-1]['center'])
  c=np.array(cs).reshape(3,3,2)
  dx=float(np.median(np.diff(c[:,:,0],axis=1)))
  dy=float(np.median(np.diff(c[:,:,1],axis=0)))
  scale=float(np.sqrt(dx*dy))
  for e in entries: e['relativeRadius']=e['equivalentRadiusPx']/scale
  panels.append({'pitchX':dx,'pitchY':dy,'normalization':scale,'deposits':entries})
 r=[np.array([d['relativeRadius'] for d in p['deposits']]).reshape(3,3) for p in panels]
 records.append({'thresholdBR':th,'panels':panels,'fitRowsRatio':float(np.median(r[1][:2])/np.median(r[0][:2])),'heldoutBottomRowRatio':float(np.median(r[1][2])/np.median(r[0][2])),'allMedianRatio':float(np.median(r[1])/np.median(r[0]))})
print(json.dumps({'source':'https://sun-yue.com/assets/pdf/thesis/sun_phd_ch4.pdf#page=9','sourceFigure':'4.3A','dimensions':[1233,1595],'fitOnlyThreshold35':1.331,'scope':'Normalized image morphology, not absolute measured surfactant dosage or physical coefficient; same still holdout spatial row only.','thresholds':records},indent=2))
