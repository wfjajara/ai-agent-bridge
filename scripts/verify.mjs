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
  'docs/operations/verification.md',
  'docs/operations/aiox-runtime.md',
  'docs/architecture/ARCHITECTURE.md',
  'docs/security/SECURITY-MODEL.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'LICENSE',
  '.editorconfig',
  '.nvmrc',
  '.env.example',
  '.github/workflows/ci.yml',
];
for (const rel of required) ok(`exists ${rel}`, fs.existsSync(path.join(root, rel)));

// 1b) encoding guard: living docs must not contain literal '?' where an accented
// char was lost (the 2026-12-12 mojibake class). Pattern: letter + '?' + lowercase.
const livingDocs = [
  'README.md',
  'CONTRIBUTING.md',
  'docs/README.md',
  'docs/operations/backlog.md',
  'docs/operations/env-baseline.md',
  'docs/operations/verification.md',
  'docs/operations/aiox-runtime.md',
  'docs/operations/IMPLEMENTATION-STATUS.md',
];
for (const rel of livingDocs) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) continue;
  const text = fs.readFileSync(p, 'utf8');
  ok(`no lost-accent mojibake in ${rel}`, !/[A-Za-z]\?[a-z]/.test(text));
}

// 2) unit tests
const test = run(process.execPath, ['--test', 'tests/'], { cwd: root });
ok('node --test tests/', test.status === 0, test.status === 0 ? 'pass' : `exit ${test.status}`);
// Surface the runner summary (tests/pass/fail counts) so baseline drift is visible.
for (const line of String(test.stdout || '').split(/\r?\n/)) {
  if (/(tests|pass|fail|skipped|cancelled)\s+\d+/.test(line)) console.log(`  ${line.trim()}`);
}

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
