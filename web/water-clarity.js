import {TRAY_WORLD} from './tray-formats.js';
// Optical composite only: refracted tray-floor appearance through unpainted water.
// Keep dye and the exported print untouched. RGB fallback supports legacy/imported art.
export const normalizeWaterClarity=(clarity=.88,dark=false)=>({clarity:Number.isFinite(clarity)?Math.min(1,Math.max(0,clarity)):.88,dark:dark===true});
const clamp=v=>Math.min(1,Math.max(0,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
// The material-field z channel is a normalized deposited opacity proxy, not measured mass.
// Protect pale/white paint even if RGB resembles the bath; keep RGB-only legacy art visible.
export function resolveFilmMask(rgbDistance,fieldCoverage=0){
 const colorPaint=smooth(.035,.14,Math.max(0,rgbDistance)),coverage=clamp(fieldCoverage);
 const fieldSupport=smooth(.06,.55,coverage)*(1-colorPaint)+smooth(.015,.15,coverage)*colorPaint,bare=(1-colorPaint)*(1-fieldSupport);
 const opticalOpacity=1-fieldSupport*(1-coverage);
 return {bare,opticalOpacity,thinReveal:(1-bare)*fieldSupport*(1-opticalOpacity)*.06};
}
export const CLEAR_WATER_GLSL=`
    // Schlick Fresnel, shallow refraction and gently absorbed path length. The sampled
    // liner is already linear-light sRGB texture data; do not turn it into white fog.
    float fWater=.0204+.9796*pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),5.);
    // Refract the view ray through water surface to the actual liner height
    // (.258-.158 world units). geometryViewDir handles parallel overhead camera rays.
    // All offsets are local-UV and use the current physical tray aspect and scale.
    vec3 transmittedRay=refract(-geometryViewDir,normal,1./1.333);
    float normalTravel=max(.48,-dot(transmittedRay,vWaveN));
    vec2 refractedOffset=vec2(dot(transmittedRay,vWaveX),dot(transmittedRay,vWaveY))*
      (.10/(max(.1,trayWorldScale)*normalTravel))*vec2(1./${TRAY_WORLD.width.toFixed(6)},1./${TRAY_WORLD.depth.toFixed(6)});
    vec2 floorUV=clamp(vWaveUV-slope*.006+refractedOffset,vec2(.0001),vec2(.9999));
    float floorEdge=min(min(floorUV.x,1.-floorUV.x),min(floorUV.y,1.-floorUV.y));
    float pathDepth=1./normalTravel+.12*exp(-floorEdge*32.);
    vec3 bathAbsorption=exp(-vec3(.077,.034,.020)*pathDepth);
    float depthShade=1.-.22*exp(-floorEdge*45.)-.105*exp(-floorEdge*10.);
    float refractedLight=clamp((wl+wr+wb+wt-4.*texture2D(waveHeight,vWaveUV).r)*22.,-.065,.10);
    vec3 floorTex=texture2D(trayFloor,floorUV).rgb;
    vec3 unlitFloor=(floorTex*.96+vec3(.45,.51,.49)*.04)*bathAbsorption;
    unlitFloor=mix(unlitFloor,floorTex*.94,floorBlack);
    // Every liner keeps its own grain/veins. Underlighting raises diffuse illumination
    // with only a limited neutral spill; copper and black basalt remain distinct.
    vec3 lampFloor=(floorTex*(1.35+.30*(1.-floorTint))+vec3(.11,.12,.10)*(1.-floorTint))*lampTint;
    lampFloor=mix(lampFloor,floorTex*.91,floorBlack);
    vec3 bottom=mix(unlitFloor,lampFloor*bathAbsorption,lamp*.80);
    bottom=mix(bottom,vec3(.006,.009,.013)*(1.+.25*lamp),darkWater);
    bottom*=depthShade*(1.+refractedLight);
    // Use the specular term rather than the outgoing painted colour for surface
    // reflection. Bound it at grazing angles to prevent a sheet of white glare.
    vec3 surfaceReflection=clamp(totalSpecular*1.75+vec3(.09,.10,.11),vec3(0.),vec3(.58));
    vec3 clearWater=mix(bottom,surfaceReflection,min(.56,fWater*1.25));
    clearWater+=vec3(rimGlint*.058+max(0.,ripple)*.068)*(.45+.55*darkWater);
    clearWater*=1.-meniscus*.15;
    float clarityAmount=clamp(max(waterClarity,max(darkWater,floorBlack)),0.,1.);
    // Only a modest fraction of the bottom is revealed through translucent paint,
    // since its RGB already incorporates the underlying dye. Opaque paint never leaks.
    float filmReveal=(1.-bare)*fieldSupport*(1.-opticalOpacity)*.06*clarityAmount;
    outgoingLight=mix(outgoingLight,clearWater,filmReveal);
    outgoingLight=mix(outgoingLight,clearWater,bare*clamp(max(waterClarity,max(darkWater,floorBlack)),0.,1.));
`;