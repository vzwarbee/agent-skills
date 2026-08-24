# Implementation Plan: Workspace Evidence

Module id: `workspace-evidence`

## Overview

Add a dependency-free, read-only detector under `skills/agents-init/scripts/` that produces deterministic JSON evidence for web repository topology. This module does not classify the repository and does not write target-project instructions; it establishes the evidence boundary required by the later classification and generation modules.

## Architecture decisions

- Keep the detector inside the `agents-init` skill so every installed agent receives identical analysis logic.
- Implement the detector as a CommonJS module with exported pure helpers plus a CLI entry point guarded by `require.main === module`.
- Use Node.js standard-library filesystem and path APIs only; no runtime dependency or framework CLI execution.
- Normalize all arrays and repository-relative paths for deterministic reports.
- Treat package dependencies as primary framework evidence and config/directory names as supporting evidence only.
- Parse npm/Yarn workspace declarations fully and the documented simple pnpm `packages` list conservatively; unsupported YAML constructs become warnings.
- Preserve the current `agents-init` behavior until `workspace-classification` and `agents-init-generation` are approved and available.

## Dependency graph

```text
Evidence schema tests
        ↓
Manifest and workspace parsers
        ↓
Bounded repository discovery
        ↓
CLI JSON report
        ↓
Packaging and release validation
```

## Implementation slices

### Slice 1: Evidence schema and root package

Add failing tests for deterministic root-package analysis, dependency normalization, scripts, package manager evidence, Next.js supporting signals, and the strict absence of role/classification output. Implement the smallest analyzer needed to pass them.

### Slice 2: Split workspace discovery

Add failing tests for npm workspace arrays/object form and pnpm workspace package patterns. Implement root-bounded pattern expansion and unit discovery for separate React/Express and Vue/Nest workspaces.

### Slice 3: Safety and ecosystem evidence

Add failing tests for malformed manifests, ignored directories, misleading directory names, out-of-root patterns, symlinks, and generic Python/PHP/Ruby/Go/JVM/.NET manifests. Implement warning-based degradation and bounded traversal.

### Slice 4: Distribution integration

Broaden the test script to discover both installer and workspace-analysis tests, assert that the detector is present in the packed artifact, document its evidence-only contract, and run the complete release gate.

## Verification checkpoints

### After slices 1–2

- Focused detector tests pass.
- Existing installer tests pass unchanged.
- Reports contain evidence but no role, confidence, recommendation, or mutations.

### After slices 3–4

- `npm test` passes all test files.
- `npm run validate:release` passes skills, evals, references, artifact paths, commands, versions, and pack inspection.
- A tarball smoke test runs the detector against temporary Next.js and split-workspace fixtures.
- `git diff --check` reports no whitespace errors.

## Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Workspace globs escape the selected root | High | Normalize every resolved path, reject traversal, and test `../` patterns. |
| Directory names create false frontend/backend roles | High | Emit location evidence only; classification is forbidden in this module. |
| YAML edge cases produce incorrect pnpm units | Medium | Support only the documented simple `packages` list and warn on unsupported syntax. |
| Large repositories make scanning slow | Medium | Inspect only root/workspace candidates at bounded depth and skip generated/dependency directories. |
| A new script is omitted from npm output | Medium | Keep it under the already-packed `skills/` tree and assert its tarball path. |

## Open questions

None for this module.
