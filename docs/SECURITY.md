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
3. **No `--auto`.** The OpenCode adapter never auto-approves permissions. It
   injects explicit allow/deny rules (see invariant 9) instead of relying on
   interactive approval or on whatever the ambient config happens to say;
   no `ask` rules are emitted by the Bridge.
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
8. **Filesystem capability is explicit and separate from approval.** Every task
   declares `filesystem.access`: `"read"` (default; absence — including legacy
   v1.0 tasks — means read) or `"read_write"`. `"read_write"` additionally
   requires the specific capability `filesystem.read_write` in
   `authorization.approved_capabilities`; a generic `decision: "approved"`
   never grants write access, and neither the executor choice nor the prompt
   can raise the capability. Operation `edit` requires `read_write` with that
   specific approval; `custom` is not an unrestricted bypass (the same
   capability rules apply). Policy denies invalid capability values and
   malformed `approved_capabilities`, checks the workspace against
   allowlisted roots after canonicalizing through the nearest existing
   ancestor (realpath — symlinks/junctions escaping an allowed root are
   rejected where the path exists), and the service re-checks capability
   compatibility at execution time so a tampered/legacy `AUTHORIZED` task
   never reaches a runner without `read_write`.
9. **Effective OpenCode permissions are forced and verified, not assumed.**
   The OpenCode adapter never inherits the shared background service (which
   would ignore per-run env config): it spawns `opencode run --standalone`
   with a bridge-generated config delivered inline via
   `OPENCODE_CONFIG_CONTENT` (highest-precedence config source in v2.4.5,
   verified empirically), `OPENCODE_DISABLE_PROJECT_CONFIG=1` for the child
   only, an explicit `--agent`, deny-by-default permission rules (shell,
   external directories, web, subagents, skills, MCP and Code Mode denied;
   edits only inside the workspace in `read_write`, denied everywhere in
   `read`; `.env*` reads/edits denied in both) and matching hard-deny
   `policies`. Before running, the adapter asks the same binary — same
   env/cwd/standalone flags — for its effective merged agent permissions
   (`debug agents --standalone`) and evaluates protected probes; any
   mismatch, spawn failure or timeout blocks execution closed (fail
   safe). No temporary config files are written and no global/project
   config is modified: the child env is discarded with the process. Never
   `--auto`.
10. **Safe persistence.** Store ids are restricted to `[A-Za-z0-9_-]` (no path
   traversal); writes are atomic (temp + rename); the data directory
   (`.bridge-data/`, git-ignored) holds prompts/outputs and must be treated
   as sensitive local state — back it up/protect it like source code.

## Residual risks and honest limitations

- **Policy is a text file.** `.bridge-policy.json` lives next to the code; anyone
  who can edit it (or the task file) already has local code execution. The
  policy is a safety rail against accidental/misrouted tasks, not a sandbox
  against a hostile local user.
- **Path canonicalization is best-effort at the edges.** Policy canonicalizes
  through the nearest *existing* ancestor via realpath (symlinks/junctions
  escaping an allowed root are rejected where the path exists; the
  non-existent remainder is appended lexically), and OpenCode canonicalizes
  external paths itself before its `external_directory` check. Hard links
  are not separately tracked (they share an inode inside the same tree or
  point at names the permission layer still sees), and a path created
  mid-run through a newly planted symlink inside the workspace relies on
  OpenCode's canonicalization, not the Bridge's pre-run check.
- **Higher-precedence OpenCode config is detected, not eliminated.** Managed
  system config (`%ProgramData%\opencode`, MDM) and Console policies outrank
  user/project config; the Bridge cannot rewrite them (and does not try).
  Its inline env config is appended last among user/project sources and the
  pre-run verification evaluates the *effective* merged permissions, so a
  higher-authority rule that widened a probed action would be caught and
  block the run. Exotic resource patterns not represented in the probe set
  are a residual risk. Plugins loaded from the user's own global config are
  trusted local code (same trust level as the config itself) and are not
  sandboxed by permissions or policies.
- **Relative-path semantics are OpenCode's.** Internal read/edit resources
  are location-relative; the Bridge denies `../*` edits/reads and absolute
  paths outside the workspace, but confinement ultimately depends on
  OpenCode's normalization of relative paths against the Location/worktree
  it computed for the standalone server (cwd = authorized workspace).
- **Stdout redaction is pattern-based** (known token shapes). Novel secret
  formats may pass through into stored outputs; treat `.bridge-data/` accordingly.
- **The agent CLI itself** runs with the host user's authority outside the
  permission layer (its process can still read files the OS permits; the
  permission envelope governs its *tools*). Shell is denied in both
  capabilities, so e.g. `run_tests` tasks cannot execute test commands
  through the shell tool — that is intentional in this increment.
- **Declared vs effective vs verified.** `filesystem.access` is the declared
  capability; `approved_capabilities` is the specific approval; policy
  AUTHORIZED is the internal decision; the OpenCode permission list checked
  by the pre-run verification is the effective tool permission. A completed
  task proves the agent ran under that envelope as far as `debug agents`
  reports — it is not a sandbox proof against a hostile agent process.
- **Session resume** (`--session`) trusts the upstream CLI's session store;
  a stale/wrong session id simply continues that upstream session.

## Operational guidance

- Keep `.bridge-data/` and `.bridge-policy.json` out of version control
  (already git-ignored) and out of shared backups/sync folders when possible.
- Prefer narrow `allowedDirs` (one project at a time) over `$HOME`.
- Set `OPENCODE_BIN` to an absolute path in locked-down setups.
- Review `events/<taskId>.jsonl` + `results/<taskId>.json` after any
  `UNKNOWN` outcome before deciding to re-run anything.
