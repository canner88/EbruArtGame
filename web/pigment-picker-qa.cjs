// Isolated Chromium UI fixture: no user profile, external connection or user artwork.
const {app,BrowserWindow}=require('electron');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const quality=path.join(__dirname,'.quality');fs.mkdirSync(quality,{recursive:true});
app.setPath('userData',path.join(quality,'pigment-picker-qa-profile'));
let server,win,finished=false;
function done(result){if(finished)return;finished=true;console.log(JSON.stringify(result));try{fs.writeFileSync(path.join(quality,'pigment-picker-qa.json'),JSON.stringify(result,null,2));server?.close();}catch{}app.exit(result.pass?0:1);}
const fixture=`<!doctype html><html><head><meta charset="utf-8"></head><body><main id="host"></main><script type="module">
import {mountPigmentPicker,PIGMENT_FAVORITES_KEY} from '/pigment-picker.js';
localStorage.removeItem(PIGMENT_FAVORITES_KEY);
window.setup=()=>mountPigmentPicker({host:document.querySelector('main'),onPick:hex=>window.color=hex,onArm:state=>window.states.push(state),getColor:()=>window.color});
window.color='#adce34';window.states=[];window.picker=setup();window.pickerReady=true;
</script></body></html>`;
(async()=>{try{
 await app.whenReady();
 server=http.createServer((req,res)=>{if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fixture);}else if(req.url==='/pigment-picker.js'){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(fs.readFileSync(path.join(__dirname,'pigment-picker.js')));}else{res.writeHead(404);res.end();}});
 await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});
 win=new BrowserWindow({show:false,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:false,partition:'pigment-picker-qa'}});
 win.webContents.session.setPermissionRequestHandler((_w,_p,cb)=>cb(false));
 await win.loadURL('http://127.0.0.1:'+server.address().port+'/');
 const result=await win.webContents.executeJavaScript(`(async()=>{
  for(let i=0;i<100&&!window.pickerReady;i++)await new Promise(r=>setTimeout(r,25));if(!window.pickerReady)throw Error('fixture not ready');
  const id=x=>document.getElementById(x),sel=x=>document.querySelector(x),all=x=>[...document.querySelectorAll(x)];
  picker.root.open=true;id('pigmentPickerArm').click();const armed=picker.armed&&id('pigmentPickerArm').getAttribute('aria-pressed')==='true';
  const rejected=!picker.accept('bad')&&picker.armed;const picked=picker.accept('#12AB34')&&color==='#12ab34'&&!picker.armed;
  id('pigmentFavoriteName').value='Custom color';id('pigmentFavoriteAdd').click();const saved=all('.pigment-name').length===1;
  sel('.pigment-favorite-list button:nth-of-type(2)').click();sel('.pigment-favorite-list input').value='Renamed';sel('.pigment-favorite-list button').click();const renamed=sel('.pigment-name').textContent.includes('Renamed');
  picker.destroy();window.picker=setup();picker.root.open=true;const persisted=sel('.pigment-name').textContent.includes('Renamed');
  color='#ffffff';picker.refresh();sel('.pigment-name').click();const selected=color==='#12ab34';
  id('pigmentPickerArm').click();document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));const escaped=!picker.armed;
  sel('.pigment-favorite-list button:nth-of-type(3)').click();const removed=all('.pigment-name').length===0;
  for(let i=0;i<8;i++){color='#0000'+String(i).padStart(2,'0');picker.refresh();id('pigmentFavoriteAdd').click();}
  color='#ff0000';picker.refresh();const bounded=all('.pigment-name').length===8&&id('pigmentFavoriteAdd').disabled;
  const flow=JSON.stringify(states)===JSON.stringify([true,false,true,false]);picker.destroy();
  const pass=armed&&rejected&&picked&&saved&&renamed&&persisted&&selected&&escaped&&removed&&bounded&&flow;
  return {pass,armed,rejected,picked,saved,renamed,persisted,selected,escaped,removed,bounded,flow};
 })()`,true);done(result);
}catch(e){done({pass:false,error:String(e),stack:e.stack});}})();
setTimeout(()=>done({pass:false,error:'QA timeout'}),20000).unref();
