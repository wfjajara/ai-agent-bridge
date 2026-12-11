# Architecture — AI Agent Bridge v0.1

## Context

This project is the first increment of the **AI Agent Bridge**: a local-first
facade through which other systems (initially Orca) can hand tasks to
heterogeneous coding agents without coupling to any one of them. A read-only
environment audit (OpenCode 2.4.5, Orca 1.4.304, Copilot/Codex/Claude/Grok
CLIs present) concluded that the safest first adapter is the OpenCode CLI
subprocess (`opencode run --format json`), behind a runner interface shared
by a deterministic MockRunner for tests.

## Principles

- **Agent-agnostic core:** contracts, policy, store and service depend only on the Runner interface, never on a vendor.
- **Runtime-independent & local-first:** plain files and processes on the developer machine; no server, tunnel or hosted component in v0.1.
- **Contracts over conventions:** tasks, results and events are versioned JSON (`contract_version/result_version = "1.0"`) validated at every boundary.
- **Authorization is explicit and separate:** a syntactically valid task is still not executable until local policy approves it (approver + timestamp + allowlists).
- **Adapters are replaceable:** OpenCode is the first runner; Codex/Claude/Grok/Copilot runners and an HTTP/serve runner are future adapters behind the same interface.

## Modules and dependency direction

```
cli --> services --> contracts
               +--> policy
               +--> store
               +--> runners (interface)
contracts: task.js (schema+factory) · result.js (result/event contracts) · stateMachine.js
policy:    allowlisted dirs / executors / operations, max timeout
store:     FileStore (.bridge-data/{tasks,results,events,sessions}, atomic JSON writes, safe ids)
runners:   runner.js (interface + redaction/session-id helpers)
           mockRunner.js (deterministic success/fail/unknown/hang behaviors)
           opencodeRunner.js (execFile argv, timeout tree-kill, JSON/NDJSON capture)
services:  taskService.js (submit -> policy -> AUTHORIZED/REJECTED -> execute once -> terminal state)
cli:       bridge.js (init/submit/execute/status/result/events/list; env BRIDGE_DATA_DIR, BRIDGE_POLICY_PATH, OPENCODE_BIN)
```

## Task contract (v1.0) — required fields

| Field | Rule |
|---|---|
| `contract_version` | exactly `"1.0"` |
| `id` | `[A-Za-z0-9_-]`, =128 chars (generated UUID when omitted) |
| `project_id` | non-empty string |
| `workspace_dir` | absolute path; must be inside a policy-allowed directory |
| `operation` | `inspect` \| `run_tests` \| `edit` \| `custom` |
| `prompt` | non-empty string, =100000 chars |
| `executor` | non-empty string (registry key; v0.1: `opencode`, `mock`) |
| `limits.timeout_ms` | integer 1..900000 (default 120000) |
| `limits.max_output_bytes` | positive integer (default 1048576) |
| `authorization.decision` | exactly `"approved"` |
| `authorization.authorized_by` | non-empty string (responsible human/service) |
| `authorization.authorized_at` | ISO-8601 date-time |

Result contract: `{ result_version, task_id, executor, status, output, error, exit_code, session_id, started_at, finished_at }` with `status ? succeeded|failed|timeout|cancelled|unknown`.
Event contract: `{ contract_version, task_id, type, at, payload }`, types `task.created|authorized|rejected|started|completed|failed|timeout|unknown|cancelled` (append-only JSONL per task).

## State machine

```mermaid
stateDiagram-v2
  [*] --> CREATED
  CREATED --> AUTHORIZED: policy allows
  CREATED --> REJECTED: policy denies
  AUTHORIZED --> RUNNING: execute()
  RUNNING --> COMPLETED: runner succeeded
  RUNNING --> FAILED: runner failed / executor missing
  RUNNING --> TIMEOUT: limits.timeout_ms elapsed
  RUNNING --> UNKNOWN: outcome unconfirmable
  RUNNING --> CANCELLED: abort signal
```

Only the transitions above are legal; terminal states never transition again. **Execution is single-shot**: no automatic retry at any layer — an `UNKNOWN` outcome is terminal and must be investigated (e.g. by checking the upstream session), never blindly re-run.

## Policy model

`evaluateTask(task, policy)` denies unless *all* hold: explicit approval (`decision/authorized_by/authorized_at`), `workspace_dir` inside an allowed root (resolved, `..` escapes rejected), executor and operation allowlisted, `timeout_ms` within policy max. Contract validity and policy approval are independent gates (defense in depth).

## Store layout (local-first persistence)

```
.bridge-data/
  tasks/<taskId>.json          full task documents (state transitions rewritten atomically)
  results/<taskId>.json        terminal result per task
  events/<taskId>.jsonl        append-only event log per task
  sessions/<taskId>.json       executor session id mapping for resume
```

Writes are atomic (temp file + rename); ids are validated against path traversal.

## Runner interface

```js
// ctx: { task, workspaceDir, sessionId|null, signal, timeoutMs }
// res: { status, output, error?, exitCode?, sessionId? }
run(ctx) -> Promise<res>
```

Runners must honor `ctx.signal`, respect `timeoutMs`, never retry internally, and never return credential material (outputs are redacted again by the OpenCode adapter before returning).

## OpenCode adapter specifics

- Invocation: `opencode run --format json [--session <id>] [--model <provider/model>] [--agent <name>] [--] <prompt>` via `execFile` argv arrays — **never a shell**, **never `--auto`** (permissions stay at the CLI/policy default).
- Binary resolution: `OPENCODE_BIN` env (single executable path/name, no shell splitting) or `opencode` on PATH.
- Capture: stdout capped at `limits.max_output_bytes`, stderr capped at 64 KiB, both secret-redacted; timeout/abort kills the process tree (Windows `taskkill /T /F`, POSIX process-group SIGKILL).
- Session: resumed via `--session` when a previous session id is stored; new ids are extracted from structured output (JSON or NDJSON, keys `sessionID/sessionId/session_id`) and persisted by the service.
- Outcome mapping: exit 0 + parseable output ? `succeeded`; exit 0 + unparseable ? `unknown`; spawner timeout ? `timeout`; external abort ? `cancelled`; spawn failure/nonzero ? `failed` (stderr tail as error).

## Extension points (future, not in v0.1)

Relay ChatGPT?Orca, external webhooks, headless serve adapter (`opencode serve` HTTP API), Codex/Claude/Grok/Copilot runners, Orca supervised-worker adapter (`orca orchestration worker-start/dispatch`), and policy expiry windows — all behind the same Runner/contract surface.
