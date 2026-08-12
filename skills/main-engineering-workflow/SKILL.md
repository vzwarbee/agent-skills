---
name: main-engineering-workflow
description: Orchestrates a single-session full-stack engineering workflow from request through plan, implementation, self-check, and tester handoff. Use when OpenCode handles a non-trivial product feature across backend, frontend, database, API, or UI concerns. Do not use for tiny informational requests, review-only work, or separate acceptance testing.
---

# Main Engineering Workflow

## Overview

This is the main OpenCode workflow for a long-lived engineering session. It keeps product reasoning, backend work, frontend work, integration, and verification in one context while composing specialist skills only when the task needs them.

The workflow ends with a self-check and a tester handoff. It does not impersonate the independent Tester.

## When to Use

Use for feature work, full-stack changes, product requests that may span layers, and implementation work that needs a plan before code.

Do not use it as a replacement for a focused bug, review, deployment, or specialist workflow when no product implementation is involved. Those workflows may still be invoked inside the main session when relevant.

## Workflow

Follow this sequence in the same session:

```text
REQUEST
   ↓
PLAN
   ↓
RESOLVE REQUIRED PRODUCT/UI DECISIONS
   ↓
IMPLEMENT
   ├── Backend
   ├── Frontend
   └── Integration
   ↓
SELF-CHECK
   ↓
TESTER HANDOFF
```

### 1. Establish focused context

Before planning:

1. Read the applicable project/global instructions.
2. Inspect only the relevant source, tests, schemas, routes, components, and configuration.
3. Find one nearby implementation to use as a pattern.
4. Check persisted project decisions and, for UI work, the UI profile.
5. Reuse context already established in this session. Do not rescan unchanged parts of the repository without a reason.

If the specification conflicts with the existing architecture, surface the conflict. Existing architecture wins unless the user approves a deliberate change.

### 2. Plan mode is read-only

In Plan mode, do not modify source code, generated artifacts, database schemas, or UI profiles. Inspect enough to:

- map affected backend, frontend, database, API, and integration surfaces;
- identify existing architecture, naming, validation, errors, components, and data conventions;
- identify unresolved product decisions and meaningful UI decisions;
- trace the end-to-end data path;
- propose ordered, verifiable implementation slices.

Do not ask the user to choose standard engineering practice. Apply validation, authorization, safe error handling, injection prevention, appropriate tests, and migration safety automatically through the relevant specialist skills.

### 3. Separate decisions by authority

Ask only when more than one valid behavior would change the product. Present concise selectable options, for example:

```text
Who may publish this content?

○ Admin only
○ Admin + Editor
○ Any author
```

Engineering decisions belong to the session: validation, authorization mechanics, constraints, transactions, concurrency, idempotency, API shape, test strategy, security controls, and performance safeguards. Explain a material trade-off, but do not turn routine engineering into a questionnaire.

Before asking, check conversation context, persisted decisions, the existing contract, and the UI profile. Never ask a resolved question again.

### 4. Route skills contextually

Always use this workflow for in-scope feature work. Add only the relevant skills:

| Concern | Compose with |
|---|---|
| Backend, data, auth, or server behavior | `backend-planning`, then `api-and-interface-design`, `security-and-hardening`, `performance-optimization`, `debugging-and-error-recovery`, or `test-driven-development` as relevant |
| Frontend or UI | `ui-planning`, `ui-design-system`, and `frontend-ui-engineering` |
| Full-stack feature | `backend-planning` + `ui-planning` + relevant API/security/performance/testing skills |
| Tests or a failure discovered during work | `test-driven-development` and, for failures, `debugging-and-error-recovery` |
| Architectural decision or durable product rule | `documentation-and-adrs`, using the project decision format below |

Do not load every skill by default. Do not create a backend agent, frontend agent, coder agent, reviewer agent, or hidden sub-session for this workflow.

### 5. Plan the complete flow

For a full-stack feature, make the contract coherent across:

```text
Database → Domain/service → API → DTO/response contract
         → Frontend data layer → UI → Loading/error/success feedback
```

Check field names, validation, enums, permissions, pagination/filtering, errors, loading states, empty states, and optimistic/concurrent behavior across every boundary. Follow `planning-and-task-breakdown` for dependency ordering and vertical slices.

### 6. Implement approved slices

After required product/UI decisions are resolved:

1. Follow the approved plan; pause if a material product behavior changes.
2. Implement thin vertical slices using `incremental-implementation`.
3. Use `test-driven-development` for changed behavior unless the change is purely static documentation/configuration.
4. Reuse existing architecture, contracts, components, and infrastructure.
5. Modify the minimum necessary surface and avoid unrelated refactors or dependencies.
6. Integrate backend and frontend in the same session, checking the real contract rather than inventing a parallel mock contract.

### 7. Persist durable decisions

First use the project's existing ADR or decision convention. If none exists, use `.project/decisions.md` or `docs/architecture-decisions.md` and follow [`project-decisions-format`](../../references/project-decisions-format.md).

Persist only durable business rules and architectural decisions: permissions, deletion/lifecycle semantics, authentication strategy, publication workflow, storage strategy, or other decisions future work must reuse. Do not record transient implementation notes, temporary debugging details, or unresolved questions as decisions.

### 8. Self-check

After implementation, run the repository's relevant build/typecheck, focused tests, full relevant tests, and lint commands. Also check:

- API/frontend contract consistency;
- obvious runtime or console errors;
- security-sensitive mistakes at changed boundaries;
- changed-file sanity and accidental unrelated edits;
- migration/backward-compatibility implications when data changes.

Report evidence and limitations. This is the main session's self-check, not an independent acceptance test or tester PASS.

### 9. Prepare the tester handoff

End a completed implementation with a concise, requirement-oriented handoff:

```text
Feature:
<name>

Original requirement:
<behavior expected>

Approved decisions:
<business decisions>

Acceptance criteria:
<observable behaviors>

Important regression areas:
<areas potentially affected>

Environment/run instructions:
<only when available>

Known limitations:
<if any>
```

Describe observable behavior rather than implementation internals. Do not claim the independent Tester has run or passed anything.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| “I can split backend and frontend into separate sessions.” | The contract and product context are shared; keep the main feature path in one session. |
| “The existing architecture should be replaced with my preferred pattern.” | Inspect before redesigning; change architecture only with evidence and an approved plan. |
| “I should ask the user about validation and authorization.” | These are engineering responsibilities. Ask about the product rule, then implement the safeguards. |
| “A new feature deserves a new global visual style.” | Keep the persisted UI profile by default; feature layout is a separate decision. |
| “The self-check is equivalent to independent testing.” | It is not. Provide evidence and hand off acceptance testing without claiming a PASS. |

## Red Flags

- Source files are modified while still in Plan mode.
- A standard security or testing practice is presented as a product question.
- A resolved deletion, permission, or UI decision is asked again.
- Backend and frontend use mismatched field names, errors, or enums.
- A feature silently changes the global UI profile.
- A persona or second session is created for ordinary backend/frontend work.
- The final response says “independent tests passed” without an independent tester.

## Verification

- [ ] The session has a readable plan with affected layers and explicit product/UI questions.
- [ ] Plan mode made no source changes.
- [ ] Existing architecture and persisted decisions were inspected before proposing changes.
- [ ] Only contextually relevant specialist skills were composed.
- [ ] Backend, frontend, and integration were implemented coherently in one session when applicable.
- [ ] Self-check evidence is recorded, including limitations.
- [ ] A tester handoff uses the required requirement-oriented format and does not claim independent approval.
