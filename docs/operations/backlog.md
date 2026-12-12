# Backlog / pend?ncias ? ai-agent-bridge

Status: **atualizado** (invent?rio 2026-12-12, corre??es aplicadas no mesmo ciclo). 

## Corrigido nesta rodada
- [x] **Store lock**: lock advisory por task (`.locks/<id>.lock`, stale timeout) em save/append para reduzir race de escrita concorrente. (`src/store/store.js`, teste `tests/hardening.test.js`)
- [x] **RUNNING ?rf?o / reconcile**: `TaskService.reconcile()` + comando CLI `reconcile [--older-than-ms N]` marca RUNNING ?rf?o como `UNKNOWN` com evento `task.reconciled` e resultado persistido (sem retry). (`src/services/taskService.js`, `src/cli/bridge.js`)
- [x] **Expira??o de autoriza??o**: pol?tica suporta `maxAuthAgeMs` (opt-in, default `null` = compat?vel); quando configurado, nega autoriza??o expirada/futura. (`src/policy/policy.js`, `src/cli/bridge.js`)
- [x] **Contrato de evento**: adicionado `task.reconciled` a `EVENT_TYPES`. (`src/contracts/result.js`)
- [x] **Bin global-link (verifica??o)**: `npm link --dry-run` OK; `node src/cli/bridge.js --help` OK; shebang presente. Instala??o global real n?o executada para n?o poluir ambiente.
- [x] **Higiene/estrutura**: docs taxonomy, env baseline, CI, verify script, .env.example alinhado, mojibake corrigido.

## Produto / runtime (pendente ? requer decis?o/escopo)
- [ ] **E2E real OpenCode**: executar run real contra bin?rio/provider (consome cota). Bloqueio: requer cota/provider e aprova??o expl?cita para consumir quota. Bin?rio presente (`opencode v2.5.1`).
- [ ] **Orca adapter**: runner/adapter para supervis?o Orca (`worker-start/dispatch`) ? feature nova, fora do v0.1 por design; definir contrato antes de implementar.
- [ ] **Cancelamento cross-process**: reconcile cobre ?rf?os; cancelamento de processo vivo cross-process ainda exigiria sinaliza??o persistente (flag file/IPC).
- [ ] **Escopo de capability**: al?m de filesystem read/read_write (ex.: rede, comandos espec?ficos) ? requer modelagem de threat model.

## Qualidade / opera??o (pendente)
- [ ] **CI no GitHub**: workflow criado; confirmar primeira execu??o verde no remoto.
- [ ] **Lint/format/typecheck**: opcional (projeto zero-deps). Avaliar `node --check`/tsc `--checkJs`.
- [ ] **Pol?tica de release/versionamento**: CHANGELOG iniciado; definir cadence/tag.

## Baseline
- 2026-12-12: 63/63 testes passando (`npm test`), `node scripts/verify.mjs` OK, Node v26.13.1, Windows 10.
- Corre??es aplicadas sem mudan?a de contrato de produto (backward compatible).

## Daily inspection 2026-12-12 (repo-maintainer)
- Inspected: branch main sync 0/0, working tree clean, no stash/conflicts, .env untracked, last commit 2d7f49b.
- Classification: no CRITICA/ALTA findings. Structure P0/P1/P2 present (docs taxonomy, env baseline, CI, verify).
- Pending (unchanged): E2E real OpenCode (requires quota/CEO approval), Orca adapter, cross-process cancel, CI first green remote run confirmation.
- Validation: see daily report in aio-setup-playbook reports/daily/2026-12-12.md.
