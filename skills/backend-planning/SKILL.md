---
name: backend-planning
description: Improves backend feature reasoning without prescribing a framework or architecture. Use when a request affects server behavior, business rules, data, persistence, authentication, authorization, APIs, jobs, storage, or backend integration. Do not use for frontend-only visual changes or separate acceptance testing.
---

# Backend Planning

## Overview

This skill is a reasoning checklist for backend work. It adapts to the project's existing architecture and composes specialist skills for API design, security, performance, debugging, and testing. It does not replace those skills or force a framework-specific pattern.

## When to Use

Use for backend-only and full-stack features that touch domain logic, persistence, server behavior, background work, authentication, authorization, or API contracts.

Do not use it to redesign an architecture without evidence, or to ask the user routine engineering questions.

## Process

### 1. Inspect before redesign

Read the relevant project instructions and targeted source. Identify the current module boundaries, data access style, validation library, error format, authorization middleware, migration process, transaction helpers, tests, and observability conventions. Find a nearby feature and follow it unless a concrete gap is documented.

### 2. Model the domain

Write down the feature's:

1. Business rules and observable outcomes.
2. Domain entities and value types.
3. Relationships, ownership, and lifecycle.
4. Invariants and state transitions.
5. Authorization boundaries and actors.
6. Audit/history requirements.

Separate missing product decisions from engineering choices. Ask about the former only when behavior is genuinely ambiguous.

### 3. Reason through data and behavior

The plan must consider:

1. Input validation at trust boundaries.
2. Data integrity and database constraints.
3. Failure behavior and consistent error semantics.
4. Transaction boundaries and partial-failure recovery.
5. Concurrency and race-condition risks.
6. Idempotency for retries, jobs, webhooks, or destructive operations where relevant.
7. Migration safety and backward compatibility.
8. Storage, retention, deletion, and audit implications.
9. Performance, indexing, pagination, and query bounds.
10. Security implications: authentication, authorization, exposure, uploads, secrets, external APIs, and destructive actions.
11. Required unit, integration, contract, and end-to-end test cases.

Do not prescribe transactions, queues, caches, schemas, or service layers merely because they are familiar. Select the simplest approach that satisfies the existing architecture and the feature's actual invariants.

### 4. Compose specialist guardrails

Invoke or follow only the relevant specialist skills:

- `api-and-interface-design` for public or cross-module contracts;
- `security-and-hardening` for trust boundaries, identity, permissions, sensitive data, or external inputs;
- `performance-optimization` when scale, latency, queries, or resource limits matter;
- `test-driven-development` for changed behavior;
- `debugging-and-error-recovery` if a failure appears;
- `observability-and-instrumentation` when production behavior needs new evidence;
- `deprecation-and-migration` when changing or retiring an existing contract.

Reference these skills; do not copy their large checklists into this one.

### 5. Trace the integration contract

For full-stack work, align:

```text
Database → Domain/service → API → DTO/response
         → Frontend data layer → UI state and feedback
```

Explicitly check names, nullability, enum values, validation messages, permission failures, pagination/filtering, retries, loading states, empty states, and error states. The frontend must not infer a different contract from a backend implementation detail.

### 6. Record durable decisions

Check existing decisions before asking. Persist a new durable business or architecture decision only when its answer must be reused by future work. Use the project's existing ADR convention or [`project-decisions-format`](../../references/project-decisions-format.md). Keep transient implementation notes in the plan or change summary, not in the decision record.

### 7. Produce a verifiable plan

The backend portion of the plan includes:

- affected entities, modules, contracts, and migrations;
- the chosen existing patterns and why they fit;
- unresolved product questions, if any;
- security, failure, consistency, concurrency, performance, and compatibility risks;
- vertical implementation slices and focused verification for each;
- explicit integration and regression checks.

## Engineering Questions Are Not Product Questions

Ask:

```text
Who may publish an article?
○ Admin only
○ Admin + Editor
○ Any author
```

Do not ask:

```text
Should the endpoint validate input and enforce authorization?
```

The first changes product behavior. The second is an engineering responsibility and should be handled automatically.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| “Use the standard architecture.” | There is no universally correct backend architecture; existing project evidence wins. |
| “The database can enforce that later.” | Identify invariants and integrity constraints before implementation. |
| “Retries are unlikely.” | Jobs, network calls, and user actions retry; assess idempotency where it matters. |
| “Security is a separate review.” | Security is a planning input; use the specialist skill for depth without deferring obvious controls. |
| “The UI can adapt later.” | Full-stack planning must align the actual API contract with frontend data and user feedback. |

## Red Flags

- A plan names tables and endpoints but not ownership, invariants, or failure behavior.
- A new architecture is introduced without inspecting a neighboring feature.
- Authorization is checked only in the UI.
- A retryable operation has no idempotency or duplicate-handling analysis.
- Migrations or public response changes have no compatibility plan.
- Backend and frontend plans define different names or enum values.

## Verification

- [ ] Existing backend architecture and conventions were inspected.
- [ ] Domain rules, entities, relationships, ownership, invariants, and authorization are explicit.
- [ ] Validation, failures, transactions, concurrency, idempotency, integrity, migrations, audit, security, performance, and tests were considered where relevant.
- [ ] Relevant specialist skills were composed without duplication.
- [ ] Full-stack contracts are aligned end to end.
- [ ] Only meaningful product decisions are presented to the user.
