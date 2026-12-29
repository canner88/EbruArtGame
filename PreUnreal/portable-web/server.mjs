import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'site');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.txt':'text/plain; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.wasm':'application/wasm'};
const port=Number(process.env.EBRU_PORT||4274);
http.createServer(async(req,res)=>{try{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
 const raw=req.url.split('?')[0],decoded=decodeURIComponent(raw);
 if(decoded.includes('\\')||decoded.split('/').includes('..')||decoded.includes('\0')){res.writeHead(403);return res.end();}
 const file=path.resolve(root,'.'+(decoded==='/'?'/index.html':decoded));
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 const body=await fs.readFile(file);
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':body.length,'X-Content-Type-Options':'nosniff'});
 res.end(req.method==='HEAD'?undefined:body);
 }catch{res.writeHead(404);res.end('Not found');}}).listen(port,'127.0.0.1',()=>{const url='http://127.0.0.1:'+port; console.log('Ebru Atlas: '+url); if(process.argv.includes('--open')&&process.platform==='win32')spawn('cmd.exe',['/c','start','',''+url],{windowsHide:true,stdio:'ignore',detached:true}).unref();});
