// Pigment is paid for once per filled tool, never again for each tiny droplet.
// A selected colour prepares a dry/pending load; the first artistic use consumes stock.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function loadCapacity(tool,brush={}){if(tool==='drop')return 3;if(tool==='broad')return 10;if(tool==='spray')return clamp(Math.round((brush.drops??7)/2+2),3,10);return 0;}
export class PaintLoad{
 constructor(){this.clear();}
 clear(){this.tool=null;this.color=null;this.remaining=0;this.capacity=0;this.material=null;this.paid=false;}
 prepare(tool,color,brush={},force=false){const cap=loadCapacity(tool,brush);if(!cap){this.clear();return false;}if(!force&&this.tool===tool&&this.color===color&&this.capacity===cap)return this.remaining>0;
  this.tool=tool;this.color=color;this.capacity=cap;this.remaining=cap;this.material=null;this.paid=false;return true;}
 rinse(tool,color,brush={}){if(!loadCapacity(tool,brush))return false;this.prepare(tool,color,brush,true);this.remaining=0;this.material=null;this.paid=false;return true;}
 get level(){return this.capacity?this.remaining/this.capacity:0;}
 use({tool,color,brush={},auto=false,acquire}){
  if(!loadCapacity(tool,brush)||typeof acquire!=='function')return null;
  if(this.tool!==tool||this.color!==color)this.prepare(tool,color,brush,true);
  if(!this.remaining){if(!auto)return null;this.prepare(tool,color,brush,true);}
  if(!this.paid){const material=acquire();if(!material)return null;this.material=material;this.paid=true;}
  const fraction=this.level;this.remaining--;return {material:this.material,fraction,remaining:this.remaining};
 }
 snapshot(){return {tool:this.tool,color:this.color,remaining:this.remaining,capacity:this.capacity,material:this.material,paid:this.paid};}
 restore(value){this.clear();if(!value||!loadCapacity(value.tool)||typeof value.color!=='string')return;const capacity=clamp(Number(value.capacity)||0,1,10);this.tool=value.tool;this.color=value.color;this.capacity=capacity;this.remaining=clamp(Number(value.remaining)||0,0,capacity);this.material=value.material??null;this.paid=!!value.paid&&!!value.material;}
}
