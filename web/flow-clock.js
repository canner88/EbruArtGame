// Presentation and physics are separate; advance fixed simulation ticks,
// never accumulate time while resting or force an unbounded catch-up.
export class FlowClock {
 constructor(hz=60,maxSteps=3){this.step=1/hz;this.interval=1000/hz;this.maxSteps=maxSteps;this.last=null;this.lastRender=null;this.nextRender=null;this.acc=0;}
 tick(t,active){
  if(this.last===null){this.last=t;this.lastRender=t;this.nextRender=t+this.interval;return {render:true,steps:0,dt:this.step,frameDt:this.step};}
  const delta=Math.min(.1,Math.max(0,(t-this.last)/1000));this.last=t;
  this.acc=active?Math.min(this.step*this.maxSteps,this.acc+delta):0;
  if(t+.65<this.nextRender)return {render:false,steps:0,dt:this.step,frameDt:0};
  const frameDt=Math.max(.001,(t-this.lastRender)/1000);this.lastRender=t;
  this.nextRender+=this.interval;if(this.nextRender<t-.1)this.nextRender=t+this.interval;
  const steps=active?Math.min(this.maxSteps,Math.floor((this.acc+1e-7)/this.step)):0;
  this.acc=Math.max(0,this.acc-steps*this.step);
  return {render:true,steps,dt:this.step,frameDt};
 }
 reset(){this.last=null;this.lastRender=null;this.nextRender=null;this.acc=0;}
}
export const FLOW_MODES=['auto','detail','pavel'];
export const normalizeFlowMode=value=>FLOW_MODES.includes(value)?value:'auto';
