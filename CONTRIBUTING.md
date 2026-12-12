# Contributing

## Princ?pios
- Mudan?as pequenas e rastre?veis; n?o quebrar os invariantes de seguran?a do bridge.
- N?o commitar `.env`, `.bridge-data/`, segredos ou outputs locais.
- Atualizar docs/operations quando comportamento/contrato mudar.

## Fluxo
1. Criar branch ou trabalhar em main conforme alinhado.
2. Rodar `npm test` e `node scripts/verify.mjs` antes de commit.
3. Atualizar `CHANGELOG.md` (se??o Unreleased).
4. N?o editar `.aiox-core/` manualmente (ver `docs/operations/aiox-runtime.md`).

## Conven??o de commit
Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`).
