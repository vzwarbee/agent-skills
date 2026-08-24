---
name: agents-init
description: Initializes an agent session with the repository's instructions, skill router, and task context. Use when starting a new coding-agent session, refreshing context after a handoff, or explicitly asking to initialize Agent Skills.
---

# Agents Init

## Overview

Initialize the current coding-agent session with only the context needed to work safely. This is the shared workflow used by thin agent-specific command adapters; the workflow itself is not duplicated per agent.

## When to Use

Use when starting a new session, refreshing context after a task handoff, or explicitly invoking `agents-init`.

Do not use it as a substitute for a task-specific workflow, and do not load every skill into context.

## Workflow

1. Read the nearest project instructions and identify their scope. Do not copy project-only instructions into another project or global file.
2. Read the task, current repository status, relevant package/build/test instructions, and any handoff or persisted decision files that the task names.
3. Invoke `using-agent-skills` to classify the request and load the minimum sufficient workflow and specialists.
4. Surface assumptions, conflicts, missing prerequisites, and safety boundaries before making changes.
5. For non-trivial work, establish the task plan and verification commands before implementation.
6. Keep user-owned configuration, credentials, unrelated files, and production data outside the task scope.

## Workspace Evidence (Foundation)

When repository topology matters, the installed skill includes a read-only evidence collector:

```bash
node <agents-init-skill-directory>/scripts/detect-web-workspace.js <project-directory>
```

The script reports normalized manifests, dependencies, scripts, workspace configuration, and framework/config/directory signals as JSON. It does not execute repository code, classify a workspace as frontend/backend/fullstack, recommend an agent layout, or write `AGENTS.md`. Treat directory names as location evidence only. Classification, user confirmation, localization, and instruction generation remain separate workflow stages and must not be guessed from this evidence-only module.

Evidence rules are grounded in the official [Next.js project structure](https://nextjs.org/docs/app/getting-started/project-structure), [npm workspaces](https://docs.npmjs.com/cli/v11/using-npm/workspaces), [pnpm workspaces](https://pnpm.io/workspaces), and [Nuxt directory structure](https://nuxt.com/docs/4.x/directory-structure) documentation.

## Session Handoff

When a handoff exists, preserve its requirement, acceptance criteria, known limitations, and verification evidence. Do not treat a previous agent's claims as proof; rerun relevant checks. For independent acceptance, use `independent-testing` in a separate session.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| “I already know this repository.” | Current instructions, status, and decisions may have changed; initialize from evidence. |
| “Loading all skills is safer.” | Unrelated context hides the relevant workflow and wastes tokens; route lazily. |
| “The previous agent said it passed.” | Treat handoff claims as leads and verify the relevant behavior independently. |
| “Global instructions are convenient to copy.” | Project-scoped rules can be unsafe or misleading elsewhere; preserve scope boundaries. |

## Red Flags

- Project instructions were ignored or copied into a global/user configuration.
- The entire skill catalog was loaded before classification.
- A handoff was accepted without checking its requirements or verification evidence.
- Credentials, production data, or unrelated configuration were read or changed.
- Workspace evidence was treated as a final role or generated configuration without classification and confirmation.
- Work began despite an unresolved instruction conflict or missing safety prerequisite.

## Verification

- [ ] Applicable project instructions and task context were read.
- [ ] The request was routed through `using-agent-skills`.
- [ ] Only relevant skills were loaded.
- [ ] Assumptions, conflicts, and prerequisites were surfaced.
- [ ] Verification commands and scope boundaries are known before implementation.
- [ ] If workspace evidence was collected, it remained read-only and was not presented as a final classification.
