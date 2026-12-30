import test from 'node:test';import assert from 'node:assert/strict';import {TRAY_FLOORS,normalizeTrayFloor,trayFloorPixel} from './tray-floor.js';
test('five deterministic distinct floor materials, invalid keys fall back to wood',()=>{assert.equal(Object.keys(TRAY_FLOORS).length,5);assert.equal(normalizeTrayFloor('bad'),'wood');const samples=Object.keys(TRAY_FLOORS).map(k=>trayFloorPixel(k,56,92,768,512,.2));assert.equal(new Set(samples.map(v=>v.join(','))).size,5);for(const k of Object.keys(TRAY_FLOORS)){const a=trayFloorPixel(k,5,17,768,512,.1),b=trayFloorPixel(k,144,192,768,512,-.3);assert.notDeepEqual(a,b);assert(a.every(v=>v>=0&&v<=255));assert.equal(a[3],255);assert.deepEqual(a,trayFloorPixel(k,5,17,768,512,.1));}});

test('R3 wood grain is visible but avoids strong periodic laminate stripes and resolution-dependent scale',()=>{
 let total=0,square=0,adjacent=0,count=0,min=255,max=0;
 for(let y=0;y<512;y+=16)for(let x=0;x<768;x++){
  const v=trayFloorPixel('wood',x,y,768,512,0)[0];total+=v;square+=v*v;min=Math.min(min,v);max=Math.max(max,v);count++;
  if(x>0)adjacent+=Math.abs(v-trayFloorPixel('wood',x-1,y,768,512,0)[0]);
 }
 const sd=Math.sqrt(square/count-(total/count)**2);
 assert.ok(sd>2&&sd<5,'wood tonal structure remains visible, not strong laminate');
 assert.ok(max-min>=10&&max-min<=25);
 assert.ok(adjacent/count<.75,'avoid high contrast repetitive fine lines');
 assert.deepEqual(trayFloorPixel('wood',154,122,768,512,.1),trayFloorPixel('wood',308,244,1536,1024,.1));
});