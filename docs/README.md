# Docs index — ai-agent-bridge

## Operação / status
- `IMPLEMENTATION-STATUS.md` = matriz AC→teste (não é backlog); `backlog.md` = pendências; não duplicar status entre os dois.
- [Implementation status / matriz verificada](operations/IMPLEMENTATION-STATUS.md)
- [Environment baseline](operations/env-baseline.md)
- [Verification](operations/verification.md)
- [Backlog / pendências](operations/backlog.md)
- [AIOX runtime policy](operations/aiox-runtime.md)

## Arquitetura / segurança
- [Architecture](architecture/ARCHITECTURE.md)
- [ADR-0001 — Transporte relay assinado HMAC](architecture/ADR-0001-hmac-relay-transport.md)
- [ADR-0002 — Contrato do Orca adapter (worker supervisionado)](architecture/ADR-0002-orca-adapter-contract.md)
- [Security model (design do bridge)](security/SECURITY-MODEL.md)

## Reports (históricos, ponto-no-tempo)
- [DELIVERY v0.1](reports/DELIVERY-v0.1.md)
- [DELIVERY v0.1 investigation](reports/DELIVERY-v0.1-INVESTIGATION.md)
- [Filesystem capabilities (2026-12-11)](reports/FILESYSTEM-CAPABILITIES-2026-12-11.md)
- [Verification final (2026-12-11)](reports/VERIFICATION-FINAL-2026-12-11.md)
- Review 2026-12-12 (inventário/auditoria/revisão) — documento interno movido ao vault privado (`e6051c2`); não versionado neste repo.

## Raiz do repo
- [CHANGELOG](../CHANGELOG.md) · [CONTRIBUTING](../CONTRIBUTING.md) · [SECURITY (reporte)](../SECURITY.md)

> Convenção: `operations/` = fonte viva; `reports/` = evidência datada (não reescrever, só acrescentar novos reports).
