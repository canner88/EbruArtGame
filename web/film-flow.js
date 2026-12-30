// Horizontal motion uses grid cells per second. These are bounded artistic surface-model parameters, not lab measurements.
export const PHYSICS_DEFAULT=Object.freeze({fluidity:.5,eddy:.5,tension:.5,wave:.5});
export const PHYSICS_PRESETS=Object.freeze({traditional:{fluidity:.23,eddy:.23,tension:.75,wave:.30,mix:.12},balanced:{...PHYSICS_DEFAULT,mix:.30},free:{fluidity:.86,eddy:.82,tension:.30,wave:.72,mix:.80}});
export function normalizePhysics(value={}){return Object.fromEntries(Object.entries(PHYSICS_DEFAULT).map(([k,d])=>[k,typeof value?.[k]==='number'&&Number.isFinite(value[k])?Math.max(0,Math.min(1,value[k])):d]));}
export function filmTraits(value){const f=normalizePhysics(value);return {spread:1.30-.60*f.tension,growthTime:.75+.50*f.tension,waveGain:.20+1.60*f.wave,waveStiffness:.8+.4*f.wave,waveDamping:1.2-.4*f.wave,swirlGain:.5+f.eddy};}
// Colour blending is independent of horizontal movement. Motion energy uses the physical fluidity/eddy sliders, anchored to the existing traditional/balanced/free presets (artistic calibration, not measured chemistry).
export function flowEnergy(physics=PHYSICS_DEFAULT){const f=normalizePhysics(physics),s=.65*f.fluidity+.35*f.eddy;return Math.max(0,Math.min(1,s<=.5?.30+(s-.5)*(.18/.27):.30+(s-.5)*(.50/.346)));}
export function surfaceMotion({kitre,od},_mix=0,physics=PHYSICS_DEFAULT){
 const f=normalizePhysics(physics),m=flowEnergy(f),k=kitre,inertia=.58+.84*f.fluidity;
 return {damping:(.78+1.85*k)*(1-.58*m)*(1-.12*f.fluidity-.10*m)/inertia,visc:(.018+.105*k)*(1-.42*m)*(1.3-.6*f.fluidity),
 mobility:(1.12+.72*od-.36*k+.38*m)*(.65+.70*f.fluidity)*(1+.38*f.fluidity+.23*m),vorticity:(5+9*(1-k)+9*m)*(.35+1.3*f.eddy),
 settle:Math.min(9.7,(3.8+4.2*m+.85*od-1.3*k)*(.73+.54*f.fluidity)*(1+.23*f.fluidity+.15*m)),impulse:(1.08+.32*m)*(.78+.44*f.fluidity)};
}
export function growthRadius(radius,t,profile={}){const u=Math.max(0,Math.min(1,t)),initial=profile.initial??.18,exponent=profile.exponent??2.4;return radius*(initial+(1-initial)*(1-Math.pow(1-u,exponent)));}
export function displacedDistance(distance,radius,previous=0){
 const area=Math.max(0,radius*radius-previous*previous);
 if(distance<=radius)return previous>0?distance*previous/Math.max(radius,1e-6):0;
 const t=Math.max(0,Math.min(1,(distance-radius)/Math.max(radius*4,1e-6)));
 const weight=1-t*t*(3-2*t);
 return Math.sqrt(Math.max(0,distance*distance-area*weight));
}
