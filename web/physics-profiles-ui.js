import {PhysicsProfileBook,FLOW_PROFILE_LIMIT,compareFlowSettings,validateFlowSettings} from './physics-profiles.js';
import {THEMES} from './themes.js';
const CSS=`
#namedFlowProfiles{grid-column:1/-1;margin-top:12px;padding:12px;border:1px solid #64778060;border-radius:12px;background:#15292f;min-width:0}
#namedFlowProfiles>summary{font-size:13px;color:#e7cca4;cursor:pointer;font-weight:650}
#namedFlowProfiles .flowprofile-note{font-size:11px;color:#b2c5c8;margin:7px 0;line-height:1.4}
#namedFlowProfiles .flowprofile-input{width:100%;box-sizing:border-box;border:1px solid #516c76;background:#1b343c;color:#eff3f1;padding:7px;border-radius:6px;font:inherit;font-size:12px}
#namedFlowProfiles .flowprofile-row{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0;align-items:end}
#namedFlowProfiles .flowprofile-row>*{flex:1;min-width:100px}
#namedFlowProfiles .flowprofile-row label{display:block;margin:0;font-size:11px}
#namedFlowProfiles .flowprofile-row .button{padding:6px;min-height:34px;font-size:11px}
#namedFlowProfiles button:disabled{opacity:.5}
#namedFlowProfiles .flowprofile-status{font-size:11px;line-height:1.4;color:#f1d19c;min-height:22px;margin:6px 0}
#namedFlowProfiles .flowprofile-table{width:100%;border-collapse:collapse;color:#dbe8e9;font-size:11px}
#namedFlowProfiles .flowprofile-table th,#namedFlowProfiles .flowprofile-table td{padding:4px;border-bottom:1px solid #57788055;text-align:right;white-space:nowrap}
#namedFlowProfiles .flowprofile-table th:first-child,#namedFlowProfiles .flowprofile-table td:first-child{text-align:left;white-space:normal}
#namedFlowProfiles .flowprofile-table th{font-weight:650;color:#e7cca4}
#namedFlowProfiles .flowprofile-scroll{overflow:auto}
#namedFlowProfiles .flowprofile-table .flowprofile-delta{color:#b1e0db}
`;
const percent=v=>Math.round(v*100)+'%';
const number=v=>Number(v).toFixed(2).replace('.',',');
const delta=v=>(v>.0001?'+':'')+number(v*100)+' puan';
const DERIVED=[['mobility','Akış hareketliliği'],['visc','Düşey/yatay direnç (viskozite)'],['damping','Sönüm'],['vorticity','Girdap'],['settle','Durulma süresi'],['spread','Yüzey yayılımı'],['waveGain','Dalga etkisi'],['growthTime','Damla büyüme katsayısı']];
export function mountPhysicsProfiles({host=document.getElementById('bathDetails'),getTheme=()=> 'osmanli',getPhysics=()=>null,onApply=()=>{},storage}={}){
 if(typeof host==='string')host=document.querySelector(host);
 if(!host)throw new Error('Physics profiles host missing');
 let actualStorage=storage;try{if(actualStorage===undefined)actualStorage=globalThis.localStorage;}catch{}
 const book=new PhysicsProfileBook(actualStorage),style=document.createElement('style');style.textContent=CSS;document.head.append(style);
 const root=document.createElement('details');root.id='namedFlowProfiles';root.innerHTML=`
 <summary>Akışkanlık profillerim</summary>
 <p class="flowprofile-note" data-flowprofile="count"></p>
 <p class="flowprofile-note">Bu atölyenin yedi canlı banyo değeri birlikte kaydedilir. Hazırlık reçetesi ve hazır fizik profillerinden bağımsızdır; yalnızca Yükle seçtiğinde teknede uygulanır.</p>
 <div class="flowprofile-row"><label>Profil adı<input class="flowprofile-input" type="text" maxlength="48" placeholder="Ör. Yavaş firuze akışı" data-flowprofile="name"></label><button type="button" class="button primary" data-flowprofile="save">Yeni profil kaydet</button></div>
 <div class="flowprofile-row"><label>Bu atölyedeki kayıtlar<select class="flowprofile-input" data-flowprofile="select"></select></label><button type="button" class="button subtle" data-flowprofile="load">Yükle</button></div>
 <div class="flowprofile-row"><button type="button" class="button subtle" data-flowprofile="overwrite" title="Seçili profilin yedi değerini anlık ayarlarla değiştir">Anlık ayarlarla güncelle</button><button type="button" class="button subtle" data-flowprofile="rename" title="Ad alanındaki yeni adı seçili profile ata; değerler değişmez">Adı değiştir</button><button type="button" class="button subtle" data-flowprofile="remove">Seçili profili sil</button></div>
 <p class="flowprofile-status" data-flowprofile="status" role="status" aria-live="polite"></p>
 <p class="flowprofile-note"><b>Karşılaştırma</b> · İki kayıt ve canlı değerler. Fark sütunu B eksi A, yüzde puandır. Fizik çıktıları model katsayılarıdır; gerçek laboratuvar ölçümü değildir.</p>
 <div class="flowprofile-row"><label>Profil A<select class="flowprofile-input" data-flowprofile="compareA"></select></label><label>Profil B<select class="flowprofile-input" data-flowprofile="compareB"></select></label></div>
 <div class="flowprofile-scroll"><table class="flowprofile-table"><thead><tr><th>Değer</th><th>A</th><th>B</th><th>Anlık</th><th>Fark</th></tr></thead><tbody data-flowprofile="rows"></tbody></table>
 <table class="flowprofile-table"><thead><tr><th>Fizik davranışı</th><th>A</th><th>B</th><th>Anlık</th></tr></thead><tbody data-flowprofile="derived"></tbody></table></div>`;
 host.append(root);
 const el=k=>root.querySelector('[data-flowprofile="'+k+'"]'),option=(value,label)=>{const o=document.createElement('option');o.value=value;o.textContent=label;return o;};
 let lastTheme=null,deletePending=null;
 const selected=()=>book.load(el('select').value,getTheme());
 function status(message){el('status').textContent=message??'';}
 function buttons(){const p=selected(),live=validateFlowSettings(getPhysics());el('save').disabled=!live||book.readError;for(const k of ['load','overwrite','rename','remove'])el(k).disabled=!p||(k!=='load'&&book.readError)||(k==='overwrite'&&!live);}
 function resetDelete(){deletePending=null;el('remove').textContent='Seçili profili sil';}
 function chooseRows(select,records,isCompare,preferred){
  const existing=preferred??select.value;
  select.replaceChildren(option('',isCompare?'Anlık ayarlar':'Bir profil seç'));
  for(const r of records)select.append(option(r.id,r.name));
  select.value=records.some(r=>r.id===existing)?existing:'';
 }
 function compare(){
  const theme=getTheme(),live=validateFlowSettings(getPhysics());
  const A=book.load(el('compareA').value,theme)?.settings??live,B=book.load(el('compareB').value,theme)?.settings??live;
  const report=compareFlowSettings(A,B,live,theme),body=el('rows'),derived=el('derived');body.replaceChildren();derived.replaceChildren();
  if(!report){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=5;td.textContent='Canlı fizik değerleri henüz hazır değil.';tr.append(td);body.append(tr);buttons();return;}
  function row(parent,values,diff=false){const tr=document.createElement('tr');values.forEach((value,i)=>{const td=document.createElement('td');td.textContent=value;if(diff&&i===4)td.className='flowprofile-delta';tr.append(td);});parent.append(tr);}
  for(const r of report.rows)row(body,[r.label,percent(r.a),percent(r.b),percent(r.live),delta(r.difference)],true);
  for(const [key,label]of DERIVED)row(derived,[label,...report.derived.map(p=>number(p[key]))]);
  buttons();
 }
 function refresh(preferred){
  const theme=getTheme(),changed=lastTheme!==theme;lastTheme=theme;
  if(changed){el('name').value='';resetDelete();status('');}
  const list=book.list(theme);
  chooseRows(el('select'),list,false,changed?(preferred??''):preferred);
  chooseRows(el('compareA'),list,true,changed?'':undefined);
  chooseRows(el('compareB'),list,true,changed?'':undefined);
  el('count').textContent=(THEMES[theme]?.name??theme)+' · '+list.length+' atölye profili · '+book.list().length+'/'+FLOW_PROFILE_LIMIT+' toplam';
  if(book.readError)status('Yerel profil kayıtları okunamadı; mevcut verinin üzerine yazılmayacak.');
  compare();
 }
 function after(result){resetDelete();if(result.ok){refresh(result.profile?.id??'');if(result.profile){el('name').value=result.profile.name;el('compareA').value=result.profile.id;compare();}}status(result.message);}
 el('save').addEventListener('click',()=>after(book.save(el('name').value,getTheme(),getPhysics())));
 el('select').addEventListener('change',()=>{resetDelete();const p=selected();el('name').value=p?.name??'';if(p)el('compareA').value=p.id;compare();status(p?'Profil seçildi; henüz tekneye uygulanmadı.':'');});
 el('load').addEventListener('click',()=>{const p=selected();if(!p)return;resetDelete();try{if(onApply(p)===false){status('Profil uygulanamadı; çalışma teknesi değişmedi.');return;}compare();status(p.name+' · Yedi fizik değeri uygulandı.');}catch{status('Profil uygulanamadı. Tekne ayarlarını kontrol et.');}});
 el('overwrite').addEventListener('click',()=>{const p=selected();if(p)after(book.overwrite(p.id,getTheme(),getPhysics()));});
 el('rename').addEventListener('click',()=>{const p=selected();if(p)after(book.rename(p.id,getTheme(),el('name').value));});
 el('remove').addEventListener('click',()=>{const p=selected();if(!p)return;if(deletePending!==p.id){deletePending=p.id;el('remove').textContent='Silme işlemini onayla';status('Sadece '+p.name+' profili silinecek. Tekrar basarak onayla.');return;}after(book.remove(p.id,getTheme()));});
 for(const k of ['compareA','compareB'])el(k).addEventListener('change',compare);
 root.addEventListener('toggle',()=>{if(root.open)refresh();});
 host.addEventListener('input',e=>{if(!root.contains(e.target)&&root.open)compare();});
 host.addEventListener('change',e=>{if(!root.contains(e.target)&&root.open)compare();});
 refresh();
 return {refresh,root,book};
}
