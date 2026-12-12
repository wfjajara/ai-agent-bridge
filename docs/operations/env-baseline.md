# Environment baseline ? ai-agent-bridge

## Vari?veis usadas pelo projeto

| Vari?vel | Obrigat?ria | Default | Efeito |
|---|---|---:|---|
| `BRIDGE_DATA_DIR` | n?o | `./.bridge-data` | Diret?rio de persist?ncia local (tasks/results/events/sessions) |
| `BRIDGE_POLICY_PATH` | n?o | `./.bridge-policy.json` (se existir) | Policy file carregada pelo CLI |
| `OPENCODE_BIN` | n?o | `opencode` | Caminho/nome do bin?rio OpenCode usado pelo `OpenCodeRunner` |

## Vari?veis N?O usadas pelo projeto

O `.env.example` anterior continha chaves gen?ricas do template AIOX (LLMs, Supabase, ClickUp, Sentry, Railway, Vercel etc.). **N?o s?o lidas pelo ai-agent-bridge.** N?o configure segredos aqui sem necessidade.

## Arquivos locais

- `.env` ? local, **gitignored**, n?o commitar. Manter apenas valores necess?rios.
- `.env.example` ? template m?nimo do projeto (este baseline ? a fonte de verdade).
- `.bridge-policy.json` ? gerado por `node src/cli/bridge.js init` (allowlist local; revisar antes de aprovar tarefas).
- `.bridge-data/` ? dados locais de execu??o (gitignored).

## Perfil de m?quina

Caminhos/ambiente desta m?quina: ver `C:\Users\WFJA\orca\projects\aio-setup-playbook\profiles\wfjajara-windows.md` (fonte ?nica de perfil).
