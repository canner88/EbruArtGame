import {TRAY_WORLD} from './tray-formats.js';
// Original shallow tray wave model, inspired by GPU height-field water examples.
// World coordinates match the 9.03 × 6.06 model tray; time is seconds.
// Not calibrated material chemistry. CFL limit is kept below 1 on every substep.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const WAVE_LIMIT=.092;
export function waveParameters(gw,gh,trayScale,kitre,traits,dt=1/60){
 const scale=clamp(trayScale||1,.65,1.35),k=clamp(kitre,0,1);
 const w=TRAY_WORLD.width*scale,h=TRAY_WORLD.depth*scale;
 const speed=(1.10+1.90*(1-k))*Math.sqrt(traits.waveStiffness??1);
 const cx=speed/(60*w/gw),cy=speed/(60*h/gh),maxCfl=Math.sqrt(cx*cx+cy*cy)*dt*60;
 const substeps=Math.max(1,Math.ceil(maxCfl/.82));
 return {speed,dt:dt/substeps,substeps,coeffX:cx*cx,coeffY:cy*cy,damping:(1.15+2.35*k)*(traits.waveDamping??1),cfl:maxCfl/substeps};
}
export function waveImpulse(dx,dy,radius,height,radial,kitre,trayGain,traits){
 const logical=height/640,movement=Math.hypot(dx,dy)/logical,r=Math.max(1,radius/logical);
 const footprint=clamp(r/18,.30,1.0);
 return clamp((.012+Math.min(.020,movement*.00052)+Math.abs(radial)*.00031)*footprint*(1-.42*kitre)*(trayGain??1)*(traits.waveGain??1),0,.06);
}
export function wavePulse(ratioSquared,amplitude){
 // Negative centre and positive surrounding crest; approximately zero area integral.
 return -amplitude*Math.exp(-ratioSquared)*(1-ratioSquared);
}
