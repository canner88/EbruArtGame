import test from 'node:test';
import assert from 'node:assert/strict';
import {THEME_KEYS} from './themes.js';
import {surfaceMotion,filmTraits} from './film-flow.js';
import {regionalPhysics} from './regional-physics.js';
import {PhysicsProfileBook,validateFlowSettings,compareFlowSettings,describeFlowSettings,FLOW_PROFILE_KEY,FLOW_PROFILE_LIMIT,FLOW_SETTING_KEYS} from './physics-profiles.js';
const E={fluidity:.42,eddy:.14,tension:.77,wave:0,mix:1,kitre:.60,od:.51};
function storage(initial=[]){const map=new Map(initial);return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};}
test('strict seven scalar fields, no coercion or silent defaults; unrelated fields not persisted',()=>{
 assert.deepEqual(validateFlowSettings({...E,secret:'ignore',mode:'test'}),E);assert.deepEqual(Object.keys(validateFlowSettings(E)),FLOW_SETTING_KEYS);assert.equal(validateFlowSettings({...E,mix:'0.4'}),null);assert.equal(validateFlowSettings({...E,wave:Infinity}),null);assert.equal(validateFlowSettings({...E,kitre:-.001}),null);assert.equal(validateFlowSettings({...E,od:1.001}),null);const missing={...E};delete missing.eddy;assert.equal(validateFlowSettings(missing),null);assert.equal(validateFlowSettings([E]),null);assert.equal(validateFlowSettings(null),null);
});
test('all ten ateliers save same name independently and roundtrip exactly, leaving old global preset untouched',()=>{
 const s=storage([['ebru-physics-v1','{"fluidity":0.9}'],['ebru-mix-v1','0.8'],['ebru-prep-recipes-v1','[]']]),book=new PhysicsProfileBook(s);assert.equal(THEME_KEYS.length,10);
 for(const [i,theme]of THEME_KEYS.entries()){const p={...E,fluidity:i/10};assert(book.save('  Benim   akışım  ',theme,p).ok);}
 assert.equal(book.list().length,10);assert.equal(s.map.get('ebru-physics-v1'),'{"fluidity":0.9}');assert.equal(s.map.get('ebru-mix-v1'),'0.8');assert.equal(s.map.get('ebru-prep-recipes-v1'),'[]');
 const reload=new PhysicsProfileBook(s);for(const [i,theme]of THEME_KEYS.entries()){const [r]=reload.list(theme);assert.equal(r.name,'Benim akışım');assert.deepEqual(r.settings,{...E,fluidity:i/10});assert.equal(reload.load(r.id,theme).settings.od,.51);}
 const [r]=reload.list('amerika');r.settings.way=99;r.settings.od=.2;assert.equal(reload.load(r.id,'amerika').settings.od,.51);assert.equal(reload.load(r.id,'amerika').settings.way,undefined);
});
test('duplicate names are rejected unless selected profile is explicitly overwritten; rename preserves values; cross-theme write rejected',()=>{
 const s=storage(),book=new PhysicsProfileBook(s);const a=book.save('İnce akış','italya',E).profile,b=book.save('Dingin','italya',{...E,eddy:.8}).profile;
 assert.equal(book.save('ince akış','italya',{...E,fluidity:1}).code,'duplicate');assert.deepEqual(book.load(a.id,'italya').settings,E);
 assert.equal(book.rename(a.id,'italya','Dingin').code,'duplicate');assert(book.rename(a.id,'italya','Cam akışı').ok);assert.equal(book.load(a.id,'italya').name,'Cam akışı');assert.deepEqual(book.load(a.id,'italya').settings,E);
 assert(!book.overwrite(a.id,'afrika',{...E,fluidity:1}).ok);assert(!book.remove(a.id,undefined).ok);assert(!book.rename(a.id,'afrika','Başka').ok);
 assert(book.overwrite(a.id,'italya',{...E,fluidity:1}).ok);assert.equal(book.load(a.id,'italya').settings.fluidity,1);assert.equal(book.load(b.id,'italya').settings.eddy,.8);
 assert(book.remove(a.id,'italya').ok);assert.equal(book.load(a.id,'italya'),null);assert.equal(new PhysicsProfileBook(s).list('italya').length,1);
});
test('legacy arrays/flat or nested physics migrate valid records and skip malformed/unknown/duplicate entries',()=>{
 const s=storage([[FLOW_PROFILE_KEY,JSON.stringify([{name:'Eski',theme:'osmanli',...E},{name:'eski',theme:'osmanli',...E},{name:'İkinci',theme:'iran',physics:{fluidity:.4,eddy:.3,tension:.2,wave:.1},mix:.3,kitre:.5,od:.7},{name:'Bozuk',theme:'osmanli',...E,mix:4},{name:'Bilinmeyen',theme:'kore',...E},{name:'Eksik',theme:'afrika',settings:{mix:.2}},{name:'Kötü id',theme:'amerika',id:'../../',settings:E}])]]);
 const b=new PhysicsProfileBook(s);assert.equal(b.list().length,2);const id=b.list('osmanli')[0].id;assert.equal(new PhysicsProfileBook(s).list('osmanli')[0].id,id);assert.equal(b.list('iran')[0].settings.od,.7);
 assert(b.save('Yeni','meksika',E).ok);const persisted=JSON.parse(s.map.get(FLOW_PROFILE_KEY));assert.equal(persisted.version,1);assert.equal(persisted.profiles.length,3);
});
test('malformed/future storage and failed writes preserve user data; new saves obey capacity',()=>{
 for(const raw of ['{broken','{"version":9,"profiles":[]}','0']){const s=storage([[FLOW_PROFILE_KEY,raw]]),book=new PhysicsProfileBook(s);assert(book.readError);assert.equal(book.save('Yeni','italya',E).code,'storage');assert.equal(s.map.get(FLOW_PROFILE_KEY),raw);}
 const s=storage(),book=new PhysicsProfileBook(s);for(let i=0;i<FLOW_PROFILE_LIMIT;i++)assert(book.save('P '+i,'amerika',E).ok);assert.equal(book.save('Fazla','afrika',E).code,'limit');assert.equal(book.list().length,FLOW_PROFILE_LIMIT);
 const safe=new PhysicsProfileBook({getItem:k=>s.map.get(k),setItem(){throw Error('quota');}}),[r]=safe.list('amerika');assert.equal(safe.remove(r.id,'amerika').code,'storage');assert.equal(safe.list().length,FLOW_PROFILE_LIMIT);assert.equal(new PhysicsProfileBook().save('X','afrika',E).code,'storage');
});
test('comparison includes two named profiles, live sliders, signed differences and exact shared engine regional values',()=>{
 const a={...E,fluidity:.2,eddy:.1},b={...E,fluidity:.8,eddy:.9},live={...E,fluidity:.5,tension:.55},r=compareFlowSettings(a,b,live,'amerika');assert.equal(r.rows.length,7);assert.equal(r.rows.find(x=>x.key==='fluidity').live,.5);assert(Math.abs(r.rows.find(x=>x.key==='fluidity').difference-.6)<1e-9);assert(r.derived[1].mobility>r.derived[0].mobility);assert(r.derived[1].vorticity>r.derived[0].vorticity);assert.notEqual(r.derived[2].spread,r.derived[0].spread);
 const expected=regionalPhysics('amerika',surfaceMotion({kitre:live.kitre,od:live.od},live.mix,live));const d=describeFlowSettings(live,'amerika');assert.equal(d.mobility,expected.mobility);assert.equal(d.waveGain,filmTraits(live).waveGain);assert.equal(d.growthTime,filmTraits(live).growthTime);assert.notEqual(describeFlowSettings(live,'osmanli').mobility,d.mobility);assert.equal(compareFlowSettings({...a,fluidity:'0.2'},b,live,'amerika'),null);
});
