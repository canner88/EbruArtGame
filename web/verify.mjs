// Local, low-context QA gate; no network or remote writes.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const cwd=dirname(fileURLToPath(import.meta.url)),out=join(cwd,'.quality');mkdirSync(out,{recursive:true});
function run(name,args){const start=Date.now();const r=spawnSync(process.execPath,args,{cwd,encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024});const log=(r.stdout||'')+'\n'+(r.stderr||'')+'\n'+(r.error?.message||'');writeFileSync(join(out,name+'.log'),log);return {name,ok:r.status===0&&!r.error,exit:r.status,ms:Date.now()-start,log:'.quality/'+name+'.log'};}
const test=run('tests',['--test','--test-reporter=dot',...readdirSync(cwd).filter(f=>f.endsWith('.test.js')).sort()]);
const build=run('build',['node_modules/vite/bin/vite.js','build']);
const artifact=existsSync(join(cwd,'dist','index.html'));const git=spawnSync('git',['rev-parse','--short','HEAD'],{cwd,encoding:'utf8'});
const result={schema:1,project:'Ebru Atlası',timestamp:new Date().toISOString(),baseCommit:git.status===0?git.stdout.trim():null,automatedGate:test.ok&&build.ok&&artifact?'PASS':'FAIL',checks:[test,build],artifact:artifact?'dist/index.html':null,manualGate:'REQUIRED: browser playtest, user visual review, performance and device check'};
writeFileSync(join(out,'last-run.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));process.exit(result.automatedGate==='PASS'?0:1);
