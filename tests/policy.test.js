import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { createPolicy, evaluateTask, isWithinDir } from '../src/policy/policy.js';

const ROOT = path.resolve('allowed-root');
const INSIDE = path.join(ROOT, 'proj');
const OUTSIDE = path.resolve('elsewhere');

function task(overrides = {}) {
  return {
    workspace_dir: INSIDE,
    executor: 'mock',
    operation: 'inspect',
    limits: { timeout_ms: 60000 },
    authorization: { decision: 'approved', authorized_by: 'tester', authorized_at: '2026-12-11T00:00:00Z' },
    ...overrides,
  };
}

const policy = createPolicy({ allowedDirs: [ROOT], executors: ['mock'], operations: ['inspect'], maxTimeoutMs: 120000 });

test('isWithinDir accepts the root itself and descendants, rejects parents/traversal', () => {
  assert.equal(isWithinDir(ROOT, ROOT), true);
  assert.equal(isWithinDir(ROOT, INSIDE), true);
  assert.equal(isWithinDir(ROOT, OUTSIDE), false);
  assert.equal(isWithinDir(ROOT, path.join(ROOT, '..', 'escape')), false);
  assert.equal(isWithinDir(ROOT, `${ROOT}-sibling`), false);
});

test('evaluateTask allows a fully compliant task', () => {
  const verdict = evaluateTask(task(), policy);
  assert.equal(verdict.allowed, true);
  assert.deepEqual(verdict.reasons, []);
});

test('evaluateTask denies outside workspace, unknown executor/operation and overlong timeout', () => {
  assert.match(evaluateTask(task({ workspace_dir: OUTSIDE }), policy).reasons.join('; '), /outside every allowed/);
  assert.match(evaluateTask(task({ executor: 'nope' }), policy).reasons.join('; '), /executor not allowed/);
  assert.match(evaluateTask(task({ operation: 'edit' }), policy).reasons.join('; '), /operation not allowed/);
  assert.match(evaluateTask(task({ limits: { timeout_ms: 999999 } }), policy).reasons.join('; '), /timeout_ms exceeds/);
});

test('evaluateTask denies missing or non-approved authorization', () => {
  assert.equal(evaluateTask(task({ authorization: null }), policy).allowed, false);
  const denied = task({ authorization: { decision: 'rejected', authorized_by: 'x', authorized_at: '2026-12-11T00:00:00Z' } });
  assert.match(evaluateTask(denied, policy).reasons.join('; '), /not explicitly approved/);
});
