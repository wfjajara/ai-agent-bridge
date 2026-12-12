# Backlog / pend?ncias ? ai-agent-bridge

Status: **aberto** (invent?rio 2026-12-12). Itens n?o resolvidos neste ciclo; estruturar antes, corrigir em stories separadas.

## Produto / runtime (pendente)
- [ ] **E2E real OpenCode**: executar run real contra bin?rio/provider (consome cota) para confirmar confinamento end-to-end al?m da verifica??o de config efetiva.
- [ ] **Orca adapter**: runner/adapter para supervis?o Orca (`worker-start/dispatch`) ? fora do v0.1 por design.
- [ ] **Bin global-link**: verificar comportamento de instala??o/global link do `bin` (`ai-agent-bridge`).
- [ ] **Store lock**: evitar race em escrita concorrente no mesmo task file (assun??o single-process hoje).
- [ ] **RUNNING ?rf?o**: definir retomada/limpeza para task RUNNING persistida de processo morto.
- [ ] **Cancelamento persistente**: cancelamento s? funciona com AbortController em mem?ria.
- [ ] **Expira??o de autoriza??o**: `authorized_at` s? validado por presen?a/formato; sem janela de expira??o.
- [ ] **Escopo de capability**: al?m de filesystem read/read_write.

## Qualidade / manuten??o (pendente)
- [ ] CI (GitHub Actions) ? workflow adicionado nesta estrutura??o; confirmar primeira execu??o verde no GitHub.
- [ ] Lint/format/typecheck (opcional; projeto ? zero-deps por design).
- [ ] Pol?tica de release/versionamento (CHANGELOG iniciado; definir cadence).

## Observa??es
- Testes unit?rios: 57/57 passando (baseline 2026-12-12, `node --test`).
- Nenhum item acima foi corrigido nesta mudan?a de estrutura.
