import http from 'node:http';
import {spawn} from 'node:child_process';
import {readFileSync,statSync,createReadStream} from 'node:fs';
import {extname,resolve,sep} from 'node:path';
import {timingSafeEqual} from 'node:crypto';
const password=process.env.DEMO_PASSWORD;
if(!password || !process.env.GEMINI_API_KEY?.trim()) throw Error('Set DEMO_PASSWORD and GEMINI_API_KEY in Render Environment.');
const auth=Buffer.from('Basic '+Buffer.from('demo:'+password).toString('base64'));
const root=resolve('dist');
readFileSync(resolve(root,'index.html'));
const children=[spawn(process.execPath,['server/index.mjs'],{stdio:'inherit'}),
  spawn('python',['-m','uvicorn','gemini_only:app','--app-dir','ocr','--host','127.0.0.1','--port','8001','--no-access-log'],{stdio:'inherit'})];
let stopping=false;
function stop(code){
  if(stopping)return;
  stopping=true;
  for(const c of children)c.kill();
  setTimeout(()=>process.exit(code),400);
}
for(const c of children){
  c.on('error',()=>stop(1));
  c.on('exit',()=>stop(1));
}
process.on('SIGTERM',()=>stop(0));
process.on('SIGINT',()=>stop(0));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.ico':'image/x-icon','.json':'application/json'};
const server=http.createServer(async(req,res)=>{
  function end(status,text=''){res.writeHead(status);res.end(text)}
  res.setHeader('Cache-Control','no-store');
  if(req.url==='/healthz'){
    try{
      const checks=await Promise.all(['8787/api/health','8001/health'].map(path=>fetch('http://127.0.0.1:'+path,{signal:AbortSignal.timeout(1500)})));
      return checks.every(r=>r.ok)?end(200,'ready'):end(503,'starting');
    }catch{return end(503,'starting')}
  }
  const sent=Buffer.from(req.headers.authorization||'');
  if(sent.length!==auth.length||!timingSafeEqual(sent,auth)){
    res.setHeader('WWW-Authenticate','Basic realm="CareCanvas demo"');
    return end(401,'Demo login required');
  }
  let path;
  try{path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{return end(400)}
  if(path==='/gemini-ocr'||path.startsWith('/api/')){
    const limit=path==='/gemini-ocr'?9*1024*1024:65536;
    if(Number(req.headers['content-length'])>limit)return end(413);
    const headers={'content-type':req.headers['content-type']||'application/octet-stream'};
    const upstream=http.request({host:'127.0.0.1',port:path==='/gemini-ocr'?8001:8787,path:req.url,method:req.method,headers},reply=>{
      res.writeHead(reply.statusCode,reply.headers);reply.pipe(res);
    });
    upstream.on('error',()=>res.headersSent?res.destroy():end(502,'Service unavailable'));
    req.on('aborted',()=>upstream.destroy());
    let bytes=0;
    req.on('data',chunk=>{bytes+=chunk.length;if(bytes>limit&&!res.headersSent){req.unpipe(upstream);end(413);upstream.destroy()}});
    req.pipe(upstream);return;
  }
  if(!['GET','HEAD'].includes(req.method))return end(405);
  const file=resolve(root,'.'+(path==='/'?'/index.html':path));
  if(!file.startsWith(root+sep))return end(404);
  try{
    if(!statSync(file).isFile())return end(404);
    res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
    createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }catch{end(404)}
});
server.listen(Number(process.env.PORT||10000),'0.0.0.0',()=>console.log('CareCanvas gateway listening'));
