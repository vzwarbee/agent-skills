---
name: browser-acceptance
description: Runs token-efficient black-box browser acceptance through an existing project E2E path or Playwright CLI, with functional, visual, and responsive checkpoints. Use when verifying browser-visible requirements, forms, navigation, CRUD flows, authentication, permissions, or responsive UI. Do not use for deep console, network, runtime, or performance diagnosis; use browser-testing-with-devtools.
---

# Browser Acceptance

## Overview

Verify browser-visible requirements through the cheapest suitable black-box path. Keep acceptance focused on observable behavior; escalate to diagnostic browser inspection only when the behavior cannot be explained from the acceptance evidence.

## When to Use

Use this skill for completed browser-facing work, especially:

- functional flows such as login, forms, navigation, CRUD, permissions, and persistence;
- visual or responsive acceptance when desktop/mobile layout is part of the requirement;
- a browser-visible regression in an independent Tester session, composed with `independent-testing`.

Do not use it for backend/API-only behavior, ordinary developer unit tests, or deep runtime investigation. Route console, network, performance, DOM-debugging, or unexplained browser failures to `browser-testing-with-devtools` only when that evidence is needed.

## Acceptance Levels

Choose the lowest level that can prove the requirement:

| Level | Use | Evidence |
|---|---|---|
| 1 — Functional | Default for browser acceptance | Assertions, visible state, URL, submitted data, and persisted outcome |
| 2 — Visual | Layout, responsive, accessibility presentation, or visual criteria materially matter | A small set of named desktop/mobile checkpoints and screenshots only where useful |
| 3 — Diagnostic | Behavior is unexplained, or console/network/performance/runtime evidence is requested | Targeted console, network, DOM, or performance evidence; use DevTools guidance when available |

Do not begin at Level 3 merely because a browser is involved. A failed Level 1 assertion is an acceptance result; it is not permission to read implementation source or automatically launch a diagnostic workflow.

## Workflow

### 1. Derive the matrix before opening a browser

Read the tester handoff, requirements, acceptance criteria, approved UI decisions, and run instructions. Define the smallest risk-ranked matrix first:

```text
P0: auth, permissions, destructive actions, money, data integrity
P1: primary happy path and required navigation/state transition
P2: validation, error/recovery, refresh, duplicate action, regression
P3: visual details not named by the requirement
```

For each case record the starting state, stable locator, action, expected observable result, cleanup, and evidence needed. Add desktop/mobile cases only when responsive behavior is in scope.

### 2. Select the execution path

Use this order and record the selected path:

```text
Suitable project E2E command/configuration?
    └─ yes → run the existing project E2E path
    └─ no  → Playwright CLI available locally?
                └─ yes → use Playwright CLI
                └─ no  → Chrome DevTools MCP available?
                            └─ yes → use browser-testing-with-devtools
                            └─ no  → BLOCKED: no approved browser execution path
```

Inspect package scripts, test configuration, and project run instructions before probing tools. Reuse a project E2E path only when it can exercise the requested acceptance behavior; do not force an unrelated suite. Detect Playwright CLI availability without installing it. Never invent a Playwright MCP dependency.

If the selected path is unavailable, report the exact missing command/configuration and the cases it prevents. Do not mark acceptance PASS from a plan alone.

### 3. Run one persistent session

Keep one browser/context/session for the matrix when isolation is not required. Establish the base URL, authentication state, viewport, and test-data strategy once. Reset only the state that a case requires.

Prefer stable, user-facing locators in this order:

1. role, label, or accessible name;
2. explicit test id already provided by the product;
3. stable semantic text or URL;
4. CSS/XPath only as a last resort, with the reason recorded.

Use deterministic mutation or raw command output (for example, a CLI's `--raw` mode) when it avoids repeated discovery and the command remains readable and safe. Batch independent deterministic checks when doing so does not hide which requirement failed.

### 4. Capture only decision-useful evidence

- Do not request a full snapshot after every action.
- Discover the minimum target once, then act and assert the expected state.
- Re-discover only after navigation, a meaningful state transition, or a failed/stale locator.
- Capture console or network data only for a named diagnostic question or a failure that cannot be explained by visible behavior.
- Capture screenshots at Level 2 checkpoints or to preserve failure evidence; do not make screenshots a default after every action.
- Keep verbose runtime logs outside the active context when possible; inspect a targeted slice only when a failure requires it.

### 5. Decide and report

For every matrix case record `PASS`, `FAIL`, or `BLOCKED`, with the requirement, setup, action, expected result, actual result, and focused evidence. Report tool and environment limitations separately from product failures.

Use `PASS` only when all in-scope P0/P1 cases pass and relevant P2/visual cases have evidence. Use `FAIL` for an observed requirement violation. Use `BLOCKED` when no approved execution path or required environment exists; name the next unblocker.

## Diagnostic Escalation

Escalate to `browser-testing-with-devtools` when:

- the user explicitly asks for console, network, DOM, or performance inspection;
- a browser-visible failure remains unexplained after focused acceptance evidence;
- runtime timing, request ordering, or browser state is itself the acceptance subject.

Keep the acceptance result and diagnostic findings separate. DevTools is a targeted fallback, not the default browser acceptance tool. If DevTools is unavailable, remain `BLOCKED` rather than silently substituting an unsupported integration.

## Independent Tester Composition

When the separate Tester is verifying a browser surface, load `independent-testing` plus this skill. Preserve the black-box boundary: do not inspect implementation source or modify production code before acceptance is complete. The Tester derives the matrix from the handoff, uses Level 1 by default, adds Level 2 only for visual criteria, and escalates to Level 3 only for a concrete diagnostic need.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| “Every click needs a fresh snapshot.” | Repeated discovery spends tokens and adds noise; assert the state that proves the case and rediscover only when state changes. |
| “DevTools is the most reliable default.” | Diagnostic data is valuable when needed, but it is unnecessary overhead for ordinary acceptance and may not be configured. |
| “I should install Playwright so testing can continue.” | Installation changes the environment and is out of scope; use an existing project path, an already available CLI, an available DevTools path, or report BLOCKED. |
| “A failed assertion means I must debug source now.” | First report the black-box failure. Escalate only when the requirement or evidence needs runtime diagnosis. |
| “A screenshot proves the flow passed.” | Screenshots are visual evidence, not proof of state, persistence, authorization, or API outcomes. |

## Red Flags

- The browser tool or test runner was chosen before inspecting project E2E instructions.
- Playwright MCP, an unconfigured browser integration, or a newly installed dependency is being assumed.
- A full snapshot, screenshot, console dump, or network log is captured after every action.
- Acceptance is marked PASS without executing the matrix or is marked FAIL from a screenshot alone.
- A Tester reads implementation source or changes production code before black-box acceptance.
- DevTools is loaded for a normal functional flow with no diagnostic question.
- A missing browser path is hidden instead of reported as BLOCKED.

## Verification

- [ ] The requirement-to-test matrix was written before browser execution.
- [ ] The cheapest suitable path was selected: project E2E, Playwright CLI, DevTools fallback, or explicit BLOCKED.
- [ ] A persistent session and stable locators were used where safe.
- [ ] Functional assertions cover all in-scope P0/P1 behavior.
- [ ] Visual screenshots are limited to named checkpoints or failure evidence.
- [ ] Console, network, DOM, and performance inspection is targeted rather than automatic.
- [ ] Each case has reproducible PASS, FAIL, or BLOCKED evidence and limitations.
- [ ] No production code was changed as part of acceptance.
