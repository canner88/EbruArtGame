import assert from 'node:assert/strict';
import {CAREER_R7_ORDERS,careerR7Initial,careerR7Evaluate,careerR7Award,careerR7Level,careerR7Purchase,careerR7Offer,careerR7Sale} from './career-r7.mjs';
let state=careerR7Initial(),order=CAREER_R7_ORDERS[0],recipe={aspect:1.5,actions:Array.from({length:6},(_,i)=>[0,.2+i*.1,.4,.09,0x123456+i,0,0,0]).flat()},events=[{type:'pigment',color:1},{type:'pigment',color:2},{type:'pigment',color:3}],m={coverage:.6,colors:6};
let a=careerR7Evaluate(order,recipe,m,events);assert(a.passed);assert(!careerR7Evaluate(order,recipe,m,[]).passed);assert(!careerR7Evaluate(order,recipe,{coverage:.01,colors:6},events).passed);
state=careerR7Award(state,order,a);assert(state);assert.equal(careerR7Level(state.xp),2);assert.equal(state.coins,24);assert(!careerR7Award(state,order,a));assert(!careerR7Purchase(state,'fine'));
state={...state,coins:100};state=careerR7Purchase(state,'fine');assert.equal(state.coins,55);assert(!careerR7Purchase(state,'fine'));assert.equal(careerR7Offer(state,state.records[0]),null);
state={...state,xp:900};const offer=careerR7Offer(state,state.records[0]);assert(offer>0);const old=state.coins;state=careerR7Sale(state,state.records[0].id);assert.equal(state.coins,old+offer);assert(!careerR7Sale(state,state.records[0].id));
console.log('Career: valid/manual gate, failed/duplicate no reward, actual level/fictional purchase, level 10 sale once, bounded progression PASS');
