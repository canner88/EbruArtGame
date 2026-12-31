"""R2 engineering comparison only: prior manual projected widths and a published chart.
No source footage/audio fetched; no true plateau inferred. Reproduce with numpy.
"""
from pathlib import Path
import json, numpy as np
OUT=Path(__file__).parent/'drop-timing-r2.json'
clips={
'Garip':dict(url='https://www.youtube.com/watch?v=vckH2SLCJjY',t=[0,.416666,.833332,1.249998],width=[20,62,82,98],maxphase=.12,uncertaintyAssumed=3,plateau=False),
'GBS':dict(url='https://www.youtube.com/watch?v=jeGqnicNS2A',t=[0,.4,.8,1.2,1.6,2.0],width=[120,160,214,260,298,333],maxphase=.4,uncertaintyAssumed=10,plateau=False),
'Spray':dict(url='https://www.youtube.com/watch?v=MBDXNq9Ke1Y',t=[0,.1,.2,.3,.4,.5,.6],width=[4,7,9,11,12,13,13],maxphase=.02,uncertaintyAssumed=2,plateau=False),
}
def ease(u,p=.75,e=.02,b=.8):
    den=(1+e)**p-e**p; g=((u+e)**p-e**p)/den
    yb=((b+e)**p-e**p)/den; db=p*(b+e)**(p-1)/den; z=(u-b)/(1-b)
    h=(2*z**3-3*z**2+1)*yb+(z**3-2*z**2+z)*(1-b)*db+(-2*z**3+3*z**2)
    return np.where(u<=b,g,h)
def curve(kind,t,T,p=.75,r0=.14):
    u=np.clip(np.asarray(t)/T,0,1)
    if kind=='r1': return np.sqrt(u*(2-u))
    if kind=='candidate': return r0+(1-r0)*ease(u,p)
    if kind=='spray': return .18+.82*(1-(1-u)**2.4)
    if kind=='instant': return np.ones_like(u)
    raise ValueError(kind)
def score(c,kind,T,p=.75,r0=.14):
    x=np.array(c['t']); w=np.array(c['width']); y=w/w[-1]
    # No use of interior sample values for estimating contact phase.
    d=np.linspace(0,c['maxphase'],481); v=curve(kind,x[None,:]+d[:,None],T,p,r0);v=v/v[:,-1:];i=np.argmin(abs(v[:,0]-y[0]));z=v[i]
    return dict(interiorRmse=float(np.sqrt(np.mean((z[1:-1]-y[1:-1])**2))),allRmse=float(np.sqrt(np.mean((z-y)**2))),phase=float(d[i]),prediction=z.round(6).tolist(),observed=y.round(6).tolist())
base={k:{'r1':score(v,'r1',.95),'ordinaryR2':score(v,'candidate',3.1),'retimedR1':score(v,'r1',3.1)} for k,v in clips.items() if k!='Spray'}
loo={}
for train,hold in [('Garip','GBS'),('GBS','Garip')]:
 for kind in ['r1','candidate']:
    candidates=((T,p,score(clips[train],kind,T,p)) for T in np.arange(1.3,6,.015) for p in ([1] if kind=='r1' else np.arange(.6,.955,.025)))
    T,p,z=min(candidates,key=lambda q:q[2]['allRmse'])
    loo[f'{train}_to_{hold}_{kind}']=dict(T=float(T),p=float(p),train=z,holdout=score(clips[hold],kind,T,p))
spray={k:score(clips['Spray'],kind,T) for k,kind,T in [('r1Instant','instant',.58),('sprayR2','spray',.58),('ordinaryR2','candidate',3.1)]}
# This is an uncertainty stress test, not a statistical confidence interval.
# Garip +/-3px is an explicitly assumed sensitivity (prior notes give no px error);
# GBS +/-10 and spray +/-2 represent the previous rough observation bounds.
rng=np.random.default_rng(1428); sensitivity={}
for k,c in clips.items():
    rr=[]
    for _ in range(300):
      w=np.maximum(.5,np.array(c['width'])+rng.uniform(-c['uncertaintyAssumed'],c['uncertaintyAssumed'],len(c['width'])))
      trial={**c,'width':w};old=score(trial,'instant' if k=='Spray' else 'r1',.95);new=score(trial,'spray' if k=='Spray' else 'candidate',.58 if k=='Spray' else 3.1)
      rr.append([old['interiorRmse'],new['interiorRmse']])
    rr=np.array(rr);sensitivity[k]={'oldP05MedianP95':np.percentile(rr[:,0],[5,50,95]).tolist(),'candidateP05MedianP95':np.percentile(rr[:,1],[5,50,95]).tolist(),'betterFraction':float(np.mean(rr[:,1]<rr[:,0]))}
# Independently visually digitized approximate points from published thesis figure 4.2C, not video frame decoding.
# Printed graph label from primary author: late R(t) ~ t^(1/4). The curve continues past 30s.
chart={'source':'https://sun-yue.com/assets/pdf/thesis/sun_phd_ch4.pdf#page=8','pagePrinted':104,'figure':'4.2C','seconds':[0,5,10,15,20,25,30],'radiusMmApprox':[10,27,34,41,45,49,51],'radiusUncertaintyMmApprox':2,'plateau':False,'method':'Manual read from published PDF chart x-axis seconds and y-axis radius; approx chart pixels. No raw video or frame timestamps.'}
# Monotonic bounded curve check, including smooth final phase.
u=np.linspace(0,1,10001);r=curve('candidate',u,1);assert np.all(np.diff(r)>=0) and abs(r[0]-.14)<1e-10 and abs(r[-1]-1)<1e-10
result={'status':'provisional-engineering-partial-projected-widths-not-calibration','ordinaryParameters':{'Tseconds':3.1,'r0':.14,'p':.75,'epsilon':.02,'tailStart':.8},'sprayParameters':{'Tseconds':.58,'r0':.18,'p':2.4},'clips':clips,'fixedCandidate':base,'crossClip':loo,'spray':spray,'uncertaintySensitivity':sensitivity,'primaryChart':chart}
OUT.write_text(json.dumps(result,indent=2));print(json.dumps({'fixedCandidate':base,'crossClip':loo,'spray':spray,'uncertaintySensitivity':sensitivity},indent=2))
