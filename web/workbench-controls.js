export const workbenchScope=(legacyQA=false)=>({themeAllowed:key=>legacyQA||key==='osmanli'});
export function workbenchSpread(value=.38,legacyQA=false){if(legacyQA)return 1;const n=Number.isFinite(value)?Math.max(0,Math.min(1,value)):.38;return .32+.68*n;}

// A bounded directional air jet across the surface. No deposition, no pigment charge.
export function airCone(p,previous,angle,radius,strength,pressure,width,height){
 const a=Number.isFinite(angle)?angle:0,dx=previous?p.x-previous.x:Math.sin(a),dy=previous?p.y-previous.y:-Math.cos(a),len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,r=Math.max(2,radius),power=(.35+.65*Math.max(0,Math.min(1,strength)))*(.45+.55*Math.max(0,Math.min(1,pressure)));
 return [0,.55,1.10].flatMap((t,i)=>[-1,0,1].map(side=>({px:p.x+(t+.25)*r*ux+side*r*(.12+.12*i)*-uy,py:p.y+(t+.25)*r*uy+side*r*(.12+.12*i)*ux,dx:ux*r*.42*power/(1+i*.5)-uy*side*r*.045*power,dy:uy*r*.42*power/(1+i*.5)+ux*side*r*.045*power,radius:r*(.32+.13*i),radial:0,swirl:0}))).filter(a=>a.px>=0&&a.px<width&&a.py>=0&&a.py<height);
}
