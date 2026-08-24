# Changelog

All notable changes to the `fb-agent-skills` public distribution are documented here.

## Unreleased

### Changed

- Renamed the npm distribution from `@vzwarbee/agent-skills` to `fb-agent-skills` and the executable to `fb-agent-skills`. Existing `.agent-skills` state and managed markers remain compatible.
- Reduced the npm artifact to runtime files, self-contained skills, the README, and the license.

### Fixed

- Colocated supporting references inside each skill so individual and package-managed installations no longer contain broken shared-reference links.

## [1.0.1] - 2026-08-12

### Changed

- Made `package.json` the single source of truth for release versions and added `npm run version:sync` to update all plugin manifests.

### Fixed

- Made manifest validation independent of local Git tags so the same release check works in CI and source checkouts.

## [1.0.0] - 2026-08-12

### Added

- Safe public CLI commands for install, update, doctor, and uninstall without requiring a Git checkout.
- Shared-skill installation with thin adapters for OpenCode, Codex, Claude Code, Cursor, and Gemini CLI.
- Main engineering, backend planning, UI planning/design-system, independent testing, browser acceptance, mobile UI engineering, mobile acceptance, and `agents-init` workflows.
- Versioned installation state and package-owned instruction markers that preserve user content.

### Attribution

- Maintained from [Addy Osmani's Agent Skills](https://github.com/addyosmani/agent-skills), with upstream attribution retained.
