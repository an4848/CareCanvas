import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import net from 'node:net';
const root = fileURLToPath(new URL('../', import.meta.url));
const win = process.platform === 'win32';
const python = join(root, '.venv', win ? 'Scripts/python.exe' : 'bin/python');
const vite = join(root, 'node_modules/vite/bin/vite.js');
if (existsSync(join(root,'.env'))) loadEnvFile(join(root,'.env'));
if (!process.env.GEMINI_API_KEY?.trim()) {
  console.error('Missing GEMINI_API_KEY. Copy .env.example to .env and fill it in.');
  process.exit(1);
}
if (!existsSync(python) || !existsSync(vite)) {
  console.error('Dependencies missing. Run npm ci and npm run setup:python first.');
  process.exit(1);
}
const children = [];
let stopping = false;
function stop(code=0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) if (child.exitCode === null) child.kill();
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
function portAvailable(port) {
  return new Promise(resolve => {
    const probe = net.createServer();
    probe.once('error', () => resolve(false));
    probe.listen(port, '127.0.0.1', () => probe.close(() => resolve(true)));
  });
}
for (const port of [8001,8787,8443]) {
  if (!await portAvailable(port)) {
    console.error(`Port ${port} is already in use. Stop the old CareCanvas server and retry.`);
    process.exit(1);
  }
}
const env = {...process.env, DDGS_PYTHON: process.env.DDGS_PYTHON || python,
  PORT: '8443', FIGMA_DEV_SERVER_HOST:'127.0.0.1', PYTHONUNBUFFERED:'1'};
function start(label, cmd, args) {
  if (stopping) return;
  const child = spawn(cmd, args, {cwd:root,env,stdio:['ignore','inherit','inherit'],windowsHide:true});
  children.push(child);
  child.on('error', err => {console.error(`${label}: ${err.message}`); stop(1);});
  child.on('exit', (code, signal) => {
    if (!stopping) {console.error(`${label} stopped (${code ?? signal}). Stopping the other services.`);stop(1);}
  });
}
async function waitFor(url) {
  for(let i=0;i<80&&!stopping;i++){
    try {const r=await fetch(url,{signal:AbortSignal.timeout(500)});if(r.ok)return true;}catch{}
    await new Promise(r=>setTimeout(r,250));
  }
  return false;
}
start('OCR',python,['ocr/gemini_only.py']);
start('Medicine API',process.execPath,['server/index.mjs']);
if (await waitFor('http://127.0.0.1:8001/health') &&
    await waitFor('http://127.0.0.1:8787/api/health')) {
  start('React',process.execPath,[vite,'--host','127.0.0.1','--port','8443','--strictPort']);
  if (await waitFor('http://127.0.0.1:8443/')) console.log('\nCareCanvas ready: http://127.0.0.1:8443\nCtrl+C stops the services.');
  else if (!stopping) {console.error('Frontend did not become ready.');stop(1);}
} else if (!stopping) {console.error('Backends did not become ready.');stop(1);}
