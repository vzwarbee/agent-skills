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
- Work began despite an unresolved instruction conflict or missing safety prerequisite.

## Verification

- [ ] Applicable project instructions and task context were read.
- [ ] The request was routed through `using-agent-skills`.
- [ ] Only relevant skills were loaded.
- [ ] Assumptions, conflicts, and prerequisites were surfaced.
- [ ] Verification commands and scope boundaries are known before implementation.
