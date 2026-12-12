# Verification ? ai-agent-bridge

## Comandos

```bash
npm test                  # testes unit?rios (node --test, stdlib, sem deps)
node scripts/verify.mjs   # smoke/estrutura (n?o consome provider)
```

## O que o verify cobre
- `node --test` passa.
- Arquivos/dirs obrigat?rios existem.
- `node src/cli/bridge.js --help` responde.
- `init` cria policy em diret?rio tempor?rio (smoke).

## O que o verify N?O cobre
- Execu??o real contra OpenCode/provider (consome cota) ? ver backlog.
- Concorr?ncia/lock do store.
- Comportamento de instala??o global do bin.

## Baseline registrada
- 2026-12-12: 57/57 testes passando, Node v26.13.1, Windows 10.
