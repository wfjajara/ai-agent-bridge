import { randomUUID } from 'node:crypto';
import path from 'node:path';

export const CONTRACT_VERSION = '1.0';
export const OPERATIONS = ['inspect', 'run_tests', 'edit', 'custom'];
export const DEFAULT_TIMEOUT_MS = 120000;
export const MAX_TIMEOUT_MS = 900000;
export const MAX_PROMPT_CHARS = 100000;
export const DEFAULT_MAX_OUTPUT_BYTES = 1048576;
export const FILESYSTEM_ACCESS_VALUES = ['read', 'read_write'];
export const DEFAULT_FILESYSTEM_ACCESS = 'read';
export const FILESYSTEM_READ_WRITE_CAPABILITY = 'filesystem.read_write';

const SAFE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;

export function isSafeId(id) {
  return typeof id === 'string' && SAFE_ID_RE.test(id);
}

/**
 * Effective filesystem capability of a task. Absence of `filesystem.access`
 * (including legacy v1.0 tasks persisted before this field existed) means
 * "read". Returns null when a declared value is present but invalid.
 */
export function resolveFilesystemAccess(task) {
  const access = task?.filesystem?.access;
  if (access === undefined) return DEFAULT_FILESYSTEM_ACCESS;
  return FILESYSTEM_ACCESS_VALUES.includes(access) ? access : null;
}

export function createTask(input = {}) {
  return {
    contract_version: CONTRACT_VERSION,
    id: input.id || randomUUID(),
    project_id: input.project_id,
    workspace_dir: input.workspace_dir,
    operation: input.operation,
    prompt: input.prompt,
    executor: input.executor || 'opencode',
    // Absent capability defaults to "read" (legacy tasks stay read-only).
    // A present-but-invalid value is preserved so validateTask rejects it.
    filesystem: {
      access: input.filesystem?.access === undefined ? DEFAULT_FILESYSTEM_ACCESS : input.filesystem.access,
    },
    limits: {
      timeout_ms: input.limits?.timeout_ms ?? DEFAULT_TIMEOUT_MS,
      max_output_bytes: input.limits?.max_output_bytes ?? DEFAULT_MAX_OUTPUT_BYTES,
    },
    authorization: input.authorization || null,
    executor_options: input.executor_options || {},
    state: 'CREATED',
    created_at: new Date().toISOString(),
  };
}

export function validateTask(task) {
  const errors = [];
  if (!task || typeof task !== 'object') {
    return { ok: false, errors: ['task must be an object'] };
  }
  if (task.contract_version !== CONTRACT_VERSION) {
    errors.push(`contract_version must be "${CONTRACT_VERSION}"`);
  }
  if (!isSafeId(task.id)) {
    errors.push('id must match [A-Za-z0-9_-] and be at most 128 chars');
  }
  if (typeof task.project_id !== 'string' || !task.project_id.trim()) {
    errors.push('project_id is required');
  }
  if (typeof task.workspace_dir !== 'string' || !path.isAbsolute(task.workspace_dir)) {
    errors.push('workspace_dir must be an absolute path');
  }
  if (!OPERATIONS.includes(task.operation)) {
    errors.push(`operation must be one of: ${OPERATIONS.join(', ')}`);
  }
  if (typeof task.prompt !== 'string' || !task.prompt.trim()) {
    errors.push('prompt is required');
  } else if (task.prompt.length > MAX_PROMPT_CHARS) {
    errors.push(`prompt exceeds ${MAX_PROMPT_CHARS} chars`);
  }
  if (typeof task.executor !== 'string' || !task.executor.trim()) {
    errors.push('executor is required');
  }
  const timeoutMs = task.limits?.timeout_ms;
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0 || timeoutMs > MAX_TIMEOUT_MS) {
    errors.push(`limits.timeout_ms must be an integer in 1..${MAX_TIMEOUT_MS}`);
  }
  const maxOut = task.limits?.max_output_bytes;
  if (maxOut !== undefined && (!Number.isInteger(maxOut) || maxOut <= 0)) {
    errors.push('limits.max_output_bytes must be a positive integer');
  }
  if (task.filesystem !== undefined) {
    if (!task.filesystem || typeof task.filesystem !== 'object' || Array.isArray(task.filesystem)) {
      errors.push('filesystem must be an object with access "read" or "read_write"');
    } else if (task.filesystem.access !== undefined && !FILESYSTEM_ACCESS_VALUES.includes(task.filesystem.access)) {
      errors.push('filesystem.access must be "read" or "read_write"');
    }
  }
  const auth = task.authorization;
  if (!auth || typeof auth !== 'object') {
    errors.push('authorization is required (decision, authorized_by, authorized_at)');
  } else {
    if (auth.decision !== 'approved') errors.push('authorization.decision must be "approved"');
    if (typeof auth.authorized_by !== 'string' || !auth.authorized_by.trim()) {
      errors.push('authorization.authorized_by is required');
    }
    if (!auth.authorized_at || Number.isNaN(Date.parse(auth.authorized_at))) {
      errors.push('authorization.authorized_at must be an ISO-8601 date-time');
    }
    if (auth.approved_capabilities !== undefined) {
      const caps = auth.approved_capabilities;
      if (!Array.isArray(caps) || caps.some((c) => typeof c !== 'string' || !c.trim())) {
        errors.push('authorization.approved_capabilities must be an array of capability strings');
      }
    }
  }
  return { ok: errors.length === 0, errors };
}
