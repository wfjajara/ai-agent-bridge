import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { MockRunner } from '../src/runners/mockRunner.js';
import { OpenCodeRunner } from '../src/runners/opencodeRunner.js';
import { redactSecrets, findSessionId } from '../src/runners/runner.js';

const WS = path.resolve('workspace');

function ctx(prompt, extra = {}) {
  return {
    task: { id: 'task-001', prompt, executor_options: {}, limits: { timeout_ms: 60000, max_output_bytes: 1048576 } },
    workspaceDir: WS,
    sessionId: null,
    signal: undefined,
    timeoutMs: 60000,
    ...extra,
  };
}

test('MockRunner success echoes prompt and records the call', async () => {
  const runner = new MockRunner();
  const result = await runner.run(ctx('hello bridge'));
  assert.equal(result.status, 'succeeded');
  assert.match(result.output, /mock-ok: hello bridge/);
  assert.equal(runner.calls.length, 1);
  assert.equal(runner.calls[0].prompt, 'hello bridge');
});

test('MockRunner fail and unknown behaviors', async () => {
  const failed = await new MockRunner({ behavior: 'fail' }).run(ctx('x'));
  assert.equal(failed.status, 'failed');
  assert.equal(failed.exitCode, 1);
  const unknown = await new MockRunner({ behavior: 'unknown' }).run(ctx('x'));
  assert.equal(unknown.status, 'unknown');
});

test('MockRunner hang rejects on abort signal', async () => {
  const runner = new MockRunner({ behavior: 'hang' });
  const controller = new AbortController();
  const pending = runner.run(ctx('hang', { signal: controller.signal }));
  setTimeout(() => controller.abort(), 20);
  await assert.rejects(pending, (err) => err.name === 'AbortError');
});

test('findSessionId searches nested session keys', () => {
  assert.equal(findSessionId({ sessionID: 'abc' }), 'abc');
  assert.equal(findSessionId([{ foo: [{ session_id: 'xyz' }] }]), 'xyz');
  assert.equal(findSessionId({ session: { id: 'nested-1' } }), 'nested-1');
  assert.equal(findSessionId({ text: 'no session here' }), null);
  assert.equal(findSessionId('plain string'), null);
});

test('redactSecrets masks bearer tokens and known token shapes', () => {
  const out = redactSecrets('Authorization: Bearer abc123def456 ghp_1234567890ABCDEF sk-secretvalue123');
  assert.equal(out.includes('abc123def456'), false);
  assert.equal(out.includes('ghp_'), false);
  assert.equal(out.includes('sk-'), false);
});

function fakeSpawner(response) {
  const calls = [];
  const spawner = async (binary, args, opts) => {
    calls.push({ binary, args, opts });
    return typeof response === 'function' ? response(binary, args, opts) : response;
  };
  spawner.calls = calls;
  return spawner;
}

test('OpenCodeRunner success: argv contract, session extraction, no shell interpolation', async () => {
  const prompt = 'run this; rm -rf / && echo "pwned" $(whoami)';
  const spawner = fakeSpawner({
    exitCode: 0,
    stdout: JSON.stringify({ type: 'step_finish', sessionID: 'sess-42', part: { text: 'done' } }),
    stderr: '',
  });
  const runner = new OpenCodeRunner({ binary: '/fake/opencode', spawner });
  const result = await runner.run(ctx(prompt));

  assert.equal(result.status, 'succeeded');
  assert.equal(result.sessionId, 'sess-42');
  const call = spawner.calls[0];
  assert.equal(call.binary, '/fake/opencode');
  assert.deepEqual(call.args.slice(0, 3), ['run', '--format', 'json']);
  assert.equal(call.args[call.args.length - 1], prompt);
  assert.equal(call.args.includes('--auto'), false);
  assert.equal(call.opts.cwd, WS);
});

test('OpenCodeRunner passes model/agent/session flags through', async () => {
  const spawner = fakeSpawner({ exitCode: 0, stdout: '{"sessionID":"s2"}', stderr: '' });
  const runner = new OpenCodeRunner({ spawner });
  const c = ctx('hi', { sessionId: 'prev-session' });
  c.task.executor_options = { model: 'openrouter/test/model', agent: 'build' };
  const result = await runner.run(c);
  const args = spawner.calls[0].args;
  assert.ok(args.includes('--session') && args.includes('prev-session'));
  assert.ok(args.includes('--model') && args.includes('openrouter/test/model'));
  assert.ok(args.includes('--agent') && args.includes('build'));
  assert.equal(result.sessionId, 's2');
});

test('OpenCodeRunner maps nonzero exit, timeout, abort and unparseable output', async () => {
  const failRunner = new OpenCodeRunner({ spawner: fakeSpawner({ exitCode: 2, stdout: '', stderr: 'boom' }) });
  const failed = await failRunner.run(ctx('x'));
  assert.equal(failed.status, 'failed');
  assert.match(failed.error, /boom/);

  const timeoutRunner = new OpenCodeRunner({ spawner: fakeSpawner({ exitCode: null, stdout: '', stderr: '', timedOut: true }) });
  const timed = await timeoutRunner.run(ctx('x'));
  assert.equal(timed.status, 'timeout');

  const abortRunner = new OpenCodeRunner({ spawner: fakeSpawner({ exitCode: null, stdout: '', stderr: '', aborted: true }) });
  const aborted = await abortRunner.run(ctx('x'));
  assert.equal(aborted.status, 'cancelled');

  const garbageRunner = new OpenCodeRunner({ spawner: fakeSpawner({ exitCode: 0, stdout: 'not json at all', stderr: '' }) });
  const unknown = await garbageRunner.run(ctx('x'));
  assert.equal(unknown.status, 'unknown');
});

test('OpenCodeRunner honors OPENCODE_BIN default from env option', async () => {
  const prev = process.env.OPENCODE_BIN;
  process.env.OPENCODE_BIN = '/custom/opencode-bin';
  try {
    const runner = new OpenCodeRunner({ spawner: fakeSpawner({ exitCode: 0, stdout: '{}', stderr: '' }) });
    assert.equal(runner.binary, '/custom/opencode-bin');
  } finally {
    if (prev === undefined) delete process.env.OPENCODE_BIN;
    else process.env.OPENCODE_BIN = prev;
  }
});
