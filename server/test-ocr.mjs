import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const python=join(root,'.venv',process.platform==='win32'?'Scripts/python.exe':'bin/python');
const result=spawnSync(python,['-m','unittest','test_gemini_only'],{cwd:join(root,'ocr'),stdio:'inherit'});
if(result.error) console.error('Run npm run setup:python first:',result.error.message);
process.exit(result.status ?? 1);
