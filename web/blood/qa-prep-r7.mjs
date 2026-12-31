import assert from 'node:assert/strict';
import {prepR7Bath,prepR7Mix,prepR7Settings} from './prep-r7.mjs';
let n=0;
function eq(a,b){assert.deepEqual(a,b);n++}
eq(prepR7Bath(8,70),{valid:true,ratio:8.75,kitre:50});
eq(prepR7Bath(8,60),{valid:true,ratio:7.5,kitre:38});
eq(prepR7Bath(8,80),{valid:true,ratio:10,kitre:62});
eq(prepR7Bath(4,35),prepR7Bath(8,70));
eq(prepR7Bath(1,3.5),{valid:true,ratio:3.5,kitre:0});
eq(prepR7Bath(1,14),{valid:true,ratio:14,kitre:100});
for(const [v,g] of [[0,70],[8,0],[12.1,70],[1,20],[8,NaN],[NaN,20],[8,181],[10,10]]){assert.equal(prepR7Bath(v,g).valid,false);n++}
eq(prepR7Mix('#b94738','#cda05a',0),'#b94738');eq(prepR7Mix('#b94738','#cda05a',100),'#cda05a');
eq(prepR7Mix('#123456','#123456',53),'#123456');
eq(prepR7Mix('#000000','#ffffff',50),'#0f0f0f');eq(prepR7Mix('#ffffff','#000000',50),'#0f0f0f');
eq(prepR7Mix('#B94738','#cda05a',35),prepR7Mix('#cda05a','#b94738',65));
for(const args of [['#abc','#123456',50],['#123456','#123456',NaN],['#123456','#123456',-1]]){assert.throws(()=>prepR7Mix(...args));n++}
const draft={volume:8,grams:80,a:'#b94738',b:'#cda05a',mix:35,od:66,density:72,paper:4,mirror:true,absorb:true,observed:true};
const old=JSON.stringify(draft),patch=prepR7Settings(draft);
eq(patch,{kitre:62,od:66,density:72,customColor:prepR7Mix(draft.a,draft.b,35),customActive:true,paper:4,paperMirror:true,paperAbsorb:true,observedTiming:true});eq(JSON.stringify(draft),old);
for(const delta of [{grams:0},{od:101},{density:41.2},{paper:5},{mirror:'true'},{observed:1},{a:'javascript:evil'}]){assert.throws(()=>prepR7Settings({...draft,...delta}));n++}
console.log(JSON.stringify({passed:n,pigmentRGB:patch.customColor,referenceBath:prepR7Bath(8,70)}));
