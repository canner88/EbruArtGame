import json,sys
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
src=json.load(open('reference/r6/surfactant-image-qa.json'))
q=next(x for x in src['thresholds'] if x['thresholdBR']==35)
wasm=json.load(open('reference/r6/observed-material-qa.json'))
fig,(a,b)=plt.subplots(1,2,figsize=(10.5,4.4),facecolor='#f7f3e9',gridspec_kw={'width_ratios':[1.25,1]})
for ax in (a,b):
 ax.set_facecolor('#fffaf0');ax.spines[['top','right']].set_visible(False);ax.grid(axis='y',alpha=.2)
cols=['#325977','#b56b47']
for i,panel in enumerate(q['panels']):
 v=[x['relativeRadius'] for x in panel['deposits']]
 for k,r in enumerate(v):
  a.scatter(i+(k%3-1)*.048,r,color=cols[i],marker='o' if k<6 else 'D',s=36,alpha=.88)
 a.plot([i-.13,i+.13],[np.median(v[:6])]*2,color=cols[i],lw=3)
a.set_xticks([0,1],['Yüzey aktif madde yok','Yüzey aktif madde var']);a.set_ylabel('Eşdeğer yarıçap / hücre aralığı');a.set_title('18 görüntü ölçümü');a.text(.03,.98,'○ Uyum için  •  ◇ Ayrı alt sıra',transform=a.transAxes,va='top',fontsize=9,color='#444')
values=[wasm['heldout'],wasm['legacy']['radiusRatio'],wasm['observation']['radiusRatio']]
b.bar([0,1,2],values,color=['#7b8d6b','#ad675b','#477b7b'],width=.64)
b.set_ylim(0,1.85);b.set_xticks([0,1,2],['Ayrı sıra','R5','R6']);b.set_title('Göreli yarıçap oranı');b.set_ylabel('Var / yok')
for k,v in enumerate(values):b.text(k,v+.04,f'{v:.3f}',ha='center',fontsize=10)
fig.suptitle('Ebru R6 · Gözleme dayalı göreli yayıcı etkisi',fontweight='bold',fontsize=15,x=.5,y=.98)
fig.text(.08,.015,'Kaynak: Yue Sun, 2024 doktora tezi, Şekil 4.3A (doi:10.1103/PhysRevFluids.9.110506).\nAynı video karesinin farklı sıraları; doz, viskozite ve mutlak fiziksel kalibrasyon değildir.',fontsize=8,color='#545454')
fig.tight_layout(rect=[0,.10,1,.91])
fig.savefig(sys.argv[1] if len(sys.argv)>1 else 'r6-calibration.png',dpi=160)
