import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const procs = [];

function start(name, cmd, args) {
  const child = spawn(cmd, args, {
    stdio: 'inherit',
    shell: isWin,
    env: process.env,
  });
  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  procs.push(child);
}

start('api', process.execPath, ['server/index.mjs']);
start('web', isWin ? 'npx.cmd' : 'npx', ['vite']);

const shutdown = () => {
  procs.forEach((p) => {
    try { p.kill(); } catch {}
  });
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
