import path from 'node:path';

export const DEFAULT_MAX_TIMEOUT_MS = 900000;

export function isWithinDir(root, target) {
  const resolvedRoot = path.resolve(root);
  const resolvedTarget = path.resolve(target);
  return resolvedTarget === resolvedRoot || resolvedTarget.startsWith(resolvedRoot + path.sep);
}

export function createPolicy({
  allowedDirs = [],
  executors = ['opencode', 'mock'],
  operations = ['inspect', 'run_tests', 'edit', 'custom'],
  maxTimeoutMs = DEFAULT_MAX_TIMEOUT_MS,
} = {}) {
  return {
    allowedDirs: allowedDirs.map((d) => path.resolve(d)),
    executors: [...executors],
    operations: [...operations],
    maxTimeoutMs,
  };
}

/**
 * Local authorization policy. A task that merely arrived in the queue is
 * never executable: every check here must pass before AUTHORIZED.
 */
export function evaluateTask(task, policy) {
  const reasons = [];
  const auth = task.authorization || {};
  if (auth.decision !== 'approved') {
    reasons.push('task is not explicitly approved (authorization.decision)');
  }
  if (typeof auth.authorized_by !== 'string' || !auth.authorized_by.trim()) {
    reasons.push('authorization.authorized_by is missing');
  }
  if (!auth.authorized_at || Number.isNaN(Date.parse(auth.authorized_at))) {
    reasons.push('authorization.authorized_at is missing or invalid');
  }
  if (!policy.allowedDirs.some((root) => isWithinDir(root, task.workspace_dir))) {
    reasons.push(`workspace_dir ${task.workspace_dir} is outside every allowed directory`);
  }
  if (!policy.executors.includes(task.executor)) {
    reasons.push(`executor not allowed: ${task.executor}`);
  }
  if (!policy.operations.includes(task.operation)) {
    reasons.push(`operation not allowed: ${task.operation}`);
  }
  if ((task.limits?.timeout_ms || 0) > policy.maxTimeoutMs) {
    reasons.push(`timeout_ms exceeds policy max ${policy.maxTimeoutMs}`);
  }
  return { allowed: reasons.length === 0, reasons };
}
