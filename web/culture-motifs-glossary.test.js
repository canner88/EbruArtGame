import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import {MOTIFS,findMotif,createMotifGuide,GUIDE_ROLE_COLORS} from './culture-motifs.js';
import {GLOSSARY,REGIONS,CATEGORIES,filterGlossary,compareGlossary} from './culture-glossary.js';
const db=JSON.parse(fs.readFileSync(new URL('./culture-atlas.json',import.meta.url),'utf8'));
test('20 distinct original normalized placement guides with valid atlas sources',()=>{
 assert.deepEqual(Object.keys(MOTIFS).sort(),Object.keys(db.profiles).sort());
 const ids=new Set();
 for(const [region,items] of Object.entries(MOTIFS)){assert.equal(items.length,2);for(const m of items){assert(!ids.has(m.id));ids.add(m.id);assert.equal(findMotif(region,m.id),m);assert(m.instructions.length>50);assert(m.paths.length>=3);for(const p of m.paths){assert(p.role in GUIDE_ROLE_COLORS);assert(p.points.length>=2);assert(p.points.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=1&&y>=0&&y<=1));}assert(m.sources.every(id=>db.sources[id]));}}
 assert.equal(ids.size,20);
});
test('optional guide renders only two non-interactive translucent geometry layers on water; no texture changes',()=>{
 const texture=new THREE.Texture(),water=new THREE.Mesh(new THREE.PlaneGeometry(9.03,6.06),new THREE.MeshBasicMaterial({map:texture}));water.rotation.x=-Math.PI/2;water.position.y=.258;const a=createMotifGuide(water);
 assert.equal(a.active,null);assert(!a.group.visible);a.setTheme('osmanli');assert.equal(a.show('iran','ibri-border'),false);assert(a.show('osmanli','iznik-flower'));assert.equal(a.active.key,'osmanli');assert.equal(a.group.children.length,2);assert(a.group.visible);assert.equal(water.material.map,texture);
 const meshes=[...a.group.children];for(const m of meshes){assert(m.material.transparent);assert(!m.material.depthWrite);assert(!m.castShadow);assert(m.geometry.getAttribute('position').count>0);m.geometry.computeBoundingBox();assert(m.geometry.boundingBox.min.x>=-9.03/2-.001&&m.geometry.boundingBox.max.x<=9.03/2+.001);assert(m.geometry.boundingBox.min.y>=-6.06/2-.001&&m.geometry.boundingBox.max.y<=6.06/2+.001);}
 const ray=new THREE.Raycaster(new THREE.Vector3(0,10,0),new THREE.Vector3(0,-1,0));water.updateMatrixWorld(true);assert(ray.intersectObject(water,true).every(h=>h.object===water));let disposed=0;meshes.forEach(x=>x.geometry.addEventListener('dispose',()=>disposed++));a.setTheme('japon');assert.equal(disposed,2);assert.equal(a.active,null);assert(!a.group.visible);assert(a.show('japon','sumi-rings'));a.setOpacity(.5);assert(a.group.children.every(x=>x.material.opacity<.5));a.dispose();assert.equal(water.children.length,0);assert.equal(water.material.map,texture);
});
test('glossary contains sourced cards in all regions, Turkish tolerant search, region/type filter and 3-card comparison',()=>{
 assert(GLOSSARY.length>=30);assert(new Set(GLOSSARY.map(x=>x.id)).size===GLOSSARY.length);
 for(const c of GLOSSARY){assert(c.region in REGIONS);assert(c.type in CATEGORIES);assert(c.sources.length&&c.sources.every(id=>db.sources[id]));assert(c.meaning&&c.use&&c.limit);}
 for(const k of Object.keys(db.profiles))assert(filterGlossary({region:k}).length>=4,k);
 assert(filterGlossary({query:'KITRE',region:'osmanli'}).some(c=>c.id==='kitre'));assert(filterGlossary({query:'ABRI',region:'iran'}).some(c=>c.id==='abri'));assert(filterGlossary({region:'japon',type:'material'}).every(c=>c.region==='japon'&&c.type==='material'));assert.equal(filterGlossary({query:'zqxnotfound'}).length,0);
 assert.deepEqual(compareGlossary(['kitre','kitre','washi','inkstone','od','unknown']).map(c=>c.id),['kitre','washi','inkstone']);
});
test('four added contemporary fiction profiles are distinct and sourced without invented ebru traditions',()=>{
 const existing=['osmanli','iran','cin','japon','hint','arabic'];
 const fiction=['italya','meksika','afrika','amerika'];
 assert.deepEqual(Object.keys(db.profiles),[...existing,...fiction]);
 assert(!db.profiles.kore&&!db.profiles.izlanda&&!db.profiles.irlanda);
 for(const key of fiction){
   const p=db.profiles[key];assert.equal(p.fictional,true);
   assert(/kurmaca/i.test(p.tradition));assert(/kurmaca/i.test(p.title));
   assert(p.sources.length>=2&&p.sources.every(id=>db.sources[id]));
   assert(p.artists.every(row=>row.length===3&&!!db.sources[row[2]]));
   const glossary=filterGlossary({region:key});assert.equal(glossary.length,4);
   assert.deepEqual([...new Set(glossary.map(c=>c.type))].sort(),Object.keys(CATEGORIES).sort());
   assert(glossary.every(c=>/oyun/.test(c.term)&&c.limit.length>30));
   assert(MOTIFS[key].every(m=>/kurmaca/i.test(m.title)));
 }
 assert(/Ghana/.test(db.profiles.afrika.tradition)&&/Mali/.test(db.profiles.afrika.tradition));
 assert(/temsil etmez/.test(db.profiles.afrika.tradition));
});
test('all added motifs build and clear the same non-pigment guide geometry',()=>{
 const texture=new THREE.Texture(),water=new THREE.Mesh(new THREE.PlaneGeometry(9.03,6.06),new THREE.MeshBasicMaterial({map:texture}));const a=createMotifGuide(water);
 for(const key of ['italya','meksika','afrika','amerika']){
   a.setTheme(key);
   for(const m of MOTIFS[key]){assert(a.show(key,m.id));assert.equal(a.group.children.length,2);assert(a.group.children.every(x=>x.geometry.getAttribute('position').count>0));assert.equal(water.material.map,texture);a.clear();}
 }
 a.dispose();assert.equal(water.children.length,0);
});
