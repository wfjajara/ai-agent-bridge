import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { isSafeId } from '../contracts/task.js';

function assertSafeId(id, label) {
  if (!isSafeId(id)) throw new Error(`${label} is not a safe store id: ${String(id)}`);
}

export class FileStore {
  constructor(dataDir) {
    this.dataDir = path.resolve(dataDir);
    this.tasksDir = path.join(this.dataDir, 'tasks');
    this.resultsDir = path.join(this.dataDir, 'results');
    this.eventsDir = path.join(this.dataDir, 'events');
    this.sessionsDir = path.join(this.dataDir, 'sessions');
  }

  _ensure(dir) {
    fs.mkdirSync(dir, { recursive: true });
  }

  _writeJsonAtomic(filePath, value) {
    this._ensure(path.dirname(filePath));
    const tmp = `${filePath}.tmp-${randomUUID()}`;
    fs.writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
    fs.renameSync(tmp, filePath);
  }

  _readJson(filePath) {
    if (!fs.existsSync(filePath)) return null;
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (err) {
      throw new Error(`corrupt store file ${filePath}: ${err.message}`);
    }
  }

  saveTask(task) {
    assertSafeId(task.id, 'task id');
    this._writeJsonAtomic(path.join(this.tasksDir, `${task.id}.json`), task);
    return task;
  }

  getTask(id) {
    assertSafeId(id, 'task id');
    return this._readJson(path.join(this.tasksDir, `${id}.json`));
  }

  listTasks() {
    if (!fs.existsSync(this.tasksDir)) return [];
    return fs.readdirSync(this.tasksDir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => this._readJson(path.join(this.tasksDir, f)))
      .filter(Boolean)
      .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)) || String(a.id).localeCompare(String(b.id)));
  }

  saveResult(result) {
    assertSafeId(result.task_id, 'task id');
    this._writeJsonAtomic(path.join(this.resultsDir, `${result.task_id}.json`), result);
    return result;
  }

  getResult(taskId) {
    assertSafeId(taskId, 'task id');
    return this._readJson(path.join(this.resultsDir, `${taskId}.json`));
  }

  appendEvent(event) {
    assertSafeId(event.task_id, 'task id');
    this._ensure(this.eventsDir);
    fs.appendFileSync(path.join(this.eventsDir, `${event.task_id}.jsonl`), `${JSON.stringify(event)}\n`, 'utf8');
    return event;
  }

  listEvents(taskId) {
    assertSafeId(taskId, 'task id');
    const filePath = path.join(this.eventsDir, `${taskId}.jsonl`);
    if (!fs.existsSync(filePath)) return [];
    return fs.readFileSync(filePath, 'utf8')
      .split('\n')
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line));
  }

  saveSession(taskId, session) {
    assertSafeId(taskId, 'task id');
    const record = {
      task_id: taskId,
      executor: session.executor,
      session_id: session.session_id,
      updated_at: new Date().toISOString(),
    };
    this._writeJsonAtomic(path.join(this.sessionsDir, `${taskId}.json`), record);
    return record;
  }

  getSession(taskId) {
    assertSafeId(taskId, 'task id');
    return this._readJson(path.join(this.sessionsDir, `${taskId}.json`));
  }
}
