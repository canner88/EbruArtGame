// Original procedural tray liners. Display only: never modifies bath or dye.
export const TRAY_FLOORS=Object.freeze({
 wood:{label:'Doğal ahşap',roughness:.70,metalness:0,tint:0,black:0},
 stone:{label:'Açık taş',roughness:.63,metalness:0,tint:.56,black:0},
 copper:{label:'Dövme bakır',roughness:.40,metalness:.74,tint:.87,black:0},
 marble:{label:'Beyaz mermer',roughness:.36,metalness:0,tint:.80,black:0},
 basalt:{label:'Siyah bazalt',roughness:.62,metalness:0,tint:1,black:1}
});
export const normalizeTrayFloor=key=>Object.hasOwn(TRAY_FLOORS,key)?key:'wood';
const clamp=v=>Math.round(Math.max(0,Math.min(255,v)));
export function trayFloorPixel(key,x,y,w,h,noise=0){
 const type=normalizeTrayFloor(key),u=x/Math.max(1,w),v=y/Math.max(1,h),n=Number.isFinite(noise)?Math.max(-1,Math.min(1,noise)):0;
 let rgb;
 if(type==='wood'){
  // Gentle longitudinal grain with uneven spacing, local curvature and subdued tonal
  // variation. Use normalized coordinates so changing texture resolution cannot
  // create a different stripe count. This represents a wet fine-grained liner.
  const knot=Math.exp(-(((u-.71)/.14)**2+((v-.45)/.22)**2));
  const q=u*94+1.8*Math.sin(v*9+u*5)+.65*Math.sin(v*29-u*11)+.36*Math.sin(v*43+u*7)+1.3*knot*Math.sin(v*22+u*9);
  const broad=3.6*Math.sin(u*14+.83*Math.sin(v*6+u*2))+2.0*Math.cos(u*23+v*5.7);
  const grain=1.75*Math.sin(q*.68+.7*Math.sin(q*.23))+.85*Math.cos(q*2.25+.6*Math.cos(v*7.5));
  const pores=-1.25*Math.pow(.5+.5*Math.cos(q*3.7+Math.sin(q*.42)),8);
  const a=broad+grain+pores-2.8*knot+n*.8;
  rgb=[178+a,151+a*.94,111+a*.78];
 }
 else if(type==='stone'){const cloud=8*Math.sin(19*u+7*Math.sin(v*3.2))+5*Math.cos(31*v+4*Math.sin(u*8))+5*n;rgb=[211+cloud,209+cloud,194+cloud*.86];}
 else if(type==='copper'){const bands=9*Math.sin(x*.29+Math.sin(y*.02)*2)+5*Math.sin(x*1.42),hammer=12*Math.cos(Math.hypot(Math.sin(32*u),Math.sin(25*v))*3.4),patina=13*Math.sin(17*u+3*Math.sin(8*v))*Math.cos(6*v),a=bands+hammer+n*5;rgb=[166+a-patina*.25,89+a*.85+patina*.32,49+a*.61+patina*.65];}
 else if(type==='marble'){const wave=u*.93+v*.58+.13*Math.sin(v*13+u*4)+.045*Math.sin(u*41+v*29),vein=1-Math.min(1,Math.abs(Math.sin(wave*16))*8),fine=1-Math.min(1,Math.abs(Math.sin((wave+.021*Math.sin(v*31))*39))*24),cloud=5*Math.sin(14*u+6*v)+4*n,a=cloud-57*vein-17*fine;rgb=[241+a,239+a,231+a*.93];}
 else {const fleck=6*Math.sin(21*u+5*Math.sin(21*v))+4*Math.cos(43*v-7*u)+4*n;rgb=[22+fleck*.72,27+fleck*.85,31+fleck];}
 return [...rgb.map(clamp),255];
}
