#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
let failed = 0;

function ok(name, cond, detail = '') {
  const status = cond ? 'OK' : 'FAIL';
  console.log(`${status}  ${name}${detail ? ` - ${detail}` : ''}`);
  if (!cond) failed++;
}

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { encoding: 'utf8', ...opts });
}

// 1) required files
const required = [
  'README.md',
  'package.json',
  'src/cli/bridge.js',
  'src/services/taskService.js',
  'docs/README.md',
  'docs/operations/IMPLEMENTATION-STATUS.md',
  'docs/operations/env-baseline.md',
  'docs/operations/backlog.md',
  'docs/architecture/ARCHITECTURE.md',
  'docs/security/SECURITY-MODEL.md',
];
for (const rel of required) ok(`exists ${rel}`, fs.existsSync(path.join(root, rel)));

// 2) unit tests
const test = run(process.execPath, ['--test', 'tests/'], { cwd: root });
ok('node --test tests/', test.status === 0, test.status === 0 ? 'pass' : `exit ${test.status}`);

// 3) CLI help smoke
const help = run(process.execPath, ['src/cli/bridge.js', '--help'], { cwd: root });
ok('cli --help', help.status === 0 && String(help.stdout).includes('ai-agent-bridge'));

// 4) init smoke in temp dir
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-verify-'));
const init = run(process.execPath, [path.join(root, 'src/cli/bridge.js'), 'init'], { cwd: tmp });
const policyExists = fs.existsSync(path.join(tmp, '.bridge-policy.json'));
ok('cli init creates policy (temp dir)', init.status === 0 && policyExists);
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}

if (failed) {
  console.log(`\nFAILED: ${failed} check(s)`);
  process.exit(1);
}
console.log('\nALL OK');
