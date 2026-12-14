import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const win = process.platform === 'win32';
const python = join(root, '.venv', win ? 'Scripts/python.exe' : 'bin/python');
function run(cmd, args) {
  const result = spawnSync(cmd, args, { cwd: root, stdio: 'inherit' });
  if (result.error || result.status !== 0) {
    console.error(`Setup failed: ${cmd}. Check Python installation and internet access.`);
    process.exit(1);
  }
}
if (!existsSync(python)) {
  const cmd = process.env.PYTHON || (win ? 'py' : 'python3');
  const args = !process.env.PYTHON && win ? ['-3'] : [];
  run(cmd, [...args, '-m', 'venv', '.venv']);
}
run(python, ['-m', 'pip', 'install', '-r', 'requirements.txt']);
console.log('Python API and DDGS installed. Optional EasyOCR setup is documented in README.md.');
