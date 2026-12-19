#!/usr/bin/env node
/**
 * Start all services locally in one process group and stop them together.
 * Usage: node scripts/start.mjs
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

const services = [
  { name: 'search', entry: 'services/search/dist/index.js' },
  { name: 'media', entry: 'services/media/dist/index.js' },
  { name: 'gateway', entry: 'services/gateway/dist/index.js' },
];

for (const service of services) {
  if (!existsSync(resolve(root, service.entry))) {
    console.error(`Missing build output for ${service.name}: ${service.entry}. Run "npm run build" first.`);
    process.exit(1);
  }
}

const children = [];
let stopping = false;

function stopAll(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(code), 300);
}

for (const service of services) {
  const child = spawn(process.execPath, [service.entry], {
    cwd: root,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (chunk) => process.stdout.write(`[${service.name}] ${chunk}`));
  child.stderr.on('data', (chunk) => process.stderr.write(`[${service.name}] ${chunk}`));
  child.on('exit', (code) => {
    if (!stopping) {
      console.error(`[${service.name}] exited with code ${code}`);
      stopAll(code ?? 1);
    }
  });
  children.push(child);
}

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
