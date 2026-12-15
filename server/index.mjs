import http from 'node:http';
import { handleNarration, narrationStatus } from './narration.mjs';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { lookup, validateOCR, approvedImages } from './lookup.mjs';
if(existsSync('.env')) loadEnvFile('.env');
const port=8787;
let busy=false;
const send=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
http.createServer(async(req,res)=>{
  if(req.method==='GET'&&req.url==='/api/health') return send(res,200,{ok:true,gemini_configured:!!process.env.GEMINI_API_KEY,images_configured:!!process.env.SERPER_API_KEY && process.env.SERPER_ENABLED !== 'false',ddgs_fallback:true});
  if(req.method==='GET'&&req.url==='/api/narration/status') return send(res,200,narrationStatus());
  if(req.url==='/api/narration/speech') return handleNarration(req,res,send);
  const imageRequest=req.url==='/api/medicines/images';
  if(req.method!=='POST'||!imageRequest&&req.url!=='/api/medicines/lookup') return send(res,404,{error:'Not found'});
  if(!req.headers['content-type']?.startsWith('application/json')) return send(res,415,{error:'Expected application/json'});
  if(!imageRequest && busy) return send(res,429,{error:'A lookup is already running. Try again after it completes.'});
  if(!imageRequest) busy=true;
  try{
    let body=''; for await(const chunk of req){body+=chunk;if(body.length>30000){send(res,413,{error:'Request too large'});return;}}
    let data;try{data=JSON.parse(body);if(!imageRequest)validateOCR(data);}catch(e){return send(res,400,{error:e.message});}
    try{send(res,200,await (imageRequest ? approvedImages(data) : lookup(data)));}catch(e){send(res,502,{error:e.message||'Lookup failed'});}
  }catch{if(!res.headersSent)send(res,500,{error:'Request failed'});}finally{if(!imageRequest)busy=false;}
}).listen(port,'127.0.0.1',()=>console.log(`Medicine API ready at http://127.0.0.1:${port}`));
