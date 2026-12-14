# Backlog / pendências — ai-agent-bridge

Status: **atualizado** (inventário 2026-12-12, correções aplicadas no mesmo ciclo). 

## Corrigido nesta rodada
- [x] **Store lock**: lock advisory por task (`.locks/<id>.lock`, stale timeout) em save/append para reduzir race de escrita concorrente. (`src/store/store.js`, teste `tests/hardening.test.js`)
- [x] **RUNNING órfão / reconcile**: `TaskService.reconcile()` + comando CLI `reconcile [--older-than-ms N]` marca RUNNING órfão como `UNKNOWN` com evento `task.reconciled` e resultado persistido (sem retry). (`src/services/taskService.js`, `src/cli/bridge.js`)
- [x] **Expiração de autorização**: política suporta `maxAuthAgeMs` (opt-in, default `null` = compatível); quando configurado, nega autorização expirada/futura. (`src/policy/policy.js`, `src/cli/bridge.js`)
- [x] **Contrato de evento**: adicionado `task.reconciled` a `EVENT_TYPES`. (`src/contracts/result.js`)
- [x] **Bin global-link (verificação)**: `npm link --dry-run` OK; `node src/cli/bridge.js --help` OK; shebang presente. Instalação global real não executada para não poluir ambiente.
- [x] **Higiene/estrutura**: docs taxonomy, env baseline, CI, verify script, .env.example alinhado, mojibake corrigido (confirmado em bytes + guard no verify em 2026-12-12 — a alegação anterior não se sustentava nas docs em PT).

## Produto / runtime (pendente — requer decisão/escopo)
- [~] **E2E real OpenCode executado (autorizado 2026-12-13; 5 tasks single-shot, detalhe em IMPLEMENTATION-STATUS)**: cadeia provada ao vivo até o provider (verificação fail-closed barrando pré-modelo em 2 tentativas sem custo de geração; sessões reais persistidas nas 2 últimas), mas geração bem-sucedida **não** verificada — Anthropic (400 credit balance) e DeepSeek (402 insufficient balance) sem saldo. Correções derivadas: stdin do filho ignorado, texto de erro de timeout, cap de verificação 30s→120s. Pendente: financiar um provider (ou confirmar rota Copilot/OpenCode plan) e rodar **uma** task nova. Binário `opencode v2.5.1` (installed; probes originais de enforcement foram na v2.4.5).
- [~] **Orca adapter**: contrato definido em `docs/architecture/ADR-0002-orca-adapter-contract.md` (proposto; 1 task = max 1 worker via `worker-start`, idempotencia por `--retry-request bridge:<taskId>`, v1 somente-leitura por falta de enforcement verificavel de capability). Implementacao gated pela checklist de verificacao da ADR (receipt/`--retry-request`/timeout/estados formato de modelo) — nenhum codigo ainda.
- [ ] **Cancelamento cross-process**: reconcile cobre órfãos; cancelamento de processo vivo cross-process ainda exigiria sinalização persistente (flag file/IPC).
- [ ] **Escopo de capability**: além de filesystem read/read_write (ex.: rede, comandos específicos) — requer modelagem de threat model.

## Qualidade / operação (pendente)
- [ ] **CI no GitHub (BLOQUEADO por billing)**: workflow criado, mas 4/4 runs falharam com jobs *not started* — anotação verbatim (run `48973316843`): "The job was not started because recent account payments have failed or your spending limit needs to be increased." Gate válido atual = `npm run verify` local; não reportar "CI verde" até o billing destravar.
- [ ] **Lint/format/typecheck**: opcional (projeto zero-deps). Avaliar `node --check`/tsc `--checkJs`.
- [ ] **Política de release/versionamento**: CHANGELOG iniciado; definir cadence/tag.

## Registrado 2026-12-13 (revisao de arquitetura)

- **A2 (medio, decisao)** Fronteira de relay cross-bridge: `ARCHITECTURE.md` lista webhooks/relay como extensao futura, enquanto `gpt-openbot-bridge` ja implementa esse transporte (HMAC) com semantica de retry conflitante (503 retry x2 vs single-shot never-retry daqui). Registrar ADR curto avaliando o transporte HMAC como futuro adapter Runner/relay, resolvendo o conflito de retry. Sem merge de codigo agora.
- **A4 (baixa)** Renormalizacao EOL: 14 dos 46 arquivos proprios com CRLF apesar do `.gitattributes` (`* text=auto eol=lf`); status limpo esconde o drift. Um commit dedicado `chore: renormalize EOL` + verify, separado de mudancas funcionais.

## Baseline
- 2026-12-12: 63/63 testes passando (`npm test`), `node scripts/verify.mjs` OK, Node v26.13.1, Windows 10.
- Correções aplicadas sem mudança de contrato de produto (backward compatible).

## Daily inspection 2026-12-12 (repo-maintainer)
- Inspected: branch main sync 0/0, working tree clean, no stash/conflicts, .env untracked, last commit 2d7f49b.
- Classification: no CRITICA/ALTA findings. Structure P0/P1/P2 present (docs taxonomy, env baseline, CI, verify).
- Pending (unchanged): E2E real OpenCode (requires quota/CEO approval), Orca adapter, cross-process cancel, CI first green remote run confirmation.
- Validation: see daily report in aio-setup-playbook reports/daily/2026-12-12.md.

## Revisao manual multi-lente 2026-12-12
- Inventario/auditoria/revisao completos em `docs/reports/REVIEW-2026-12-12-INVENTORY-AUDIT.md`. Classificacao corrigida: sem CRITICA; ALTA = mojibake nas docs PT (corrigido nesta rodada + guard no verify) e CI bloqueado por billing (externo).
- Corrigido: baseline 63/63, docs de list/reconcile/task.reconciled, .env nao-carregado documentado, .gitignore credenciais, CI hardening, dependabot.yml, CODEOWNERS/SECURITY.md, .gitattributes linguist-generated, bin +x, core-config Windows.
- Pendente: billing GitHub (CEO/conta), vendor vulneravel via dependabot/upgrade, E2E real OpenCode (cota), Orca adapter, release/tag cadence, perna Node 26 na matriz, split do opencodeRunner.

## Registro 2026-12-13 (onda estate - manutencao)

- [x] **Secret scanning + push protection + Dependabot security updates habilitados** no GitHub (security_and_analysis = enabled nos tres) e Dependabot alerts ativados - ver padrao em aio-setup-playbook/aiox/repo-structure-standard.md (secao seguranca de repositorio).
- [x] **PRs draft obsoletos de 2026-11-27 fechados como superseded** quando aplicavel (conteudo ja incorporado em main); nenhum merge forcado.
- [x] **Correcoes seguras desta onda** aplicadas e verificadas localmente (verify ALL OK onde existe).

## Continuacao 2026-12-13 (A4 resolvido; A2 via ADR)

- [x] **A4 EOL renormalizado**: `git add --renormalize` nos arquivos proprios nao stageou nada (index ja LF em tudo); o drift era so no working tree (12 arquivos proprios w/crlf + `.gitignore` w/mixed, invisiveis no `git status` porque o Git normaliza na comparacao). Working tree convertido para LF (bytes identicos ao index: `git diff` vazio), confirmado por `git ls-files --eol` (own = tudo `w/lf`) e guard `own files LF-only` em `scripts/verify.mjs` contra recorrencia. Vendor `.aiox-core/**` e `*.ps1` (eol=crlf por atributo) fora de escopo.
- [x] **A2 ADR relay HMAC registrado** (proposto, sem merge de codigo): `docs/architecture/ADR-0001-hmac-relay-transport.md` resolve o conflito 503-retry (irmao) x single-shot (aqui) por separacao de camadas — retry confinado a entrega idempotente por deliveryId numa porta de egress separada; execucao segue single-shot. Implementacao futura condicionada a dedupe no receptor, vetor HMAC exato e runbook de sincronizacao de segredo (divergencia OpenBot x Actions secret registrada no irmao).
