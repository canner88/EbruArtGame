import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const qa=resolve(root,'web/.quality'), gpu=resolve(root,'Unreal/Saved/Automation');
function web(file){
 const row=readFileSync(resolve(qa,file),'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(s=>JSON.parse(s)).reverse().find(r=>r.value?.startsWith?.('Ebru G2g '));
 if(!row)throw Error('Missing G2g: '+file);
 return JSON.parse(row.value.slice(9)).repeat;
}
function ue(folder){
 const report=JSON.parse(readFileSync(resolve(gpu,folder,'index.json'),'utf8').replace(/^\uFEFF/,''));
 if(report.failed || report.succeeded<8)throw Error('Incomplete GPU tests');
 const msg=report.tests.flatMap(t=>t.entries).map(e=>e.event.message).find(s=>s.startsWith('G2g:'));
 return Number(msg.match(/reference drift ([\d.]+)%/)[1])/100;
}
const a=web('g2g-web-before.jsonl'),b=web('desktop-p0-hd-last-run.jsonl');
const rows=[['Unreal · kırmızı alan / daire',ue('P0-Before'),ue('P0-After')],['Web · görünür kırmızı / daire',a.circleError,b.circleError],['Web · ilk kareye göre kayıp',a.drift,b.drift]];
function pct(n){if(!Number.isFinite(n))throw Error('Missing measurement');return '%'+(100*n).toFixed(4).replace('.',',')}
function panel(file,label){return '<figure><img src="data:image/png;base64,'+readFileSync(file).toString('base64')+'"><figcaption>'+label+'</figcaption></figure>'}
const html=`<!doctype html><html lang=tr><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Ebru Atlası · P0</title><style>body{background:#faf6ef;color:#203f40;max-width:1050px;margin:4% auto;padding:1rem;font:17px/1.5 system-ui}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(285px,1fr));gap:12px}img,table{width:100%}figure{margin:0}th,td{text-align:left;padding:8px;border-bottom:1px solid #cdc4b2}a{color:#90411c}</style>
<b>EBRU ATLASI / P0</b><h1>12 damlada kırmızı alan korunuyor mu?</h1>
<p>512 × 384 · İlk daire (215,190), yarıçap 70 piksel. 65 piksel uzaklıkta eşit açılı 12 mavi damla, son yarıçap 19 piksel. Hedef sapma en fazla %1.</p>
<table><tr><th>Ölçüm</th><th>Önce</th><th>Sonra</th><th>Hedef</th></tr>${rows.map(([n,x,y])=>'<tr><td>'+n+'</td><td>'+pct(x)+'</td><td>'+pct(y)+'</td><td>'+(y<=.01?'Sağlandı':'Açık')+'</td></tr>').join('')}</table>
<p>Referans alan π × 70². Unreal film tamponunu, web siyah fondaki kırmızı kanal farkını ölçer. Bu ölçümler doğrudan pigment kütlesini kanıtlamaz. Web renk karışımı göstergesi ${a.mixed.toFixed(1)} → ${b.mixed.toFixed(1)}.</p>
<section>${panel(resolve(gpu,'P0-Before/repeated.png'),'Unreal · önce')}${panel(resolve(gpu,'G2g-Lab/02-limited-cubic.png'),'Unreal · sonra')}</section>
<section>${panel(resolve(qa,'g2g-web-after.png'),'Web · sonra')}${panel(resolve(qa,'g2g-web-comb.png'),'Web · tarak sonrası')}</section>
<h2>Gerçek çekimle kontrol bekliyor</h2><p><a href="https://www.youtube.com/watch?v=VfamHhme-Sc&t=13s">Mayu Silk Art · 00:13 · komşu lekeler</a> · <a href="https://www.youtube.com/watch?v=VfamHhme-Sc&t=147s">02:27 · tarak</a>. Proje notlarındaki referanslar. Boya yükü bilinmiyor. Eşzamanlı video kıyası ve görsel kabul henüz yapılmadı.</p></html>`;
writeFileSync(resolve(gpu,'P0-After/karsilastirma.html'),html);
console.table(rows);

