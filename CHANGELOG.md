# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]
### Added
- Docs taxonomy (architecture/operations/reports/security), docs index, env baseline, backlog, verification and AIOX runtime policy.
- `scripts/verify.mjs` smoke/structure verification.
- CI workflow (GitHub Actions) running tests on push/PR.
- `.editorconfig`, `.nvmrc`, `CONTRIBUTING.md`, `LICENSE`.

### Changed
- README restructured; links updated to new docs layout.
- `.env.example` narrowed to variables actually used by the bridge.

### Fixed
- Mojibake/encoding issues in README and status/CLI text.

## [0.1.0] - 2026-12-11
### Added
- Initial v0.1: contracts, policy, store, runners (mock/opencode), service, CLI, tests.
- Filesystem capability model (`read` default, `read_write` with explicit approval).
- OpenCode effective-permission enforcement and pre-run verification.
