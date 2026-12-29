// A bounded contact-front model (not an FEM cloth solver). Contact and release traverse user-selected paper edges.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const PAPER_EDGES=['top','bottom','left','right'];
export const CONTACT_COLS=16,CONTACT_ROWS=12;
const EDGE_NAMES={top:'Üst',bottom:'Alt',left:'Sol',right:'Sağ'};
export const paperEdgeName=edge=>EDGE_NAMES[edge]??EDGE_NAMES.top;
export function paperEdgeCoord(u,v,edge='top'){return edge==='bottom'?[1-v,u]:edge==='left'?[u,v]:edge==='right'?[1-u,v]:[v,u];}
export function frontContact(u,v,progress,tilt=0,edge='top'){
 const p=clamp(Number(progress)||0);if(p===0)return 0;if(p===1)return 1;
 const [along,cross]=paperEdgeCoord(u,v,edge),threshold=along+clamp(Number(tilt)||0,-1,1)*(cross-.5)*.24;
 const a=clamp((p-threshold)/.065+.5);return a*a*(3-2*a);
}
export function edgeMotion(dx,dy,edge='top',phase='place',width=1,height=1){
 const axis=edge==='left'||edge==='right',direction=edge==='bottom'||edge==='right'?-1:1,along=axis?dx/width:dy/height,across=axis?dy/height:dx/width;
 return {delta:along*direction*(phase==='lift'?-1:1),cross:across};
}
export class PaperContactFront{
 constructor(cols=CONTACT_COLS,rows=CONTACT_ROWS){this.cols=cols;this.rows=rows;this.placeEdge='top';this.liftEdge='top';const n=cols*rows;for(const k of ['attached','released','dwell','placeStress','liftStress'])this[k]=new Float32Array(n);}
 setEdge(phase,edge){if(!PAPER_EDGES.includes(edge)||!['place','lift'].includes(phase))return false;this[phase+'Edge']=edge;return true;}
 advance(phase,previous,next,elapsed,tilt=0,stress=0){const edge=this[phase+'Edge'],n=this.cols*this.rows,ms=clamp(Number(elapsed)||0,0,1000),load=clamp(stress);
  for(let i=0;i<n;i++){const u=(i%this.cols+.5)/this.cols,v=(Math.floor(i/this.cols)+.5)/this.rows,a=frontContact(u,v,previous,tilt,edge),b=frontContact(u,v,next,tilt,edge),movement=Math.abs(b-a);
   if(phase==='place'){this.attached[i]=Math.max(this.attached[i],b);this.dwell[i]+=(a+b)*.5*ms;this.placeStress[i]=Math.min(1,this.placeStress[i]+load*movement);}
   else if(phase==='lift'){this.released[i]=Math.max(this.released[i],b);this.dwell[i]+=(1-(a+b)*.5)*ms;this.liftStress[i]=Math.min(1,this.liftStress[i]+load*movement);}
  }
 }
 get coverage(){return this.attached.reduce((a,b)=>a+b,0)/this.attached.length;}
 get releasedFraction(){return this.released.reduce((a,b)=>a+b,0)/this.released.length;}
 snapshot(){return {cols:this.cols,rows:this.rows,placeEdge:this.placeEdge,liftEdge:this.liftEdge,coverage:Array.from(this.attached),release:Array.from(this.released),dwellMs:Array.from(this.dwell,v=>Math.round(v)),placeStress:Array.from(this.placeStress,v=>clamp(v)),liftStress:Array.from(this.liftStress,v=>clamp(v))};}
}
export function validContactProfile(profile){const {cols,rows}=profile??{};return Number.isInteger(cols)&&Number.isInteger(rows)&&cols>0&&rows>0&&cols*rows<=1024&&['coverage','release','dwellMs','placeStress','liftStress'].every(k=>Array.isArray(profile[k])&&profile[k].length===cols*rows&&profile[k].every(Number.isFinite));}
