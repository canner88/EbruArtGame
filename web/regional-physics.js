// Region-specific artistic multipliers, relative to user physics sliders.
// No claims of measured chemistry; profiles model the distinct techniques.
const PROFILES={
 osmanli:{damping:1,visc:1,mobility:1,vorticity:1,settle:1,impulse:1},
 iran:{damping:1.16,visc:1.15,mobility:.87,vorticity:.72,settle:.92,impulse:.86},
 cin:{damping:.79,visc:.70,mobility:1.19,vorticity:.79,settle:1.13,impulse:.96},
 japon:{damping:.82,visc:.65,mobility:1.13,vorticity:.63,settle:1.17,impulse:.73},
 hint:{damping:1.10,visc:1.22,mobility:.90,vorticity:1.04,settle:.94,impulse:1.12},
 arabic:{damping:1.03,visc:1.07,mobility:.96,vorticity:1.16,settle:1.02,impulse:1},italya:{damping:.94,visc:.84,mobility:1.05,vorticity:.92,settle:1.10,impulse:.87},meksika:{damping:.85,visc:.76,mobility:1.21,vorticity:1.32,settle:1.16,impulse:1.21},afrika:{damping:1.18,visc:1.25,mobility:.83,vorticity:.81,settle:.89,impulse:1.13},amerika:{damping:.65,visc:.62,mobility:1.29,vorticity:1.36,settle:1.34,impulse:1.25}
};
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function regionalPhysics(theme,motion){const p=PROFILES[theme]??PROFILES.osmanli;return {damping:clamp(motion.damping*p.damping,.08,8),visc:clamp(motion.visc*p.visc,.001,.35),mobility:clamp(motion.mobility*p.mobility,.12,4.6),vorticity:clamp(motion.vorticity*p.vorticity,.2,60),settle:clamp(motion.settle*p.settle,1,9.7),impulse:clamp(motion.impulse*p.impulse,.25,2.8)};}
export function regionalPhysicsProfile(theme){return {...(PROFILES[theme]??PROFILES.osmanli)};}
