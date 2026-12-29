import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const c=read('ebru-contract.json'),p=read('handcraft-poses.json');
assert.equal(c.market.items.length,33);
assert.equal(new Set(c.market.items.map(x=>x.id)).size,33);
assert.equal(c.inventoryReference.records.length,44);
assert.equal(new Set(c.inventoryReference.records.map(x=>x.id)).size,44);
const ids=new Set(c.market.items.map(x=>x.id));
for(const r of c.inventoryReference.records){assert.ok(c.inventoryReference.statusLegend[r.status]);for(const id of r.runtime)if(!id.includes(':')&&id!=='prep'&&id!=='paper-contact')assert.ok(ids.has(id),id);}
assert.equal(Object.keys(c.formats).length,6);assert.equal(Object.keys(c.floors).length,5);
assert.equal(Object.keys(c.autoStyles).length,6);assert.equal(c.scope.productionTheme,'osmanli');
assert.equal(c.replay.growth.length,48);assert.equal(c.replay.comb.length,16);
assert.deepEqual(c.replay.comb[1].impulses[2],{x:150,y:120,dx:10,dy:0,radius:5});
const bones=p.skeleton.bones.map(b=>b.name);assert.equal(bones.length,35);
assert.equal(p.clips.length,32);
assert.equal(new Set(p.clips.map(c=>[c.gesture,c.side,c.layer].join(':'))).size,32);
const src=path.join(root,'../Unreal/Plugins/Handcraft/SourceArt');
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
assert.equal(hash(path.join(src,p.skeleton.source)),p.skeleton.sha256);
console.log('Verified shared contract: 33 items, 44 references, 6 formats, 5 floors, fixed replay.');
for(const clip of p.clips){assert.equal(hash(path.join(src,clip.source)),clip.sha256);assert.equal(clip.samples.length,13);assert.ok(clip.durationSeconds>=0);for(const s of clip.samples)for(const [name,b] of Object.entries(s.bones)){assert.ok(bones.includes(name));assert.ok(b.translation.every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...b.qWXYZ)-1)<0.00001);}}
console.log('Verified pose library: 32 unique clips, 35 bind bones, 416 frames, finite normalized transforms.');
