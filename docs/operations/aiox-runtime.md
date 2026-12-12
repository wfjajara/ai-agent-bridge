# AIOX runtime policy ? ai-agent-bridge

- **Vers?o instalada:** 5.4.1 (`project-development`), instalada em 2026-12-11.
- **Fonte:** Synkra AIOX (`aiox-core install --quiet --merge --ide claude-code`).
- **Diret?rios versionados pelo install:** `.aiox-core/`, `.claude/`, `.codex/`, `.cursor/`, `.gemini/`, `.antigravity/`, `.github/agents/` (conforme modelo AIOX).
- **Pol?tica:** n?o editar manualmente artefatos gerados do runtime; atualizar via AIOX. Mudan?as de produto v?o em `src/`, `tests/`, `docs/`.
- **Verifica??o:** `type .aiox-core\version.json` (Windows) / conferir `version` e `mode`.
