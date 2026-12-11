# Implementation Status — AI Agent Bridge v0.1

Last updated: 2026-12-11 (first increment).

## Delivered (implemented)

| # | Deliverable | Where |
|---|---|---|
| 1 | Versioned task contract (v1.0) + factory/validator | `src/contracts/task.js` |
| 2 | Versioned result + event contracts (v1.0) | `src/contracts/result.js` |
| 3 | Task state machine (9 states, legal transitions only) | `src/contracts/stateMachine.js` |
| 4 | Local authorization policy (approver/date, allowlists, timeout cap) | `src/policy/policy.js` |
| 5 | Scope validation by project + allowed directory | `src/policy/policy.js` (`isWithinDir`, `evaluateTask`) |
| 6 | Local persistence (tasks/results/events/sessions, atomic writes) | `src/store/store.js` |
| 7 | Universal Runner interface (`run(ctx) -> result`, abort-aware) | `src/runners/runner.js` |
| 8 | MockRunner (success/fail/unknown/hang behaviors, call recording) | `src/runners/mockRunner.js` |
| 9 | OpenCodeRunner via `execFile` argv (timeout tree-kill, JSON/NDJSON capture, session extraction, no `--auto`, no retry) | `src/runners/opencodeRunner.js` |
| 10 | Structured logs (JSONL events per task) + security documentation | `src/services/taskService.js`, `docs/SECURITY.md` |
| — | TaskService orchestration (submit ? policy ? execute once ? terminal state/result/session/events) | `src/services/taskService.js` |
| — | CLI (`init/submit/execute/status/result/events/list`, exit codes 0/1/2/3) | `src/cli/bridge.js` |

## Tested (automated, `node --test` — 37/37 passing)

- Contracts: defaults, valid task, authorization/operation/path/timeout/prompt rejections, state machine legality, result/event validators (`tests/contracts.test.js`)
- Policy: allowlist inside/outside/traversal/sibling-prefix, executor/operation denials, timeout cap, missing approval (`tests/policy.test.js`)
- Store: roundtrips, listing order, unsafe-id rejection, atomic-write cleanliness (`tests/store.test.js`)
- Runners: MockRunner behaviors incl. abort; OpenCodeRunner argv contract (prompt as single argv, no `--auto`, flags passthrough), session extraction, exit/timeout/abort/unparseable mapping, `OPENCODE_BIN` handling (`tests/runners.test.js`)
- Service: invalid contract not persisted, policy-denied REJECTED without runner calls, happy path with persisted result+session+event sequence, FAILED/TIMEOUT/UNKNOWN terminals with exactly one runner call, unregistered executor, missing task (`tests/service.test.js`)
- CLI: init policy, submit?execute?status/result/events roundtrip via mock executor, outside-allowlist submit exits 3 persisted as REJECTED, usage errors exit 2 (`tests/cli.test.js`)

## Verified vs. not verified

- **Verified:** all of the above via the automated suite (`node --test`, 37/37), executed 2026-12-11 on this machine (Node stdlib only, no network, no model credits consumed — OpenCodeRunner tests use an injected fake spawner).
- **Not verified (explicit):** a live end-to-end run against the real `opencode` binary/model provider (would consume provider quota — deliberately not done in automated delivery); Orca supervision of bridge tasks (no Orca adapter in v0.1 by design); installer/global-link behavior of the `bin` entry (code path is exercised via `node src/cli/bridge.js` in tests).

## Known limitations (v0.1)

- Cancellation only works while the bridge process holds the AbortController in memory; persisted RUNNING tasks from a dead process are not resumed automatically.
- Store has no locking: concurrent bridge processes writing the same task file can race (single-process assumption).
- Authorization expiry windows are not enforced (presence/format of `authorized_at` only).
- Symlinked workspace paths are resolved lexically, not via realpath (see SECURITY.md).
- OpenCode JSON output parsing is tolerant (JSON or NDJSON; session-id keys searched recursively) because the exact `run --format json` envelope may evolve; exit 0 with unparseable output maps to `unknown`, never to silent success.

## Pending / future (explicitly out of v0.1)

- Relay ChatGPT ? Orca and any external/webhook integration
- Headless `opencode serve` HTTP adapter (phase 2)
- Codex / Claude / Grok / Copilot runners
- Orca supervised-worker adapter (`orca orchestration worker-start/dispatch`)
- Authorization expiry, per-operation capability scoping beyond allowlists
- Deployment or hosted service of any kind
