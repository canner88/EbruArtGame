import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePigmentColor,normalizePigmentFavorites,loadPigmentFavorites,savePigmentFavorites,updatePigmentFavorites,FAVORITE_LIMIT,PIGMENT_FAVORITES_KEY} from './pigment-picker.js';
const fakeStorage=()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};};
test('only full hexadecimal pigment values, strict input and casing',()=>{
 assert.equal(normalizePigmentColor(' #AB12CD '),'#ab12cd');
 for(const v of [null,42,'#abc','rgb(3,4,5)','#123456ff','red','javascript:alert(1)'])assert.equal(normalizePigmentColor(v),null);
});
test('favorite storage heals duplicate, invalid or oversized content without mutating input',()=>{
 const source=[null,{hex:'#AA0000',name:'  test\n  '},{hex:'#aa0000',name:'duplicate'},{hex:'bad'},...Array.from({length:12},(_,i)=>({hex:'#0000'+String(i).padStart(2,'0'),name:'x'.repeat(200)}))];
 const list=normalizePigmentFavorites(source);
 assert.equal(list.length,8);assert.deepEqual(list[0],{hex:'#aa0000',name:'test'});
 assert.equal(list[1].name.length,48);assert.equal(source.length,16);
});
test('add, rename, remove, explicit max eight and duplicate prevention',()=>{
 let list=[];
 for(let i=0;i<FAVORITE_LIMIT;i++)list=updatePigmentFavorites(list,{type:'add',hex:'#0000'+String(i).padStart(2,'0')}).list;
 assert.equal(updatePigmentFavorites(list,{type:'add',hex:'#ffffff'}).reason,'full');
 assert.equal(updatePigmentFavorites(list,{type:'add',hex:'#000000'}).reason,'duplicate');
 const named=updatePigmentFavorites(list,{type:'rename',hex:'#000000',name:'Gece'});
 assert.equal(named.list[0].name,'Gece');assert.equal(list[0].name,'#000000');
 const removed=updatePigmentFavorites(named.list,{type:'remove',hex:'#000000'});
 assert.equal(removed.list.length,7);assert.equal(updatePigmentFavorites(removed.list,{type:'add',hex:'#ffffff'}).list.length,8);
});
test('local persist round trip and fail cleanly',()=>{
 const storage=fakeStorage(),list=[{hex:'#122334',name:'Mavi'}];
 assert.equal(savePigmentFavorites(list,storage),true);assert.deepEqual(loadPigmentFavorites(storage),list);
 storage.setItem(PIGMENT_FAVORITES_KEY,'invalid json');assert.deepEqual(loadPigmentFavorites(storage),[]);
 const unavailable={getItem(){throw Error('blocked');},setItem(){throw Error('quota');}};
 assert.deepEqual(loadPigmentFavorites(unavailable),[]);assert.equal(savePigmentFavorites(list,unavailable),false);
});
