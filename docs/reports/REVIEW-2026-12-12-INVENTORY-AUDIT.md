# REVIEW-2026-12-12 — Inventário, auditoria multi-lente e revisão (ai-agent-bridge)

> Relatório formal da rodada de 2026-12-12 (CEO autorizou seguir para o próximo repo).
> Evidência ponto-no-tempo: não reescrever. Pendências vivas: `../operations/backlog.md`.

## 1. Inventário

| Item | Evidência |
|---|---|
| Versionados | 1.553 arquivos; produto (`src+tests+docs+scripts`) ≈ 30; restante é runtime AIOX vendorizado (`.aiox-core` 1.191 + `.claude/.agents/...`) |
| Produto | `src/` 10 arquivos (~1.492 linhas, zero deps, só stdlib), entrypoint `src/cli/bridge.js` (shebang, `bin` no package.json) |
| Testes | 7 arquivos, **63 testes** (`node --test`), tmp-isolated + fake spawner (sem rede/cota) |
| Git | `main` único branch, 0 PRs na história, 10 commits, 0/0 vs origin no início; repo PRIVATE |
| CI | 1 workflow (matrix ubuntu/windows × Node 20/22); **4 runs, 4× failure sem jobs iniciarem** |
| Segredos | `.env` local ignorado e não versionado; histórico limpo; env do produto = 3 vars com paridade total código × `.env.example` × baseline |
| Deps/vulns | Raiz 0 deps/0 vulns; `.aiox-core` 3 (1 high/2 moderate); health-dashboard 14 (1 critical dev-scope) |

## 2. Auditoria (3 lentes independentes, read-only)

1. **Estrutura/docs** — P0/P1/P2 presentes desde `9899c08` (repo-modelo), mas: mojibake real
   (`?` literal por acento) nas 6 docs vivas em PT, nascidas quebradas e com “corrigido”
   registrado no backlog/CHANGELOG; baseline 57/57 defasado vs 63 reais; `list`/`reconcile`
   e evento `task.reconciled` fora de README/ARCH/STATUS; CHANGELOG/CONTRIBUTING órfãos de link.
2. **Git/CI/deps** — nenhuma crítica confirmada (sem segredo trackeado, histórico limpo);
   ALTA: `.gitignore` permissivo (`.env.production`, `credentials.json`, `id_rsa`, `.npmrc`
   NÃO ignorados — vazamento latente via `git add .`); CI morto por **billing da conta**
   (anotação verbatim, run `48973316843`); vendor vulnerável sem dependabot; workflow sem
   hardening (permissions/persist-credentials/timeout/dispatch ausentes).
3. **Código** — produto limpo e verde (63/63, zero TODO, `execFile` argv-only, sem `shell:true`);
   riscos estruturais: runtime vendorizado = 98% dos arquivos com política de 7 linhas;
   bin não verificado como artefato (sem `+x` no git); `.env` nunca carregado (instrução do
   `.env.example` não funcionava); sem scripts `verify` no package.json.

## 3. Revisão — correções aplicadas nesta rodada (seguras/reversíveis)

| Sev. | Achado | Correção |
|---|---|---|
| ALTA | Mojibake `?` nas docs vivas em PT | Restaurados acentos em 6 arquivos; guard anti-mojibake no `verify.mjs` |
| ALTA | `.gitignore` latente | `.env.*` (+`!.env.example`) e padrões de credenciais; duplicata removida |
| ALTA | CI sem hardening/dispatch | `workflow_dispatch`, `permissions: contents: read`, `persist-credentials: false`, timeout 15, concurrency PR |
| MÉDIA | Baseline/STATUS defasados (57) | 63/63, data 2026-12-12, bullet hardening, linhas reordenadas |
| MÉDIA | `list`/`reconcile`/`task.reconciled` não documentados | README (+PowerShell + pré-req Node ≥20), ARCHITECTURE, STATUS |
| MÉDIA | `.env` nunca carregado | `.env.example`/baseline corrigidos (exportar no shell); vars internas do runner documentadas |
| MÉDIA | Sem `verify` npm / sem dependabot / sem CODEOWNERS-SECURITY | `npm run verify`; `dependabot.yml`; `.github/CODEOWNERS`; `SECURITY.md` (reporte ≠ SECURITY-MODEL) |
| MÉDIA | Fronteira vendor não-marcada + EOL misto | `.gitattributes` (lf + linguist-generated); `package.json` LF; inventário do runtime corrigido |
| BAIXA | Bin sem `+x`; verify escondendo resumo | Modo `+x` em `src/cli/bridge.js`; verify imprime resumo `tests/pass/fail` |
| Config | Flags legadas Docker/CodeRabbit-WSL | `core-config.yaml`: ambas `false` p/ este Windows (CEO) — idêntico a hub/digital-office |

Separado: `npm audit fix` não-breaking no health-dashboard (lockfile-only) — ver commit próprio.
Não tocado: lógica de produto, vendor L1/L2 (exceto as 2 flags L3 do core-config), branches, PRs (zero).

## 4. Evidência

- `node scripts/verify.mjs` / `npm run verify` → **ALL OK** (63 testes, smokes CLI/init, guard de encoding).
- YAML de `ci.yml` + `dependabot.yml` parseado OK.
- CI remota: **não executada** — billing (jobs not started em 1–2s, run `48973316843`). Gate válido atual = local. Não afirmar “CI verde”.
- Rotina diária formalizada no playbook (commit próprio) + registro Notion `AIO All-Repos Sync`.

## 5. Pendências (backlog vivo)

- **Externo/CEO:** billing GitHub (destrava CI + protection 403 no plano); majors do vendor via dependabot/upgrade de snapshot; cadência de release/tag.
- **Produto (decisão):** E2E real OpenCode (consome cota — aprovação explícita); Orca adapter; cancelamento cross-process; split do god-file `opencodeRunner.js` (466 linhas, test-guarded quando for tocado); testes CLI de `reconcile`; perna Node 26 na matriz.
- **Política:** manter ~1,5k arquivos vendorados rastreados × slim — decisão de framework (não deletar ad-hoc).
