// Presentation scale is independent of pigment resolution and the fixed fluid timestep.
export const DISPLAY_LEVELS=Object.freeze([1,.86,.72,.58]);
export const DISPLAY_MODES=Object.freeze(['auto','high','performance']);
export const normalizeDisplayMode=v=>DISPLAY_MODES.includes(v)?v:'auto';
export class PresentationQuality{
 constructor(mode='auto'){this.mode=normalizeDisplayMode(mode);this.level=0;this.slow=0;this.good=0;this.lastChange=-Infinity;this.setMode(mode);}
 get scale(){return DISPLAY_LEVELS[this.level];}
 get environmentQuality(){return this.level>=2?'low':'high';}
 setMode(mode){this.mode=normalizeDisplayMode(mode);this.level=this.mode==='performance'?2:0;this.slow=0;this.good=0;this.lastChange=-Infinity;return this.scale;}
 update(dt,active,time){if(this.mode!=='auto')return false;if(!active){this.slow=0;this.good=Math.min(100,this.good+1);}
 else if(dt>.0215){this.slow++;this.good=0;}else if(dt<.0205){this.good++;this.slow=Math.max(0,this.slow-1);}else{this.slow=Math.max(0,this.slow-1);this.good=0;}
 if(time-this.lastChange<650)return false;
 if(active&&this.slow>=7&&this.level<DISPLAY_LEVELS.length-1){this.level++;this.slow=0;this.good=0;this.lastChange=time;return true;}
 if(this.good>=(active?80:100)&&this.level>0){this.level--;this.slow=0;this.good=0;this.lastChange=time;return true;}return false;}
}
