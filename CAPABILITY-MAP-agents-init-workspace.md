# Capability Map: Agents Init Workspace Awareness

## Objective

Upgrade `agents-init` from a session-only initializer into a web-workspace-aware initializer that can recommend and, after confirmation, generate scoped agent instructions for fullstack frameworks, split frontend/backend repositories, and single-purpose repositories.

## Modules

| Module id | Responsibility | Depends on |
|---|---|---|
| `workspace-evidence` | Inspect repository manifests, workspace configuration, scripts, dependencies, and relevant directory signals without modifying the target repository. | — |
| `workspace-classification` | Classify the evidence as `fullstack-framework`, `split-fullstack`, `frontend`, `backend`, or `ambiguous`, with confidence and a recommended setup. | `workspace-evidence` |
| `agents-init-generation` | Present the recommendation, localize interaction when requested, preserve user-owned content, and generate root and nested `AGENTS.md` files after confirmation. | `workspace-classification` |

Build order: `workspace-evidence` → `workspace-classification` → `agents-init-generation`.

## Cross-module boundaries

- Evidence collection is deterministic and read-only.
- Classification must cite the evidence that produced each role and confidence level.
- Generation must never run before classification and user confirmation.
- English is the default interaction and output language. Another language is used only when the user requests it.
- No additional `/agents-backend` or `/agents-frontend` commands are introduced.
- Existing `.agent-skills` state, package-managed markers, and native agent adapters remain compatible.

## Official evidence sources

- Next.js project structure: https://nextjs.org/docs/app/getting-started/project-structure
- npm workspaces: https://docs.npmjs.com/cli/v11/using-npm/workspaces
- pnpm workspaces: https://pnpm.io/workspaces
- Nuxt directory structure: https://nuxt.com/docs/4.x/directory-structure
