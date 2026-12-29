import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateCommission,evaluateLessonResult} from './career-quality.js';
import {makeOrder,Workshop} from './workshop.js';
import {hexRgb} from './engine.js';
import {marketUnlock,productById,buyProduct} from './shop.js';
import {journeyModel} from './player-journey.js';
import {PaperTransferSession} from './paper-transfer.js';
import {LessonSession,regionalBath} from './experience.js';
const order=makeOrder('osmanli',0),width=240,height=160,technique={colors:order.colors.map(c=>c[1]),tools:{drop:6,needle:7},distance:.5};
function fixture(kind,o=order){const colors=o.colors.map(c=>hexRgb(c[1])),p=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const r=Math.hypot(x-width/2,y-height/2),a=kind==='block'?+(x>width/2):kind==='checker'?(Math.floor(x/8)+Math.floor(y/8))%2:kind==='curve'?+(Math.sin(x*.095+y*.07+1.7*Math.sin(y*.08))>0):kind==='rings'?(r<50?+(r<25):-1):-1;
  p.set([...(a<0?[238,233,218]:colors[a]),255],(y*width+x)*4);
 }return p;}
function assess(kind,extra={}){const o=extra.order??order;return evaluateCommission({pixels:fixture(kind,o),width,height,order:o,technique,origin:'manual',worked:12,paperQuality:100,...extra});}
test('first career contract rejects blocks, checkerboard, blank, preset and imported art',()=>{for(const k of ['block','checker','blank']){const result=assess(k);assert(!result.eligible,k+' unexpectedly accepted');assert(result.score<55,k+' misleading score');}for(const origin of ['example','imported','legacy'])assert(!assess('curve',{origin}).eligible);assert(!assess('rings',{worked:1}).eligible);});
test('organic curves and small ring motifs with intentional negative space can win',()=>{for(const kind of ['curve','rings']){const e=assess(kind);assert(e.eligible,e.reason);assert(e.score>=55);assert(e.criteria.length===5);}assert(assess('rings').ratios.every(v=>v<.16));assert(!assess('rings',{paperQuality:30}).eligible);assert(!assess('curve',{technique:{colors:[order.colors[0][1]],tools:{needle:20},distance:1}}).eligible);});
test('master contract also rejects the regular checkerboard that used to score 97',()=>{const e=assess('checker',{order:makeOrder('osmanli',6)});assert(!e.eligible);assert(e.metrics.grid);});
test('career acceptance requires reviewed current commission; no duplicate payout and practice preserved',()=>{const w=new Workshop(),p=fixture('curve'),e=assess('curve');assert(!w.deliver('osmanli',p,12).ok);assert(w.deliver('osmanli',p,12,e).ok);const coins=w.state.coins;assert(!w.deliver('osmanli',p,12,e).ok);assert.equal(w.state.coins,coins);});
test('lesson rewards its actual steps and transfer, not unrelated career color targets',()=>{const l=new LessonSession('osmanli');l.start();l.observe({type:'bath',...regionalBath('osmanli')});l.observe({type:'stroke',tool:'drop',x:120,y:140,color:'#123b63'});l.observe({type:'stroke',tool:'drop',x:145,y:140,color:'#b7463d'});l.observe({type:'stroke',tool:'needle',x:190,y:140,distance:80});l.observe({type:'print',quality:100});const e=evaluateLessonResult({lesson:l,paperQuality:100});assert(l.complete);assert.equal(e.score,100);assert(e.eligible);assert.equal(e.criteria.length,2);});
test('first player guidance, hidden free panel, live lesson and dry brush, direct print',()=>{const l=new LessonSession('osmanli'),base={mode:'lesson',lesson:l,order,origin:'manual',worked:0};assert.equal(journeyModel(base).actionId,'lesson');l.start();l.observe({type:'bath',...regionalBath('osmanli')});assert.equal(journeyModel(base).title,'Renkleri yüzdür');assert.match(journeyModel({...base,needsPaint:true}).detail,/Boya bitti/);assert(!journeyModel({...base,mode:'free'}).visible);assert.equal(journeyModel({...base,mode:'career',origin:'example'}).actionId,'new');assert.equal(journeyModel({...base,mode:'career',worked:6}).actionId,'print');});
test('accessible print goes from 35 button presses to nine phase steps with full quality',()=>{const s=new PaperTransferSession();let presses=0;while(s.coverage<1&&presses<15){s.assistPhaseStep();presses++;}assert.equal(presses,9);assert.equal(s.provisionalQuality,100);assert(s.canFinish);});
test('premium purchases are progression gated but owned equipment is retained',()=>{const w=new Workshop({coins:1000});const p=productById('brush-master');assert(!marketUnlock(w.state,p));assert(!buyProduct(w.state,p.id).ok);assert.equal(w.state.coins,1000);w.state.mastery={xp:220};assert(marketUnlock(w.state,p));assert(buyProduct(w.state,p.id).ok);w.state.mastery.xp=0;assert(marketUnlock(w.state,p));});
