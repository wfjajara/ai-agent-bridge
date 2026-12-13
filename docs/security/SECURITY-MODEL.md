# Security Model — AI Agent Bridge (Public Summary)

## Scope
AI Agent Bridge is a local-first, single-user tool. Tasks are submitted from local files and executed through locally installed agent command-line tools. This public summary describes the security intent at a high level; it is not a complete threat model or a certification.

## Public security principles
1. **Explicit authorization:** a task must be reviewed and explicitly approved before execution.
2. **Workspace boundaries:** execution is restricted to configured, allowlisted workspace locations.
3. **Least privilege:** tools and filesystem access should be limited to the minimum capabilities required for the task.
4. **Bounded execution:** runs use time limits and bounded output capture.
5. **No automatic retry:** uncertain or failed outcomes require a deliberate human decision before another run.
6. **Credential hygiene:** credentials must be supplied through local environment or an approved secret store; never commit credentials or include them in task documents and logs.
7. **Local data protection:** task prompts, outputs, and execution history are local operational data and should be protected and backed up appropriately.

## Current boundaries
The current design is intended for local, single-user operation. It does not claim to provide a hosted public API, multi-user authorization, remote execution, or a managed relay service.

## Reporting and limitations
This document is a high-level public summary, not a complete security assessment. Security properties depend on the local machine, CLI providers, operating-system permissions, configuration, and the user's handling of credentials and task data.

Detailed internal threat-model notes, implementation review, and operational security evidence are retained in the private AIO security archive. No credentials or secret values belong in this repository.
