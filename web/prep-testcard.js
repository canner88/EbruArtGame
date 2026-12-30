import {applyPreparedPigment,evaluatePreparation} from './prep.js';
import {bathProperties} from './fluid.js';
import {filmTraits,normalizePhysics,surfaceMotion} from './film-flow.js';
import {regionalBath} from './experience.js';
import {isHex} from './prep-color.js';
import {normalDropGrowthDuration} from './video-flow-calibration.js';
// Exact same radius and growth period expressions as spreadDrop, using a
// fully loaded brush/dropper and fixed reference size. No GPU or inventory mutation.
export function materialTestCard(prep,{effect={},physics={},mixAmount=.3,radius=48,color='#a62d3d',theme='osmanli'}={}){
 const bath=prep??regionalBath(theme),k=bathProperties(bath.kitre,bath.od),f=normalizePhysics(physics),film=filmTraits(f),p=applyPreparedPigment({spread:1,opacity:1,density:1,affinity:1,softness:.15,grain:1,...effect},prep);
 const flow=surfaceMotion(k,Math.max(0,Math.min(1,Number(mixAmount)||0)),f);
 const ref=Math.max(1,Math.min(200,Number(radius)||48));
 return {color:isHex(prep?.mixedColor)?prep.mixedColor:isHex(color)?color:'#a62d3d',kitre:k.kitre,od:k.od,
  radius:ref*k.spread*p.spread*film.spread,referenceRadius:ref,growthMs:normalDropGrowthDuration(k.kitre,p.density,f)*1000,
  opacity:p.opacity,grain:p.grain,density:p.density,affinity:p.affinity,softness:p.softness,
  mobility:flow.mobility,damping:flow.damping,quality:prep?.quality??null};
}
export function compareMaterials(recipe,theme,options={}){
 return {raw:materialTestCard(null,{...options,theme}),prepared:materialTestCard(evaluatePreparation(recipe,theme),{...options,theme})};
}
