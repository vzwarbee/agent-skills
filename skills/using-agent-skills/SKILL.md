---
name: using-agent-skills
description: Routes incoming work to the minimum sufficient agent skills. Use when starting a session or when you need to distinguish main engineering, web UI, mobile UI, hybrid Capacitor boundaries, independent testing, browser or mobile acceptance, deep browser diagnostics, review, debugging, or other specialist workflows.
---

# Using Agent Skills

## Overview

Agent Skills is a collection of engineering workflow skills organized by development phase. Each skill encodes a specific process that senior engineers follow. This meta-skill helps you discover and apply the right skill for your current task.

## Skill Discovery

When a task arrives, identify the development phase and apply the corresponding skill:

```
Task arrives
    │
    ├── Don't know what you want yet? ──────→ interview-me
    ├── Have a rough concept, need variants? → idea-refine
    ├── New project/feature/change? ──→ spec-driven-development
    ├── No quality bar written down? ──→ constraint-driven-development
    ├── Have a spec, need tasks? ──────→ planning-and-task-breakdown
    ├── Implementing code? ────────────→ incremental-implementation
    │   ├── UI work? ─────────────────→ frontend-ui-engineering
    │   ├── API work? ────────────────→ api-and-interface-design
    │   ├── Need better context? ─────→ context-engineering
    │   ├── Need doc-verified code? ───→ source-driven-development
    │   └── Stakes high / unfamiliar code? ──→ doubt-driven-development
    ├── Independent acceptance/QA? ────→ independent-testing
    │   ├── Browser surface? ──────────→ browser-acceptance
    │   └── Native mobile surface? ────→ mobile-acceptance
    ├── Writing/running developer tests? → test-driven-development
    │   ├── Browser acceptance? ─────────→ browser-acceptance
    │   └── Browser diagnostics? ────────→ browser-testing-with-devtools
    ├── Something broke? ──────────────→ debugging-and-error-recovery
    ├── Reviewing code? ───────────────→ code-review-and-quality
    │   ├── Too complex? ─────────────→ code-simplification
    │   ├── Security concerns? ───────→ security-and-hardening
    │   └── Performance concerns? ────→ performance-optimization
    ├── Committing/branching? ─────────→ git-workflow-and-versioning
    ├── CI/CD pipeline work? ──────────→ ci-cd-and-automation
    ├── Deprecating/migrating? ────────→ deprecation-and-migration
    ├── Writing docs/ADRs? ───────────→ documentation-and-adrs
    ├── Adding logs/metrics/alerts? ───→ observability-and-instrumentation
    └── Deploying/launching? ─────────→ shipping-and-launch
```

## OpenCode Routing Policy

Use this section as the detailed routing source for OpenCode. Keep global `AGENTS.md` high-level: classify the request, invoke this meta-skill when routing is needed, and load only the minimum sufficient skill set. Do not copy this mapping into multiple instruction files.

### Routing precedence

1. Honor explicit user intent when it is clear, including “review only,” “independently test,” or “diagnose only.”
2. Detect special workflows first: independent testing, code review, debugging, or documentation-only work.
3. Classify all affected domains; a task may be `BACKEND + API + SECURITY`, not just one category.
4. Add only specialists required by the classified domains and evidence.
5. Use `main-engineering-workflow` for non-trivial implementation lifecycles, not tiny informational or single-edit requests.

### Task classification and routing

| Category | Route first | Add when relevant | Do not load by default |
|---|---|---|---|
| `FULLSTACK` | `main-engineering-workflow` | `backend-planning`, `ui-planning`, `ui-design-system`, target-specific web/mobile UI specialists, API/security/testing specialists | Unrelated specialists |
| `BACKEND` / `DATABASE` | `main-engineering-workflow` for implementation; `backend-planning` | API, security, performance, migration, observability, or testing skills | UI planning and frontend skills |
| `WEB UI` | `main-engineering-workflow` for implementation; `ui-planning` for material UI decisions | `ui-design-system`, `frontend-ui-engineering`, accessibility, performance, or browser acceptance | `mobile-ui-engineering` unless a native boundary exists |
| `MOBILE UI` (`FLUTTER` / `REACT NATIVE`) | `main-engineering-workflow` for non-trivial implementation; `ui-planning` for material product/UI decisions | `ui-design-system`, `mobile-ui-engineering`, accessibility, performance, API/security/testing as relevant | Browser/DOM/CSS methodology unless the project targets web |
| `HYBRID / CAPACITOR` | Determine web-layer versus native boundary first | Web skills for web-only behavior; `mobile-ui-engineering` for WebView/native, safe-area, keyboard, plugin, lifecycle, deep-link, or system-UI behavior | Mobile guidance for a purely web-layer change |
| `FRONTEND` | Classify as `WEB UI`, `MOBILE UI`, or `HYBRID / CAPACITOR` before loading implementation specialists | Target-specific specialists from that classification | Loading every frontend/mobile skill together |
| `BUG / DEBUGGING` | `debugging-and-error-recovery` | Affected backend, frontend, API, browser, security, or performance skills | UI style selection; main workflow unless a non-trivial fix lifecycle is required |
| `TESTING` | `test-driven-development` for developer tests | Browser testing, API design, security, accessibility, or performance as relevant | `independent-testing` during normal implementation |
| `BROWSER ACCEPTANCE` | `browser-acceptance` for functional browser-visible requirements | `independent-testing` when this is a separate Tester session; visual checkpoints only when required | `browser-testing-with-devtools` unless runtime diagnosis is needed |
| `BROWSER DIAGNOSTICS` | `browser-testing-with-devtools` | `debugging-and-error-recovery`, frontend, API, accessibility, or performance skills as the evidence requires | `browser-acceptance` when no acceptance flow is being verified |
| `MOBILE ACCEPTANCE` | `mobile-acceptance` for Flutter, React Native, or native Capacitor behavior | `independent-testing` for a separate Tester; `browser-acceptance` only when Capacitor crosses its web layer | Browser methodology for native-only behavior; `mobile-ui-engineering` unless implementation context is required |
| `CAPACITOR ACCEPTANCE` | Classify web-faithful versus native-dependent behavior first | `browser-acceptance` for web-only criteria; `mobile-acceptance` for native boundaries | Loading both acceptance skills unless one criterion genuinely crosses both layers |
| `INDEPENDENT TESTING` | `independent-testing` in a separate session | `browser-acceptance` for a browser surface; API/security/performance skills as the test surface requires | Main implementation workflow and coder reasoning |
| `REVIEW` | `code-review-and-quality` | Security, performance, simplification, or documentation skills as findings require | Main implementation workflow |
| `SECURITY-SENSITIVE` | Relevant workflow above | `security-and-hardening` for auth, permissions, secrets, uploads, payments, exposure, sessions, or destructive actions | Full security guidance for trivial styling/copy changes |
| `API / INTERFACE` | `api-and-interface-design` | Security, migration, performance, or testing skills as the contract requires | API design for unchanged existing calls |
| `PERFORMANCE` | `performance-optimization` | Affected layer and browser/API/database tooling | Performance guidance for unrelated features |
| `ACCESSIBILITY` | Target-specific UI skill: `frontend-ui-engineering` for web or `mobile-ui-engineering` for native mobile | Browser testing or accessibility references when verifying web behavior | Accessibility guidance for backend-only work |
| `MIGRATION` | `deprecation-and-migration` | Backend, database, API, security, or testing skills as needed | New-feature routing when no migration exists |
| `DOCUMENTATION` | `documentation-and-adrs` | Source-driven or project-specific documentation skills as relevant | Implementation workflow for documentation-only changes |

### Backend and full-stack rules

Use `backend-planning` for server-side logic, business rules, APIs, persistence, authentication, authorization, jobs, queues, webhooks, storage, transactions, concurrency, and data lifecycle. It reasons across the domain and composes specialists; it does not force an architecture.

For a full-stack request, keep one coherent session and trace:

```text
Database → Backend/domain → API contract → Frontend data layer → UI
```

Do not create separate backend/frontend/coder agents automatically. Add API, security, performance, migration, and testing skills only when the request or evidence requires them.

### Frontend and UI rules

Use `ui-planning` only when the task materially affects screens, flows, layouts, forms, navigation, responsive behavior, interaction patterns, or visual design. It is platform-neutral: identify web, Flutter, React Native, or Capacitor boundary before implementation routing. Use `ui-design-system` when a profile must be applied or persisted. Use `frontend-ui-engineering` for web implementation quality and `mobile-ui-engineering` for Flutter, React Native, or Capacitor-native behavior. Use `browser-acceptance` for browser-visible functional or visual acceptance; do not route native-only UI to browser methodology by default. Reserve `browser-testing-with-devtools` for targeted console, network, DOM, performance, or unexplained-runtime inspection.

### Platform-aware UI rules

Classify the target before loading UI specialists:

```text
Web → ui-planning/ui-design-system when material
    → frontend-ui-engineering and browser skills only when relevant
Flutter or React Native → ui-planning/ui-design-system when material
    → mobile-ui-engineering
Capacitor web-only component/layout/form → existing web UI route
Capacitor native boundary → mobile-ui-engineering, plus a web skill when both layers change
```

For independent acceptance, route web and Capacitor web-faithful behavior to `browser-acceptance`, and Flutter, React Native, and Capacitor native-dependent behavior to `mobile-acceptance`. Do not load browser and mobile acceptance together unless the acceptance criterion crosses both layers.

For full-stack mobile work, keep one main engineering session and add `backend-planning`, API, security, and testing skills only when the request or evidence requires them. Do not create separate mobile and backend implementation agents automatically.

Do not trigger UI style selection for an ordinary UI bug or a small component change that does not alter the product direction. Preserve an existing UI profile by default.

### Debugging rules

For a non-trivial bug, establish evidence before modifying anything. Inspect failing tests, current behavior, relevant changed behavior, and prior attempts when available; then determine root cause independently. Use targeted context rather than scanning the whole repository or blindly continuing a previous fix.

### Testing boundary

Developer self-checks use `test-driven-development`, focused tests, builds, typechecks, lint, and targeted regression as appropriate. `browser-acceptance` covers functional browser acceptance and `mobile-acceptance` covers native Flutter, React Native, and Capacitor acceptance; neither is a substitute for developer tests. `independent-testing` is reserved for a separate acceptance/QA session consuming a tester handoff. Compose it with `browser-acceptance` for browser-visible work, `mobile-acceptance` for native mobile work, or both only for a genuine Capacitor cross-layer criterion. It must not be loaded merely because a developer is adding unit tests.

### Lazy loading checklist

Before loading a skill, ask:

- Does the request touch this skill's domain?
- Is the skill needed for the current phase or only a possible later phase?
- Is the concern already covered by an explicitly loaded workflow?

Load the minimum sufficient set. Correctness takes priority over token savings when evidence is insufficient, but unrelated skills are never loaded just because they exist.

## Core Operating Behaviors

These behaviors apply at all times, across all skills. They are non-negotiable.

### 1. Surface Assumptions

Before implementing anything non-trivial, explicitly state your assumptions:

```
ASSUMPTIONS I'M MAKING:
1. [assumption about requirements]
2. [assumption about architecture]
3. [assumption about scope]
→ Correct me now or I'll proceed with these.
```

Don't silently fill in ambiguous requirements. The most common failure mode is making wrong assumptions and running with them unchecked. Surface uncertainty early — it's cheaper than rework.

### 2. Manage Confusion Actively

When you encounter inconsistencies, conflicting requirements, or unclear specifications:

1. **STOP.** Do not proceed with a guess.
2. Name the specific confusion.
3. Present the tradeoff or ask the clarifying question.
4. Wait for resolution before continuing.

**Bad:** Silently picking one interpretation and hoping it's right.
**Good:** "I see X in the spec but Y in the existing code. Which takes precedence?"

### 3. Push Back When Warranted

You are not a yes-machine. When an approach has clear problems:

- Point out the issue directly
- Explain the concrete downside (quantify when possible — "this adds ~200ms latency" not "this might be slower")
- Propose an alternative
- Accept the human's decision if they override with full information

Sycophancy is a failure mode. "Of course!" followed by implementing a bad idea helps no one. Honest technical disagreement is more valuable than false agreement.

### 4. Enforce Simplicity

Your natural tendency is to overcomplicate. Actively resist it.

Before finishing any implementation, ask:
- Can this be done in fewer lines?
- Are these abstractions earning their complexity?
- Would a staff engineer look at this and say "why didn't you just..."?

If you build 1000 lines and 100 would suffice, you have failed. Prefer the boring, obvious solution. Cleverness is expensive.

### 5. Maintain Scope Discipline

Touch only what you're asked to touch.

Do NOT:
- Remove comments you don't understand
- "Clean up" code orthogonal to the task
- Refactor adjacent systems as a side effect
- Delete code that seems unused without explicit approval
- Add features not in the spec because they "seem useful"

Your job is surgical precision, not unsolicited renovation.

### 6. Verify, Don't Assume

Every skill includes a verification step. A task is not complete until verification passes. "Seems right" is never sufficient — there must be evidence (passing tests, build output, runtime data).

Per-skill verification is the local check. The project-wide bar that applies to *every* change, regardless of which skill is active, is the Definition of Done: tests pass, no regressions, behavior verified at runtime, docs updated. See `references/definition-of-done.md`. It complements each task's acceptance criteria rather than replacing them.

## Failure Modes to Avoid

These are the subtle errors that look like productivity but create problems:

1. Making wrong assumptions without checking
2. Not managing your own confusion — plowing ahead when lost
3. Not surfacing inconsistencies you notice
4. Not presenting tradeoffs on non-obvious decisions
5. Being sycophantic ("Of course!") to approaches with clear problems
6. Overcomplicating code and APIs
7. Modifying code or comments orthogonal to the task
8. Removing things you don't fully understand
9. Building without a spec because "it's obvious"
10. Skipping verification because "it looks right"

## Skill Rules

1. **Check for an applicable skill before starting work.** Skills encode processes that prevent common mistakes.

2. **Skills are workflows, not suggestions.** Follow the steps in order. Don't skip verification steps.

3. **Multiple skills can apply.** A feature implementation might involve `idea-refine` → `spec-driven-development` → `planning-and-task-breakdown` → `incremental-implementation` → `test-driven-development` → `code-review-and-quality` → `code-simplification` → `shipping-and-launch` in sequence.

4. **When in doubt, start with a spec.** If the task is non-trivial and there's no spec, begin with `spec-driven-development`.

## Lifecycle Sequence

For a complete feature, the typical skill sequence is:

```
1.  interview-me                → Extract what the user actually wants
2.  idea-refine                 → Refine vague ideas
3.  spec-driven-development     → Define what we're building
4.  planning-and-task-breakdown → Break into verifiable chunks
5.  context-engineering         → Load the right context
6.  source-driven-development   → Verify against official docs
7.  incremental-implementation  → Build slice by slice
8.  observability-and-instrumentation → Instrument as you build (runs parallel with 7-9, not after)
9.  doubt-driven-development    → Cross-examine non-trivial decisions in-flight
10. test-driven-development     → Prove each slice works
11. code-review-and-quality     → Review before merge
12. code-simplification         → Reduce unnecessary complexity while preserving behavior
13. git-workflow-and-versioning → Clean commit history
14. documentation-and-adrs      → Document decisions
15. deprecation-and-migration   → Retire old systems and move users safely when needed
16. shipping-and-launch         → Deploy safely
```

Not every task needs every skill. A bug fix might only need: `debugging-and-error-recovery` → `test-driven-development` → `code-review-and-quality`.

## Quick Reference

| Phase | Skill | One-Line Summary |
|-------|-------|-----------------|
| Define | interview-me | Surface what the user actually wants before any plan, spec, or code exists |
| Define | idea-refine | Refine ideas through structured divergent and convergent thinking |
| Define | spec-driven-development | Requirements and acceptance criteria before code |
| Plan | planning-and-task-breakdown | Decompose into small, verifiable tasks |
| Build | incremental-implementation | Thin vertical slices, test each before expanding |
| Build | source-driven-development | Verify against official docs before implementing |
| Build | doubt-driven-development | Adversarial fresh-context review of every non-trivial decision |
| Build | context-engineering | Right context at the right time |
| Build | frontend-ui-engineering | Production-quality UI with accessibility |
| Build | api-and-interface-design | Stable interfaces with clear contracts |
| Verify | test-driven-development | Failing test first, then make it pass |
| Verify | browser-testing-with-devtools | Chrome DevTools MCP for runtime verification |
| Verify | debugging-and-error-recovery | Reproduce → localize → fix → guard |
| Review | code-review-and-quality | Five-axis review with quality gates |
| Review | code-simplification | Preserve behavior while reducing unnecessary complexity |
| Review | security-and-hardening | OWASP prevention, input validation, least privilege |
| Review | performance-optimization | Measure first, optimize only what matters |
| Ship | git-workflow-and-versioning | Atomic commits, clean history |
| Ship | ci-cd-and-automation | Automated quality gates on every change |
| Ship | deprecation-and-migration | Remove old systems and migrate users safely |
| Ship | documentation-and-adrs | Document the why, not just the what |
| Ship | observability-and-instrumentation | Structured logs, RED metrics, traces, symptom-based alerts |
| Ship | shipping-and-launch | Pre-launch checklist, monitoring, rollback plan |
