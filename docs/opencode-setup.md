# OpenCode Setup

This guide explains how to use Agent Skills with OpenCode in a way that closely mirrors the Claude Code experience (automatic skill selection, lifecycle-driven workflows, and strict process enforcement). It also documents the single-session main engineering workflow for full-stack work.

## Overview

OpenCode has native on-demand Agent Skills discovery through its `skill` tool.

Instead, we achieve parity through:

- A strong system prompt (`AGENTS.md`)
- The built-in `skill` tool
- Skill discovery from `.opencode/skills/`, `.agents/skills/`, or `.claude/skills/`

This creates an **agent-driven workflow** where skills are selected and executed automatically.

While it is possible to recreate `/spec`, `/plan`, and other commands in OpenCode, this integration intentionally uses an agent-driven approach instead:

- Skills are selected automatically based on intent
- Workflows are enforced via `AGENTS.md`
- No manual command invocation is required

This more closely matches how Claude Code behaves in practice, where skills are triggered automatically rather than manually.

---

## Installation

1. Install the maintained pack into OpenCode's documented `.agents/skills/` compatibility path:

```bash
npx @vzwarbee/agent-skills@latest install --agent opencode
```

2. Start or restart OpenCode.

3. Verify that the installed skills are available under the user-level `.agents/skills/` source and that the `skill` tool is enabled.

For a project-local manual installation, copy the skill directories into `<project>/.agents/skills/` or `<project>/.opencode/skills/`. A root-level `skills/` directory is not a documented OpenCode discovery source.

No additional installation is required.

### Optional global policy template

This repository includes [templates/opencode-global-AGENTS.md](../templates/opencode-global-AGENTS.md) for a reusable global OpenCode policy. To install it:

1. Inspect the template and any existing global instructions.
2. Back up `~/.config/opencode/AGENTS.md` if it exists.
3. Merge the template into that file, preserving project-specific rules elsewhere.
4. Do not overwrite an existing global file automatically.

The template contains high-level policy only. Detailed classification and specialist mappings live in `skills/using-agent-skills/SKILL.md`; project-specific architecture and commands belong in project instructions.

### Adding a future skill

Add the skill under `skills/<name>/SKILL.md` with a precise positive trigger and a negative boundary, add its required `evals/cases/<name>.json`, then add one focused mapping to `skills/using-agent-skills/SKILL.md`. Keep global policy and project instructions unchanged unless the new skill changes a durable cross-project rule.

---

## How It Works

### 1. Skill Discovery

Installed skills live in one of OpenCode's documented sources, for example:

```
.agents/skills/<skill-name>/SKILL.md
```

OpenCode agents are instructed (via `AGENTS.md`) to:

- Detect when a skill applies
- Invoke the `skill` tool
- Follow the skill exactly

### 2. Automatic Skill Invocation

The agent evaluates every request and maps it to the appropriate skill.

Examples:

- "build a feature" → `main-engineering-workflow`, then the relevant planning, implementation, and testing skills
- "add a full-stack feature" → `main-engineering-workflow` + `backend-planning` + `ui-planning` + relevant specialist skills in one session
- "add a backend feature" → `main-engineering-workflow` + `backend-planning`
- "build a new web UI" → `main-engineering-workflow` + `ui-planning` + `ui-design-system` + `frontend-ui-engineering`
- "build a Flutter or React Native screen" → `main-engineering-workflow` + `ui-planning` + `ui-design-system` + `mobile-ui-engineering`
- "fix a Capacitor safe-area or native plugin boundary" → `mobile-ui-engineering` plus the web UI skill when WebView code changes
- "verify this completed feature from the tester handoff" → `independent-testing` in a separate session; add `browser-acceptance` when the surface is browser-visible
- "independently test a Flutter, React Native, or Capacitor native flow" → `independent-testing` + `mobile-acceptance`; prefer existing project E2E and use an already available Maestro CLI only when suitable
- "independently test a Capacitor web-only flow" → `independent-testing` + `browser-acceptance`; use both acceptance skills only when one criterion crosses web and native layers
- "acceptance-test this login flow in a browser" → `browser-acceptance` at Level 1 by default
- "check desktop and mobile layout against the acceptance criteria" → `browser-acceptance` at Level 2 with limited visual checkpoints
- "inspect console/network data because Save hangs" → `browser-testing-with-devtools` for targeted diagnosis
- "design a system" → `spec-driven-development`
- "fix a bug" → `debugging-and-error-recovery`
- "review this code" → `code-review-and-quality`

The user does **not** need to explicitly request skills.

### 3. Lifecycle Mapping (Implicit Commands)

The development lifecycle is encoded implicitly. For product feature work, the main workflow keeps the stages in one long-lived session:

```text
REQUEST
   ↓
PLAN
   ↓
RESOLVE REQUIRED PRODUCT/UI DECISIONS
   ↓
IMPLEMENT BACKEND + FRONTEND + INTEGRATION
   ↓
SELF-CHECK
   ↓
TESTER HANDOFF
```

The phase skills remain composable:

- DEFINE → `spec-driven-development`
- PLAN → `planning-and-task-breakdown`
- BUILD → `incremental-implementation` + `test-driven-development`
- VERIFY → `debugging-and-error-recovery`
- REVIEW → `code-review-and-quality`
- SHIP → `shipping-and-launch`

The main workflow does not create separate backend, frontend, coder, reviewer, or tester agents. The independent Tester is outside its scope; the main session supplies a requirement-oriented handoff after its own self-check.

To run acceptance independently, start a new OpenCode session with the handoff and invoke `independent-testing`. For a browser surface, compose it with `browser-acceptance`: use a suitable project E2E path first, then an already available Playwright CLI, then configured DevTools only as a fallback, otherwise report BLOCKED. The Tester reads requirements and approved decisions first, derives a risk-based matrix, completes black-box testing before any optional white-box review, and returns an evidence-based PASS or FAIL. It must not modify application production code.

### Persistent product and UI context

Before asking a product or design question, the agent checks the current conversation, existing contracts, persisted project decisions, and the UI profile. If the project has no decision convention, durable decisions can use `.project/decisions.md` or `docs/architecture-decisions.md`. If no UI profile exists, Plan mode offers a bounded, extensible design catalog and persists the selected direction at `.design-system/ui-profile.json` (or the project's established equivalent).

An existing UI profile is shown with `Keep current UI` as the default. Feature-level choices such as table versus cards never overwrite the global profile.

This replaces slash commands like `/spec`, `/plan`, etc.

---

## Usage Examples

### Example 1: Feature Development

User:
```
Add authentication to this app
```

Agent behavior:
- Detects feature work
- Invokes `spec-driven-development`
- Produces a spec before writing code
- Moves to planning and implementation skills

---

### Example 2: Bug Fix

User:
```
This endpoint is returning 500 errors
```

Agent behavior:
- Invokes `debugging-and-error-recovery`
- Reproduces → localizes → fixes → adds guards

---

### Example 3: Code Review

User:
```
Review this PR
```

Agent behavior:
- Invokes `code-review-and-quality`
- Applies structured review (correctness, design, readability, etc.)

---

## Agent Expectations (Critical)

For OpenCode to work correctly, the agent must follow these rules:

- Always check if a skill applies before acting
- If a skill applies, it MUST be used
- Never skip required workflows (spec, plan, test, etc.)
- In Plan mode, do not modify source code or silently choose product/UI behavior
- Apply routine validation, authorization, security, error handling, and testing responsibilities without turning them into user questionnaires
- Do not jump directly to implementation

These rules are enforced via `AGENTS.md`.

---

## Limitations

- No native slash commands (handled via intent mapping instead)
- No plugin system (handled via prompt + structure)
- Skill invocation depends on model compliance

Despite these, the workflow closely matches Claude Code in practice.

---

## Recommended Workflow

Just use natural language:

- "Add user management with role permissions" — one session plans backend, frontend, and integration, then produces a tester handoff
- "Build the admin dashboard" — Plan mode checks or establishes the persistent UI profile before implementation
- "Design a feature"
- "Plan this change"
- "Implement this"
- "Fix this bug"
- "Review this"

The agent will automatically select and execute the correct skills.

---

## Summary

OpenCode integration works by combining:

- Structured skills (this repo)
- Strong agent rules (`AGENTS.md`)
- Automatic skill invocation via reasoning

This results in a **fully agent-driven, production-grade engineering workflow** without requiring plugins or manual commands.
