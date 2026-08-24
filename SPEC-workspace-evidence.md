# Spec: Workspace Evidence

Module id: `workspace-evidence`

## Objective

Provide `agents-init` with deterministic, read-only evidence about a web repository before any workspace role is inferred or any agent instruction file is written.

The consumer is the later `workspace-classification` module. Success means the same repository tree always produces the same normalized evidence report, including enough detail to distinguish a single fullstack framework from separate frontend/backend workspaces without relying only on directory names.

## Assumptions

1. The distribution continues to support Node.js 18 or newer and CommonJS.
2. The first implementation prioritizes JavaScript/TypeScript web repositories while recording generic manifests from other ecosystems as unresolved evidence.
3. Framework identity comes from declared dependencies and official configuration/directory signals, not from a directory name alone.
4. Repository inspection must remain bounded and must skip dependency, build, cache, VCS, and generated-output directories.
5. The analyzer ships inside `skills/agents-init/` so every supported agent receives the same logic with the skill.

## Public contract

Add a script:

```bash
node skills/agents-init/scripts/detect-web-workspace.js [project-directory]
```

The default project directory is the current working directory. The command writes one JSON document to stdout and sends actionable errors to stderr with a non-zero exit code.

Normalized output shape:

```json
{
  "schemaVersion": 1,
  "root": "/absolute/project/path",
  "packageManager": "npm",
  "workspaceConfig": {
    "kind": "npm",
    "patterns": ["apps/*", "packages/*"]
  },
  "units": [
    {
      "path": ".",
      "manifests": ["package.json"],
      "dependencies": ["next", "react"],
      "scripts": ["build", "dev", "test"],
      "signals": [
        { "kind": "framework", "name": "next", "source": "package.json" },
        { "kind": "directory", "name": "app", "source": "app" }
      ]
    }
  ],
  "warnings": []
}
```

The report contains evidence only. It must not contain a final role, confidence score, recommendation, generated prompt, or file mutation.

## Evidence rules

### Workspace topology

- Read npm/Yarn workspace patterns from root `package.json#workspaces` in array or `{ packages: [] }` form.
- Read pnpm workspace patterns from `pnpm-workspace.yaml` without introducing a YAML dependency; support the documented top-level `packages` list and report unsupported syntax as a warning.
- Record `pnpm-workspace.yaml`, `yarn.lock`, `package-lock.json`, `pnpm-lock.yaml`, and `bun.lock`/`bun.lockb` as package-manager evidence.
- Resolve workspace patterns only within the project root. Reject traversal outside the root.
- If no workspace configuration exists, inspect the root plus bounded top-level candidates that contain a recognized manifest. Directory names such as `frontend`, `backend`, `apps`, `web`, `api`, `client`, and `server` may locate candidates but never determine their role.

### JavaScript and TypeScript manifests

- Parse each discovered `package.json`.
- Normalize keys from `dependencies`, `devDependencies`, `peerDependencies`, and `optionalDependencies` into a sorted unique dependency list.
- Record script names, package name, private flag, and package type when present.
- Emit high-confidence framework evidence for declared packages, initially including:
  - Fullstack-capable: `next`, `nuxt`, `@sveltejs/kit`, `@remix-run/dev`.
  - Frontend: `react`, `vue`, `svelte`, `@angular/core`, `vite`.
  - Backend/API: `express`, `fastify`, `@nestjs/core`, `koa`, `@hapi/hapi`, `hono`.
- Record framework-specific directory/config signals only when the corresponding dependency exists. For example, `app`, `pages`, `src/app`, `src/pages`, and `next.config.*` supplement `next`; they do not independently prove Next.js.

### Generic web manifests

Record the presence, relative path, and ecosystem name for common backend manifests without classifying them:

- `pyproject.toml`, `requirements.txt` → Python
- `composer.json` → PHP
- `Gemfile` → Ruby
- `go.mod` → Go
- `pom.xml`, `build.gradle`, `build.gradle.kts` → JVM
- `*.csproj` at a bounded depth → .NET

Their semantic framework detection belongs in a later extension unless an official, dependency-backed rule is added with tests.

### Safety and limits

- Skip `.git`, `node_modules`, `.next`, `.nuxt`, `dist`, `build`, `coverage`, `.turbo`, `.cache`, and hidden tool caches.
- Do not execute package scripts, framework CLIs, shell files, or repository code.
- Do not read `.env`, credentials, source contents, database dumps, or user-home configuration.
- Do not follow symlinks outside the project root.
- Malformed manifests produce warnings and preserve the rest of the report when safe.

## Project structure

```text
skills/agents-init/
├── SKILL.md
└── scripts/
    └── detect-web-workspace.js

test/
└── workspace-analysis.test.js
```

The detector owns evidence collection. `SKILL.md` owns agent behavior and must not duplicate the detector's implementation details.

## Code style

Use the repository's existing CommonJS style and standard library only:

```js
'use strict';

const fs = require('node:fs');
const path = require('node:path');

function sortedUnique(values) {
  return [...new Set(values)].sort();
}
```

- Prefer small pure functions for parsing and normalization.
- Keep filesystem traversal separate from evidence interpretation.
- Use stable ordering for every array so reports and tests are deterministic.
- Use repository-relative POSIX-style paths in JSON, with an absolute canonical root.

## Testing strategy

Use `node:test` with temporary fixture repositories created under the OS temporary directory.

Required cases:

1. A root Next.js package produces dependency and App/Pages Router evidence but no classification.
2. npm workspaces resolve separate React and Express units.
3. pnpm workspace patterns resolve separate Vue and Nest units.
4. Directory names alone do not create frontend/backend framework signals.
5. Malformed `package.json` produces a warning without executing or modifying project files.
6. Ignored and out-of-root paths are not traversed.
7. Generic non-JavaScript web manifests are recorded as unresolved ecosystem evidence.

Commands:

```bash
# Focused
node --test test/workspace-analysis.test.js

# Full repository suite after package test discovery is updated
npm test

# Release gate
npm run validate:release
```

## Boundaries

### Always

- Return deterministic, source-cited evidence.
- Keep analysis read-only and root-bounded.
- Include warnings when evidence is incomplete or malformed.
- Test every supported manifest and workspace syntax.

### Ask first

- Adding a runtime dependency.
- Expanding semantic framework detection beyond documented dependency/config signals.
- Increasing traversal depth or reading source files.

### Never

- Execute repository code or package scripts during detection.
- Infer frontend/backend solely from folder names.
- Write `AGENTS.md` or any target-project file.
- Read secrets or traverse outside the selected project root.

## Success criteria

- The detector reports root Next.js, npm split workspaces, and pnpm split workspaces deterministically.
- The output separates evidence from classification and recommendations.
- No target repository file is created, modified, or deleted.
- Malformed and ambiguous projects degrade to warnings rather than guesses.
- Focused tests, the full test suite, and release validation pass.
- The implementation decisions remain traceable to the official sources listed in the capability map.

## Open questions

None for this module.
