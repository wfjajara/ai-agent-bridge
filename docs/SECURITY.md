# Security — AI Agent Bridge v0.1

## Scope and threat model

Single-user, local-first tool on the developer's machine. The bridge accepts
task documents from local files/submitters and executes them through local
agent CLIs. Assets at risk: filesystem contents of the workspace, local
credentials reachable by agent CLIs, and the integrity of task history.

Out of scope for v0.1 (by design): public endpoints, tunnels, webhooks,
remote command execution, hosted relays, multi-user authorization.

## Invariants

1. **No execution on arrival.** A submitted task is persisted as `CREATED`, then
   must pass BOTH contract validation and local policy evaluation
   (explicit `approved` decision + named approver + timestamp, allowlisted
   directory/executor/operation, timeout within policy cap) to reach
   `AUTHORIZED`. Anything else lands in terminal `REJECTED` and never runs.
2. **No shell interpolation.** Runners receive argv arrays (`execFile`, `shell: false`).
   Prompts containing shell metacharacters (`;`, `&&`, `$(…)`, quotes) are a
   single argv element — covered by tests at the spawner boundary.
3. **No `--auto`.** The OpenCode adapter never auto-approves permissions; the
   agent CLI's own permission policy/config decides interactive approvals.
4. **Workspace confinement.** Execution cwd is the task's `workspace_dir`, which
   must resolve inside a policy-allowed directory. `..` traversal and sibling-
   prefix tricks (`root-evil` vs `root`) are rejected by resolved-path checks.
5. **Bounded execution.** Every run has a hard timeout (default 120s, policy
   cap 900s) that kills the whole process tree (Windows `taskkill /T /F`;
   POSIX process-group SIGKILL), capped stdout capture, and capped stderr.
6. **No automatic retries.** Timeouts and unknown outcomes are terminal states
   recorded as such; re-execution is a new, explicit human action.
7. **No credential material in artifacts.** Runner outputs are redacted
   (Bearer tokens, `ghp_/gho_/github_pat_…`, `sk-…`) before storage; the
   OpenCode binary is selected by `OPENCODE_BIN` (single executable, never a
   shell command line) so no secrets need to be embedded in task documents.
8. **Safe persistence.** Store ids are restricted to `[A-Za-z0-9_-]` (no path
   traversal); writes are atomic (temp + rename); the data directory
   (`.bridge-data/`, git-ignored) holds prompts/outputs and must be treated
   as sensitive local state — back it up/protect it like source code.

## Residual risks and honest limitations

- **Policy is a text file.** `.bridge-policy.json` lives next to the code; anyone
  who can edit it (or the task file) already has local code execution. The
  policy is a safety rail against accidental/misrouted tasks, not a sandbox
  against a hostile local user.
- **Path resolution uses `path.resolve`, not `realpath`.** A symlinked directory
  inside an allowed root pointing outside it is not chased in v0.1.
- **Allowlist check is prefix-based on resolved paths** — correct for `..` and
  sibling prefixes, but hard links/junctions are not separately audited.
- **Stdout redaction is pattern-based** (known token shapes). Novel secret
  formats may pass through into stored outputs; treat `.bridge-data/` accordingly.
- **The agent CLI itself** may read/write whatever its own permissions allow
  inside the workspace (and beyond, per its config). The bridge constrains
  *which* directory a task may target and *whether* it may run — it does not
  sandbox the agent process.
- **Session resume** (`--session`) trusts the upstream CLI's session store;
  a stale/wrong session id simply continues that upstream session.

## Operational guidance

- Keep `.bridge-data/` and `.bridge-policy.json` out of version control
  (already git-ignored) and out of shared backups/sync folders when possible.
- Prefer narrow `allowedDirs` (one project at a time) over `$HOME`.
- Set `OPENCODE_BIN` to an absolute path in locked-down setups.
- Review `events/<taskId>.jsonl` + `results/<taskId>.json` after any
  `UNKNOWN` outcome before deciding to re-run anything.
