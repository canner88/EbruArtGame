// Optical composite only: refracted tray-floor appearance through unpainted water.
// Keep dye and the exported print untouched. RGB fallback supports legacy/imported art.
export const normalizeWaterClarity=(clarity=.88,dark=false)=>({clarity:Number.isFinite(clarity)?Math.min(1,Math.max(0,clarity)):.88,dark:dark===true});
export const CLEAR_WATER_GLSL=`
    // Schlick Fresnel (air -> water), a shallow apparent floor with edge attenuation,
    // refracted UV from dynamic normals, and gentle projected caustic highlights.
    float fWater=.0204+.9796*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
    vec2 floorUV=clamp(vWaveUV-slope*.018,vec2(0.),vec2(1.));
    float floorEdge=min(min(floorUV.x,1.-floorUV.x),min(floorUV.y,1.-floorUV.y));
    float depthShade=1.-.38*exp(-floorEdge*34.);
    float floorGrain=sin(floorUV.y*420.+sin(floorUV.x*19.)*1.6)*.009;
    float refractedLight=clamp((wl+wr+wb+wt-4.*texture2D(waveHeight,vWaveUV).r)*22.,-.045,.095);
    vec3 floorTex=texture2D(trayFloor,floorUV).rgb;
    float woodLuma=dot(floorTex,vec3(.2126,.7152,.0722));
    vec3 paleFloor=mix(mix(vec3(.46,.53,.50),floorTex*1.45,.73),floorTex*.95,floorBlack)*(depthShade+floorGrain);
    vec3 deepFloor=vec3(.006,.009,.013)*(depthShade+floorGrain);
    vec3 bottom=mix(paleFloor,deepFloor,darkWater);
    vec3 linerLight=mix(vec3(.86,.89,.82),floorTex*1.52,floorTint);linerLight=mix(linerLight,floorTex*.85,floorBlack);vec3 litFloor=mix(linerLight,vec3(.012,.016,.021),darkWater)*lampTint;
    bottom=mix(bottom,litFloor,lamp*.67);
    bottom*=mix(clamp(.68+woodLuma*.95,.70,1.15),1.,darkWater);
    bottom*=1.+refractedLight;
    vec3 surfaceReflection=max(vec3(0.),outgoingLight)*(.42+.20*darkWater);
    vec3 clearWater=mix(bottom,surfaceReflection,min(.65,fWater*1.8));
    clearWater+=vec3(rimGlint*.07+max(0.,ripple)*.10)*(.45+.55*darkWater);
    clearWater*=1.-meniscus*.25;
    // A dark background is a reversible viewing choice; dense paint stays on top.
    outgoingLight=mix(outgoingLight,clearWater,bare*clamp(max(waterClarity,max(darkWater,floorBlack)),0.,1.));
`;
