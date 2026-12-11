import { spawn } from 'node:child_process';
import { BaseRunner, redactSecrets, findSessionId } from './runner.js';

const STDERR_CAP_BYTES = 65536;

function killTree(child) {
  if (!child || child.pid === undefined) return;
  try {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { shell: false, windowsHide: true });
    } else {
      process.kill(-child.pid, 'SIGKILL');
    }
  } catch {
    try { child.kill('SIGKILL'); } catch { /* already gone */ }
  }
}

/**
 * Default spawner: execFile-style spawn with argv arrays (never a shell).
 * Resolves { exitCode, stdout, stderr, timedOut, aborted, spawnError }.
 */
export function defaultSpawner(binary, args, { cwd, signal, timeoutMs, maxOutputBytes = 1048576 } = {}) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(binary, args, {
        cwd,
        shell: false,
        windowsHide: true,
        detached: process.platform !== 'win32',
      });
    } catch (err) {
      resolve({ exitCode: null, stdout: '', stderr: String(err && err.message ? err.message : err), spawnError: err, timedOut: false, aborted: false });
      return;
    }

    let settled = false;
    let stdout = '';
    let stderr = '';
    let outBytes = 0;
    let timedOut = false;
    let aborted = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve(result);
    };

    const timer = timeoutMs && timeoutMs > 0
      ? setTimeout(() => { timedOut = true; killTree(child); }, timeoutMs)
      : null;

    function onAbort() {
      aborted = true;
      killTree(child);
    }
    if (signal) {
      if (signal.aborted) { aborted = true; killTree(child); }
      else signal.addEventListener('abort', onAbort, { once: true });
    }

    child.stdout.on('data', (chunk) => {
      const text = chunk.toString('utf8');
      if (outBytes < maxOutputBytes) {
        const room = maxOutputBytes - outBytes;
        stdout += text.slice(0, room);
        outBytes += Math.min(room, Buffer.byteLength(text, 'utf8'));
      }
    });
    child.stderr.on('data', (chunk) => {
      if (Buffer.byteLength(stderr, 'utf8') < STDERR_CAP_BYTES) stderr += chunk.toString('utf8');
    });
    child.on('error', (err) => {
      finish({ exitCode: null, stdout, stderr: stderr + String(err && err.message ? err.message : err), spawnError: err, timedOut, aborted });
    });
    child.on('close', (code) => {
      finish({ exitCode: code, stdout, stderr, timedOut, aborted });
    });
  });
}

function parseLoose(text) {
  if (typeof text !== 'string' || !text.trim()) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    const items = [];
    for (const line of text.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try { items.push(JSON.parse(trimmed)); } catch { /* skip non-JSON lines */ }
    }
    return items.length > 0 ? items : undefined;
  }
}

export class OpenCodeRunner extends BaseRunner {
  constructor({ binary, spawner = defaultSpawner, defaultModel = null } = {}) {
    super('opencode');
    // OPENCODE_BIN is a single executable path/name — never a shell command line.
    this.binary = binary || process.env.OPENCODE_BIN || 'opencode';
    this.spawner = spawner;
    this.defaultModel = defaultModel;
  }

  buildArgs(ctx) {
    const args = ['run', '--format', 'json'];
    if (ctx.sessionId) args.push('--session', ctx.sessionId);
    const model = ctx.task.executor_options?.model || this.defaultModel;
    if (model) args.push('--model', model);
    const agent = ctx.task.executor_options?.agent;
    if (agent) args.push('--agent', agent);
    const prompt = ctx.task.prompt;
    if (typeof prompt === 'string' && prompt.startsWith('-')) args.push('--');
    args.push(prompt);
    return args;
  }

  async run(ctx) {
    const timeoutMs = ctx.timeoutMs || ctx.task.limits?.timeout_ms || 120000;
    const maxOutputBytes = ctx.task.limits?.max_output_bytes || 1048576;
    let res;
    try {
      res = await this.spawner(this.binary, this.buildArgs(ctx), {
        cwd: ctx.workspaceDir,
        signal: ctx.signal,
        timeoutMs,
        maxOutputBytes,
      });
    } catch (err) {
      return {
        status: 'failed',
        output: '',
        error: redactSecrets(String(err && err.message ? err.message : err)).slice(0, 1000),
        exitCode: null,
        sessionId: ctx.sessionId || null,
      };
    }

    const stdout = redactSecrets(typeof res.stdout === 'string' ? res.stdout : '');
    const stderr = redactSecrets(typeof res.stderr === 'string' ? res.stderr : '');
    const parsed = parseLoose(stdout);
    const sessionId = findSessionId(parsed) || ctx.sessionId || null;

    if (res.spawnError) {
      return { status: 'failed', output: stdout, error: redactSecrets(String(res.spawnError.message || res.spawnError)).slice(0, 1000), exitCode: null, sessionId };
    }
    if (res.timedOut) {
      return { status: 'timeout', output: stdout, error: `timed out after ${timeoutMs}ms`, exitCode: null, sessionId };
    }
    if (res.aborted) {
      return { status: 'cancelled', output: stdout, error: 'cancelled by caller', exitCode: null, sessionId };
    }
    if (res.exitCode === 0) {
      if (parsed === undefined && stdout.trim().length > 0) {
        return { status: 'unknown', output: stdout, error: 'exit 0 but output was not parseable JSON', exitCode: 0, sessionId };
      }
      return { status: 'succeeded', output: stdout, exitCode: 0, sessionId };
    }
    return {
      status: 'failed',
      output: stdout,
      error: stderr.slice(0, 1000) || `exit code ${res.exitCode}`,
      exitCode: res.exitCode === undefined ? null : res.exitCode,
      sessionId,
    };
  }
}
