const { app, BrowserWindow } = require('electron');
const { join } = require('node:path');
const { mkdirSync, appendFileSync, writeFileSync } = require('node:fs');
const { pathToFileURL } = require('node:url');

app.setName('Ebru Atlas');
app.commandLine.appendSwitch('force_high_performance_gpu');
const qa = process.argv.includes('--qa-smoke');
const qaDetail = qa && process.argv.includes('--qa-detail');
const qaUltra = qa && process.argv.includes('--qa-ultra');
const qaPhysics = qa && process.argv.includes('--qa-physics-only');
const qaSoak = qa && process.argv.includes('--qa-soak');
const qaR3Long = qaSoak && process.argv.includes('--qa-r3-long');
const qaWorkbench=qa&&process.argv.includes('--qa-workbench');
const requestedFormat=process.argv.find(a=>a.startsWith('--tray-format='))?.split('=')[1];const trayFormat=['classic','a4','a4p','wide','fourthree','square'].includes(requestedFormat)?requestedFormat:null;
const playtest = !qa && process.argv.includes('--playtest');
const playtestV2=playtest&&process.argv.includes('--workbench-v2');
const playtestV3=playtest&&process.argv.includes('--workbench-v3');
const playtestV4=playtest&&process.argv.includes('--workbench-v4');
const playtestV5=playtest&&process.argv.includes('--workbench-v5');
const playtestV6=playtest&&process.argv.includes('--workbench-v6');
const playtestV7=playtest&&process.argv.includes('--workbench-v7');
const playtestV8=playtest&&process.argv.includes('--workbench-v8');
const playtestV9=playtest&&process.argv.includes('--workbench-v9');
const playtestV10=playtest&&process.argv.includes('--workbench-v10');
const playtestV11=playtest&&process.argv.includes('--workbench-v11');
const demoStyle=process.argv.find(a=>a.startsWith('--demo-style='))?.split('=')[1];
if(!qa&&!playtest&&!app.requestSingleInstanceLock()){app.quit();return;}
const quality = join(__dirname, '.quality');
mkdirSync(quality, { recursive: true });
if(qa||playtest){const qaPath=join(quality,qa?(process.argv.includes('--qa-fresh')?'electron-qa-r3-'+process.pid:'electron-qa-profile'):playtestV11?'electron-playtest-workbench-v11-profile':playtestV10?'electron-playtest-workbench-v10-profile':playtestV9?'electron-playtest-workbench-v9-profile':playtestV8?'electron-playtest-workbench-v8-profile':playtestV7?'electron-playtest-workbench-v7-profile':playtestV6?'electron-playtest-workbench-v6-profile':playtestV5?'electron-playtest-workbench-v5-profile':playtestV4?'electron-playtest-workbench-v4-profile':playtestV3?'electron-playtest-workbench-v3-profile':playtestV2?'electron-playtest-workbench-v2-profile':'electron-playtest-profile');mkdirSync(qaPath,{recursive:true});app.setPath('userData',qaPath);}
const log = join(quality, qaWorkbench ? (trayFormat?'desktop-workbench-'+trayFormat+'-qa-last-run.jsonl':'desktop-workbench-qa-last-run.jsonl') : qaSoak ? (qaR3Long?'desktop-r3-10min-last-run.jsonl':qaUltra?'desktop-soak-ultra-last-run.jsonl':'desktop-soak-hd-last-run.jsonl') : qaPhysics ? (qaUltra?'desktop-p0-ultra-last-run.jsonl':'desktop-p0-hd-last-run.jsonl') : playtest ? (playtestV11?'desktop-playtest-workbench-v11-last-run.jsonl':playtestV10?'desktop-playtest-workbench-v10-last-run.jsonl':playtestV9?'desktop-playtest-workbench-v9-last-run.jsonl':playtestV8?'desktop-playtest-workbench-v8-last-run.jsonl':playtestV7?'desktop-playtest-workbench-v7-last-run.jsonl':playtestV6?'desktop-playtest-workbench-v6-last-run.jsonl':playtestV5?'desktop-playtest-workbench-v5-last-run.jsonl':playtestV4?'desktop-playtest-workbench-v4-last-run.jsonl':playtestV3?'desktop-playtest-workbench-v3-last-run.jsonl':playtestV2?'desktop-playtest-workbench-v2-last-run.jsonl':'desktop-playtest-last-run.jsonl') : qa ? (qaUltra?(qaDetail?'desktop-qa-ultra-detail-last-run.jsonl':'desktop-qa-ultra-last-run.jsonl'):(qaDetail?'desktop-qa-detail-last-run.jsonl':'desktop-qa-last-run.jsonl')) : 'desktop-last-run.jsonl');
writeFileSync(log, '');
function record(type, value) {
  appendFileSync(log, JSON.stringify({ time: new Date().toISOString(), type, value }) + '\n');
}
const file = join(__dirname, 'dist', 'index.html');
const allowed = pathToFileURL(file).href;
let window;let qaFailed=false,qaFinished=false;const qaTimer=qa?setTimeout(()=>{record('qa-timeout','QA time limit exceeded');app.exit(1);},qaR3Long?720000:qaSoak?1320000:90000):null;
if(!qa&&!playtest)app.on('second-instance',()=>{if(window&&!window.isDestroyed()){if(window.isMinimized())window.restore();window.focus();}});
app.whenReady().then(async () => {
  window = new BrowserWindow({
    title: qa?'Ebru Atlasi - QA':playtest?(playtestV11?'Ebru Atlasi - Osmanli Atolyesi V11':playtestV10?'Ebru Atlasi - Osmanli Atolyesi V10':playtestV9?'Ebru Atlasi - Osmanli Atolyesi V9':playtestV8?'Ebru Atlasi - Osmanli Atolyesi V8':playtestV7?'Ebru Atlasi - Osmanli Atolyesi V7':playtestV6?'Ebru Atlasi - Osmanli Atolyesi V6':playtestV5?'Ebru Atlasi - Osmanli Atolyesi V5':playtestV4?'Ebru Atlasi - Osmanli Atolyesi V4':playtestV3?'Ebru Atlasi - Osmanli Atolyesi V3':playtestV2?'Ebru Atlasi - Osmanli Atolyesi V2':'Ebru Atlasi - Playtest'):'Ebru Atlasi - Windows',show:!qa,
    width: 1440, height: 900, minWidth: 950, minHeight: 620,
    backgroundColor: '#182a2c', autoHideMenuBar: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, backgroundThrottling: !qa,
      ...(qa ? { partition: 'ebru-qa' } : playtest ? {partition:'persist:ebru-playtest'}:{}) }
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (url.split(/[?#]/)[0]!==allowed) event.preventDefault();
  });
  window.webContents.session.setPermissionRequestHandler((_w,_p,callback)=>callback(false));
  window.webContents.on('console-message', (event, detail, legacyMessage) => {
    const message = event.message ?? (typeof detail === 'object' ? detail.message : legacyMessage);
    if (/Ebru |Fluid fallback|WebGL fallback|Shader Error/i.test(message || '')) record('renderer', message);
    if(qaPhysics && message?.startsWith('G2G_PNG ') && message.length<1200000){
      const match=/^G2G_PNG (after|comb) ([A-Za-z0-9+/=]+)$/.exec(message);
      if(match)writeFileSync(join(quality,'g2g-web-'+match[1]+'.png'),Buffer.from(match[2],'base64'));
      return;
    }
    if(qa && message?.startsWith(qaWorkbench?'Ebru workbench framing ':'Ebru dense drawing QA ')){
      const page=window.webContents;
      page.capturePage().then(frame=>{
        const name=(qaWorkbench?'workbench-'+(trayFormat||'classic')+'-':'dense-preview-')+(qaUltra?'ultra':'hd')+'.png';
        writeFileSync(join(quality,name),frame.toPNG());
        record('dense-preview',{name,size:frame.getSize(),scaleFactor:require('electron').screen.getDisplayMatching(window.getBounds()).scaleFactor});
      }).catch(error=>record('capture-error',String(error)));
    }
    if(qa&&/Shader Error|Fluid fallback|WebGL fallback/i.test(message||''))qaFailed=true;
    if(qaWorkbench&&message?.startsWith('Ebru R3 hand acceptance ')){
      window.webContents.capturePage().then(frame=>{writeFileSync(join(quality,'r5-hand-a4.png'),frame.toPNG());record('r3-hand',{size:frame.getSize()});}).catch(error=>record('capture-error',String(error)));
    }
    if(qaWorkbench&&message?.startsWith('Ebru R3 visual acceptance ')){
      window.webContents.capturePage().then(frame=>{writeFileSync(join(quality,'r5-pattern-a4.png'),frame.toPNG());record('r3-pattern',{size:frame.getSize()});}).catch(error=>record('capture-error',String(error)));
    }
    if (qa && message?.startsWith('Ebru desktop smoke ')&&!qaFinished) {
      qaFinished=true;clearTimeout(qaTimer);let pass=false;try{pass=JSON.parse(message.slice('Ebru desktop smoke '.length)).pass===true;}catch{};record('qa-result',{pass:pass&&!qaFailed});setTimeout(()=>app.exit(pass&&!qaFailed?0:1),500);
    }
  });
  window.webContents.on('render-process-gone', (_e, details)=>{record('renderer-gone',details);if(qa)app.exit(1);});
  window.webContents.on('did-fail-load', (_e, code, desc)=>record('load-failure',{code,desc}));
  await window.loadFile(file, qa ? {query:{desktopQA:'1',smokeMode:qaDetail?'detail':'pavel',resolution:qaUltra?'ultra':'hd',...(qaPhysics?{physicsOnly:'1'}:{}),...(qaWorkbench?{workbenchQA:'1',trayFormat:trayFormat||'classic'}:{}),...(qaSoak?{soak:'1',...(qaR3Long?{r3Long:'1'}:{})}:{})}} : playtest?{query:{playtest:'1',resolution:process.argv.includes('--ultra')?'ultra':'hd',...(trayFormat?{trayFormat}:{}),...((playtestV5||playtestV6||playtestV7||playtestV8||playtestV9||playtestV10||playtestV11)&&process.argv.includes('--auto-demo')?{autoDemo:'1',...(demoStyle?{demoStyle}:{})}:{})}}:{});
  if(qa&&!qaSoak)window.showInactive();record('loaded', { electron:process.versions.electron, chromium:process.versions.chrome, qa });
  const info=await app.getGPUInfo('basic');
  record('gpu', {gpuDevice:info.gpuDevice,features:app.getGPUFeatureStatus()});
}).catch(error=>{record('startup-error',String(error));app.exit(1);});
app.on('window-all-closed',()=>app.quit());
