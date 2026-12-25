const { app, BrowserWindow } = require('electron');
const { join } = require('node:path');
const { mkdirSync, appendFileSync, writeFileSync } = require('node:fs');
const { pathToFileURL } = require('node:url');

app.setName('Ebru Atlas');
app.commandLine.appendSwitch('force_high_performance_gpu');
const qa = process.argv.includes('--qa-smoke');
const qaDetail = qa && process.argv.includes('--qa-detail');
const qaUltra = qa && process.argv.includes('--qa-ultra');
if(!qa&&!app.requestSingleInstanceLock()){app.quit();return;}
const quality = join(__dirname, '.quality');
mkdirSync(quality, { recursive: true });
if(qa){const qaPath=join(quality,'electron-qa-profile');mkdirSync(qaPath,{recursive:true});app.setPath('userData',qaPath);}
const log = join(quality, qa ? (qaUltra?(qaDetail?'desktop-qa-ultra-detail-last-run.jsonl':'desktop-qa-ultra-last-run.jsonl'):(qaDetail?'desktop-qa-detail-last-run.jsonl':'desktop-qa-last-run.jsonl')) : 'desktop-last-run.jsonl');
writeFileSync(log, '');
function record(type, value) {
  appendFileSync(log, JSON.stringify({ time: new Date().toISOString(), type, value }) + '\n');
}
const file = join(__dirname, 'dist', 'index.html');
const allowed = pathToFileURL(file).href;
let window;let qaFailed=false,qaFinished=false;const qaTimer=qa?setTimeout(()=>{record('qa-timeout','90 seconds without smoke result');app.exit(1);},90000):null;
if(!qa)app.on('second-instance',()=>{if(window&&!window.isDestroyed()){if(window.isMinimized())window.restore();window.focus();}});
app.whenReady().then(async () => {
  window = new BrowserWindow({
    title: qa?'Ebru Atlasi - QA':'Ebru Atlasi - Windows',show:!qa,
    width: 1440, height: 900, minWidth: 950, minHeight: 620,
    backgroundColor: '#182a2c', autoHideMenuBar: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, backgroundThrottling: !qa,
      ...(qa ? { partition: 'ebru-qa' } : {}) }
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (url.split(/[?#]/)[0]!==allowed) event.preventDefault();
  });
  window.webContents.session.setPermissionRequestHandler((_w,_p,callback)=>callback(false));
  window.webContents.on('console-message', (event, detail, legacyMessage) => {
    const message = event.message ?? (typeof detail === 'object' ? detail.message : legacyMessage);
    if (/Ebru |Fluid fallback|WebGL fallback|Shader Error/i.test(message || '')) record('renderer', message);
    if(qa&&/Shader Error|Fluid fallback|WebGL fallback/i.test(message||''))qaFailed=true;
    if (qa && message?.startsWith('Ebru desktop smoke ')&&!qaFinished) {
      qaFinished=true;clearTimeout(qaTimer);let pass=false;try{pass=JSON.parse(message.slice('Ebru desktop smoke '.length)).pass===true;}catch{};record('qa-result',{pass:pass&&!qaFailed});setTimeout(()=>app.exit(pass&&!qaFailed?0:1),500);
    }
  });
  window.webContents.on('render-process-gone', (_e, details)=>{record('renderer-gone',details);if(qa)app.exit(1);});
  window.webContents.on('did-fail-load', (_e, code, desc)=>record('load-failure',{code,desc}));
  await window.loadFile(file, qa ? {query:{desktopQA:'1',smokeMode:qaDetail?'detail':'pavel',resolution:qaUltra?'ultra':'hd'}} : {});
  if(qa)window.showInactive();record('loaded', { electron:process.versions.electron, chromium:process.versions.chrome, qa });
  const info=await app.getGPUInfo('basic');
  record('gpu', {gpuDevice:info.gpuDevice,features:app.getGPUFeatureStatus()});
}).catch(error=>{record('startup-error',String(error));app.exit(1);});
app.on('window-all-closed',()=>app.quit());
