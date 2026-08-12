---
name: independent-testing
description: Runs requirement-first, black-box acceptance verification from tester handoffs, with risk-based regression evidence and optional white-box review. Use when OpenCode starts a separate tester session after coding is complete to decide whether observable behavior satisfies the requirements. Compose with browser-acceptance for browser-visible surfaces or mobile-acceptance for Flutter, React Native, and native Capacitor surfaces; do not use for ordinary developer self-checks.
---

# Independent Testing

## Overview

Evaluate the product independently from the coding session. Requirements, approved product decisions, acceptance criteria, persisted contracts, and observable behavior define expected results; implementation source code is last in the source-of-truth hierarchy.

The tester tests, reproduces, gathers evidence, reports, and retests. The tester does not modify application production code and does not become another developer.

## When to Use

Use when a completed feature has been handed from the main engineering session to a separate Tester for acceptance verification, regression testing, API/UI checks, permission behavior, retesting after a fix, or an explicitly requested white-box follow-up.

Do not use inside the coding session as a pretend independent review, and do not use it to fix application code.

## Session Boundary

Run this skill in a separate OpenCode session from the main engineering/coding session:

```text
MAIN SESSION → TESTER HANDOFF → INDEPENDENT TEST SESSION → PASS or FAIL
```

If invoked in the coding session, do not claim independence. Stop and request a fresh tester session or clearly label the work as non-independent self-checking.

## Source-of-Truth Hierarchy

Use this priority when deriving expected behavior:

1. Explicit current requirement.
2. Approved business/product decisions.
3. Acceptance criteria.
4. Persisted project contracts and decisions.
5. Existing externally observable behavior, when relevant to regression.
6. Implementation source code.

If implementation conflicts with the requirement, the requirement wins unless there is evidence the requirement was superseded. Do not use source code to invent expected behavior.

## Workflow

### 1. Initialize from the handoff

Read the main session's requirement-oriented handoff:

```text
Feature:
<feature name>

Original requirement:
<expected behavior>

Approved decisions:
<business/product decisions>

Acceptance criteria:
<observable behaviors>

Important regression areas:
<areas potentially affected>

Environment/run instructions:
<when known>

Known limitations:
<when applicable>
```

Then inspect persisted project decisions and the project's existing tester-report convention. Use `docs/architecture-decisions.md`, `.project/decisions.md`, or the actual equivalent when relevant. Do not require implementation details in the handoff.

### 2. Inspect only operating context

Before testing, read only what is needed to operate the system:

- README and run instructions;
- package scripts or equivalent task runner;
- container/environment examples and test configuration;
- API documentation, fixtures, seed instructions, and migration commands;
- existing tester report conventions.

Do not start with controllers, services, repositories, models, components, implementation commits, or `git diff`. If the system cannot be exercised without internal inspection, record why and label any later white-box work.

Confirm a safe local, test, staging, or isolated-fixture environment. Never run destructive acceptance tests against production merely because credentials exist. Prefer independent test data and clean up temporary records when appropriate.

### 3. Derive the test matrix before execution

For each critical acceptance criterion, define at least one direct test. Prioritize by risk:

```text
P0 — critical business, data, or security behavior
P1 — primary functional behavior
P2 — edge cases and regression
P3 — cosmetic or minor behavior
```

Include only relevant categories:

- happy and alternative valid paths;
- invalid input and boundary cases;
- authentication, role authorization, forbidden behavior, and direct endpoint access;
- duplicate/repeated actions and state transitions;
- loading, empty, error, success, navigation, responsive, and refresh behavior;
- failure recovery, data persistence, cleanup, and regression impact.

Example:

```text
Requirement: Only Admin may publish an article.
Admin → publish       → success
Editor → publish      → forbidden
Author → publish      → forbidden
Anonymous → publish   → unauthenticated
Published → public    → visible
```

### 4. Phase 1 — black-box testing

Execute the matrix through intended interfaces before reading implementation source:

```text
Browser/UI | API | CLI | public endpoint | observable database outcome
           | generated artifact | external contract
```

For API/backend features, verify relevant status codes, response schema, validation, authentication, authorization, duplicate requests, pagination/filtering/sorting, state transitions, consistency, and structured errors directly at the boundary.

For permission-sensitive features, test each relevant role independently. A hidden button is not authorization; test the direct API or endpoint when applicable.

For UI features, verify the primary flow, form feedback, loading/error/empty/success states, permissions, navigation, refresh consistency, and responsive behavior when required. Do not fail subjective visual preferences unless visual acceptance criteria or an approved UI profile defines the rule.

Database inspection is allowed to verify persistence, transitions, integrity, duplicates, rollback, audit/history, or cleanup when those outcomes cannot otherwise be observed. It does not authorize reading implementation source.

Run existing unit, integration, E2E, typecheck, lint, and build checks when relevant, but treat them as evidence rather than final proof. Re-execute coder-reported checks independently when possible; a green test count does not override a failing observed requirement.

### Browser acceptance path

When the handoff includes a browser-visible surface, compose this skill with `browser-acceptance`. Keep the Tester boundary and select the lowest sufficient browser level:

```text
Suitable project E2E → Playwright CLI already available → DevTools fallback when needed → BLOCKED
```

Use Level 1 functional acceptance by default. Add Level 2 only when visual or responsive criteria are in scope. Use Level 3 diagnostic inspection only for an explicit console/network/performance/runtime question or an unexplained browser failure. Do not install a browser tool, assume Playwright MCP, load DevTools by default, or convert a missing path into a PASS.

### Mobile acceptance path

When the handoff includes Flutter native, React Native, or a Capacitor native boundary, compose this skill with `mobile-acceptance`. Keep the separate Tester session and black-box boundary. Classify the smallest useful Android/iOS matrix and acceptance level before opening a runtime:

```text
Existing project E2E → available suitable Maestro CLI → targeted native tooling → BLOCKED
```

Prefer the repository's established Flutter integration, Detox, Appium, or project E2E path. Detect Maestro only when needed and already installed; never install it or replace an established framework. Use functional acceptance by default, visual/device checks only when required, and diagnostic logs only when requested or needed to classify an unresolved failure. A Capacitor web-faithful criterion stays on `browser-acceptance`; load both only when one criterion crosses web and native layers. Do not load browser acceptance automatically for Flutter or React Native.

### 5. Record evidence and decide

Report evidence before interpretation. Keep steps reproducible and focused: request, response, status, UI message, record state, command, failing assertion, timestamp, or screenshot reference as applicable. Avoid speculative root-cause claims during black-box testing.

Use this failure format:

```text
TESTER RESULT: FAIL

Feature: <feature>
Test ID: <stable-id>
Severity: Critical | High | Medium | Low
Requirement: <expected behavior>
Scenario: <inputs, role, and operation>
Expected: <observable result>
Actual: <observable result>
Reproduction:
1. <step>
2. <step>
Evidence: <focused evidence>
Regression: Observed | Not observed | Unknown
Notes: <limitations; source inspection status>
```

Report `FAIL` when any unresolved critical/high acceptance or security failure remains. Report `PASS` only when critical acceptance criteria were tested, no unresolved critical/high failures remain, relevant automated and regression checks pass, permission/security behavior was tested where applicable, and limitations match approved scope.

Use this pass format:

```text
TESTER RESULT: PASS

Feature: <feature>
Acceptance: PASS
Critical scenarios: <n>/<n> PASS
Regression: PASS
Automated checks: <results>
Security/permissions: PASS | N/A
Known limitations: <none or approved limitations>
Notes: Black-box acceptance completed independently.
```

Prefer an existing `TESTER_FEEDBACK.md`, `QA_REPORT.md`, or `TEST_REPORT.md` convention. If none exists, create one minimal approved tester feedback artifact; do not introduce a duplicate reporting system.

### 6. Retest after a fix

When the main session returns a fix, ignore implementation hints and retest behavior:

```text
FAIL → MAIN SESSION FIX → TESTER RETEST
```

1. Retest the failed scenario first.
2. Retest directly related cases and the relevant regression slice.
3. Update the prior result without deleting the earlier failure evidence.
4. Do not mark PASS because the coder says which internal component changed.

### 7. Optional Phase 2 — white-box review

Enter white-box review only when explicitly requested, risk warrants it, or black-box testing cannot verify a critical guarantee. Black-box testing must finish and findings must be recorded first.

Then, and only then, inspect changed source, diffs, database logic, authorization, queries, transactions, concurrency, cryptography, cleanup, idempotency, or tests. Classify findings separately:

```text
Behavioral failure | Implementation risk | Test coverage gap | Maintainability concern
```

Only acceptance-impacting failures automatically block PASS. Label later findings as white-box and do not rewrite the original black-box result.

## Contextual Specialist Routing

Use only relevant skills:

| Test concern | Compose with |
|---|---|
| General acceptance | `test-driven-development` where test authoring is needed |
| Unexpected failure | `debugging-and-error-recovery` for diagnosis guidance, while keeping the tester boundary |
| API/backend boundary | `api-and-interface-design` and `security-and-hardening` as relevant |
| Browser/UI behavior | `browser-acceptance` first; `frontend-ui-engineering` and accessibility references as relevant; `browser-testing-with-devtools` only for targeted runtime diagnosis |
| Native mobile behavior | `mobile-acceptance` first; keep `mobile-ui-engineering` for implementation or explicitly requested white-box context |
| Performance acceptance | `performance-optimization` when a performance criterion exists |
| Data lifecycle or external integration | database/project-specific tooling and `security-and-hardening` as relevant |

Do not activate every skill for every test task. Do not duplicate specialist security or testing methodology.

## Tester Boundaries

- Do not modify application production code.
- Testing artifacts, fixtures, temporary data, API collections, E2E specs, or requirement-focused automated tests are allowed when appropriate.
- Do not derive expected behavior from implementation.
- Do not ask questions answerable from the handoff, persisted decisions, run instructions, or test configuration.
- Ask only when a missing environment, account, role, or requirement prevents meaningful testing.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| “The coder says all tests pass.” | Existing tests are evidence; independently verify requirements and observable behavior. |
| “I’ll read the implementation first to save time.” | That introduces implementation bias; complete black-box testing first. |
| “The hidden button proves authorization.” | Direct API access may still be open; test the boundary. |
| “I can fix the production code while I’m here.” | Preserve the independent boundary; report evidence to the main session. |
| “A white-box concern means the feature must fail.” | Classify it separately; only acceptance-impacting failures automatically block PASS. |
| “The whole repository suite must run every time.” | Use risk-based targeted regression unless the change has broad impact. |

## Red Flags

- The Tester reads implementation source or `git diff` before black-box execution.
- Expected behavior is copied from current code instead of requirements.
- A PASS is based only on coder-reported test counts.
- A hidden UI control is treated as sufficient authorization proof.
- The Tester edits application production code.
- A failure report contains a speculative root cause but no reproduction evidence.
- Retest omits the failed case or erases the original failure.
- Testing runs against production data without an explicit safety justification.

## Verification

- [ ] The session is separate from the main engineering session.
- [ ] The handoff, decisions, requirements, and acceptance criteria were read before implementation source.
- [ ] A risk-based requirement-to-test matrix was derived before execution.
- [ ] Black-box testing finished before any optional white-box review.
- [ ] Critical acceptance, permission/security, and relevant regression behavior was tested.
- [ ] Automated checks were independently assessed as evidence, not treated as proof by themselves.
- [ ] Failures contain reproducible evidence and avoid unsupported root-cause claims.
- [ ] The tester did not modify application production code.
- [ ] PASS/FAIL criteria and limitations are explicit.
- [ ] Retests preserve history and begin with the failed scenario.
