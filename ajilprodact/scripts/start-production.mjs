import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

const cwd = process.cwd();
const standaloneDir = path.join(cwd, '.next', 'standalone');
const serverEntry = path.join(standaloneDir, 'server.js');

await rm(path.join(standaloneDir, 'public'), { recursive: true, force: true });
await mkdir(path.join(standaloneDir, 'public'), { recursive: true });
await cp(path.join(cwd, 'public'), path.join(standaloneDir, 'public'), { recursive: true });

await rm(path.join(standaloneDir, '.next', 'static'), { recursive: true, force: true });
await mkdir(path.join(standaloneDir, '.next', 'static'), { recursive: true });
await cp(path.join(cwd, '.next', 'static'), path.join(standaloneDir, '.next', 'static'), { recursive: true });

const child = spawn(process.execPath, [serverEntry], {
    cwd: standaloneDir,
    env: process.env,
    stdio: 'inherit',
});

child.on('exit', (code, signal) =>
{
    if (signal) process.kill(process.pid, signal);
    else process.exit(code ?? 1);
});
