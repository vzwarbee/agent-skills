# Task List: Workspace Evidence

Module id: `workspace-evidence`

## Task 1: Define root evidence behavior with tests

**Description:** Add a focused `node:test` file that specifies the JSON schema, deterministic ordering, root package metadata, package-manager evidence, Next.js dependency/config/directory signals, and the absence of classification fields.

**Acceptance criteria:**

- [x] A temporary Next.js fixture produces the approved schema and normalized evidence.
- [x] The report contains no role, confidence, recommendation, or generated instructions.
- [x] The new test fails because the detector does not exist yet.

**Verification:**

```bash
node --test test/workspace-analysis.test.js
```

**Dependencies:** None.

**Files:** `test/workspace-analysis.test.js`.

## Task 2: Implement the root evidence detector

**Description:** Add the CommonJS detector module and CLI entry point with root package parsing, dependency/script normalization, package-manager evidence, framework package signals, and deterministic JSON output.

**Acceptance criteria:**

- [x] Task 1 tests pass.
- [x] The CLI accepts an optional project directory and defaults to `cwd`.
- [x] Errors use stderr and a non-zero exit status without stack-trace noise for expected input failures.

**Verification:**

```bash
node --test test/workspace-analysis.test.js
node skills/agents-init/scripts/detect-web-workspace.js .
```

**Dependencies:** Task 1.

**Files:** `skills/agents-init/scripts/detect-web-workspace.js`.

## Task 3: Add npm and pnpm split-workspace discovery

**Description:** Extend tests and implementation for npm workspace arrays/object form and conservative pnpm `packages` lists, including root-bounded glob expansion and multiple workspace units.

**Acceptance criteria:**

- [x] React/Express npm workspaces are discovered as separate evidence units.
- [x] Vue/Nest pnpm workspaces are discovered as separate evidence units.
- [x] Workspace units and signals remain deterministically sorted.

**Verification:**

```bash
node --test test/workspace-analysis.test.js
```

**Dependencies:** Task 2.

**Files:** detector and focused test file.

## Checkpoint: Core evidence

- [x] Focused detector tests pass.
- [x] Existing installer tests pass.
- [x] No target fixture file is modified.
- [x] No classification field appears in output.

## Task 4: Enforce safety and generic ecosystem evidence

**Description:** Cover malformed manifests, ignored directories, misleading directory names, traversal patterns, symlinks, and bounded generic backend manifest discovery.

**Acceptance criteria:**

- [x] Invalid JSON and unsupported pnpm syntax produce warnings without aborting safe evidence collection.
- [x] `../` patterns and out-of-root symlinks are rejected or ignored with evidence.
- [x] Generic ecosystem manifests are recorded but not semantically classified.

**Verification:**

```bash
node --test test/workspace-analysis.test.js
```

**Dependencies:** Task 3.

**Files:** detector and focused test file.

## Task 5: Integrate tests, packaging, and documentation

**Description:** Make `npm test` discover all repository tests, verify the detector ships in the tarball, and document the evidence-only interface and official sources.

**Acceptance criteria:**

- [x] `npm test` runs installer and workspace-analysis tests.
- [x] Packed artifact contains `skills/agents-init/scripts/detect-web-workspace.js`.
- [x] `agents-init` documentation identifies this module as read-only groundwork and does not claim classification/generation is complete.

**Verification:**

```bash
npm test
npm run validate:release
```

**Dependencies:** Task 4.

**Files:** `package.json`, `test/installer.test.js`, `skills/agents-init/SKILL.md`, and relevant documentation.

## Checkpoint: Module complete

- [x] All specification success criteria pass.
- [x] Release validation and tarball smoke test pass.
- [x] `git diff --check` passes.
- [x] Final review confirms read-only evidence collection and no hidden classification behavior.
