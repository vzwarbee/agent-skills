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
npx fb-agent-skills@latest --agent opencode
```

<<<<<<< HEAD
2. Start or restart OpenCode.

3. Verify that the installed skills are available under the user-level `.agents/skills/` source and that the `skill` tool is enabled.

For a project-local manual installation, copy the skill directories into `<project>/.agents/skills/` or `<project>/.opencode/skills/`. A root-level `skills/` directory is not a documented OpenCode discovery source.
=======
2. Copy the desired skills into one of the OpenCode skill discovery paths.

#### Project-local installation

```bash
mkdir -p .opencode/skills
cp -r /path/to/agent-skills/skills/<skill-name> .opencode/skills/
```
>>>>>>> upstream/main

For example, to install `spec-driven-development` and `incremental-implementation`:

<<<<<<< HEAD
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
=======
```bash
mkdir -p .opencode/skills
cp -r /path/to/agent-skills/skills/spec-driven-development .opencode/skills/
cp -r /path/to/agent-skills/skills/incremental-implementation .opencode/skills/
```

#### Global installation

```bash
mkdir -p ~/.config/opencode/skills
cp -r /path/to/agent-skills/skills/<skill-name> ~/.config/opencode/skills/
```

#### Cross-compatible paths

OpenCode also discovers skills placed in Claude-compatible or generic agent paths:

- `.claude/skills/<name>/SKILL.md`
- `~/.claude/skills/<name>/SKILL.md`
- `.agents/skills/<name>/SKILL.md`
- `~/.agents/skills/<name>/SKILL.md`

If you already share skills across Claude Code and OpenCode, any of these locations work.

### What to copy

Copy the directories under `skills/` (for example `skills/spec-driven-development/`). Each directory must contain a `SKILL.md` file. Do not copy the repository's root `AGENTS.md` or `CLAUDE.md`; those files configure development of this repository itself.

## Project `AGENTS.md`

Create an `AGENTS.md` in **your own project** root. This is the system prompt that tells OpenCode when and how to invoke the installed skills. Unlike the repo-scoped `AGENTS.md` in `addyosmani/agent-skills`, this file belongs to your project and should be adapted to your stack.

Below is a template you can paste into your project's `AGENTS.md`:

```markdown
# Agent Skills (OpenCode)

This project uses skills installed under `.opencode/skills/` (or a compatible path).

## Core Rules

- If a task matches a skill, invoke it with the `skill` tool before acting.
- Skills are located in `.opencode/skills/<skill-name>/SKILL.md`.
- Follow the skill workflow strictly; do not partially apply it.
- Never skip required steps such as spec, plan, or test when a skill demands them.

## Intent → Skill Mapping

Map the user's intent to the matching skill automatically:

- Feature / new functionality → `spec-driven-development`, then `incremental-implementation` and `test-driven-development`
- Planning / breakdown → `planning-and-task-breakdown`
- Bug / failure / unexpected behavior → `debugging-and-error-recovery`
- Code review → `code-review-and-quality`
- Refactoring / simplification → `code-simplification`
- API or interface design → `api-and-interface-design`
- UI work → `frontend-ui-engineering`

## Execution Model

For every request:

1. Determine if any skill applies (even a small chance).
2. Load the skill with `skill({ name: "<skill-name>" })`.
3. Follow the skill workflow exactly.
4. Only proceed to implementation once required steps are complete.
```

Save this as `AGENTS.md` in your project root. OpenCode will load it automatically.

> **Note:** The root `AGENTS.md` inside the `addyosmani/agent-skills` repository is intended for contributors working on this repository and should not be copied into other projects. See [CONTRIBUTING.md](../CONTRIBUTING.md#repo-scoped-files).
>>>>>>> upstream/main

## How It Works

### 1. Skill Discovery

<<<<<<< HEAD
Installed skills live in one of OpenCode's documented sources, for example:

```
.agents/skills/<skill-name>/SKILL.md
```
=======
OpenCode walks the following paths (project-local first, then global):

- `.opencode/skills/<name>/SKILL.md`
- `~/.config/opencode/skills/<name>/SKILL.md`
- `.claude/skills/<name>/SKILL.md`
- `~/.claude/skills/<name>/SKILL.md`
- `.agents/skills/<name>/SKILL.md`
- `~/.agents/skills/<name>/SKILL.md`
>>>>>>> upstream/main

Each skill must contain a `SKILL.md` file with a valid `name` and `description` in its frontmatter.

### 2. Automatic Skill Invocation

When your project's `AGENTS.md` instructs the agent to use skills, the agent evaluates every request and maps it to the appropriate skill.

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

### 3. Lifecycle Mapping (Implicit Commands)

<<<<<<< HEAD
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
=======
OpenCode does not require slash commands, but if you prefer them see the next section. In agent-driven mode the lifecycle is mapped implicitly:
>>>>>>> upstream/main

- DEFINE → `spec-driven-development`
- PLAN → `planning-and-task-breakdown`
- BUILD → `incremental-implementation` + `test-driven-development`
- VERIFY → `debugging-and-error-recovery`
- REVIEW → `code-review-and-quality`
- SHIP → `shipping-and-launch`

<<<<<<< HEAD
The main workflow does not create separate backend, frontend, coder, reviewer, or tester agents. The independent Tester is outside its scope; the main session supplies a requirement-oriented handoff after its own self-check.

To run acceptance independently, start a new OpenCode session with the handoff and invoke `independent-testing`. For a browser surface, compose it with `browser-acceptance`: use a suitable project E2E path first, then an already available Playwright CLI, then configured DevTools only as a fallback, otherwise report BLOCKED. The Tester reads requirements and approved decisions first, derives a risk-based matrix, completes black-box testing before any optional white-box review, and returns an evidence-based PASS or FAIL. It must not modify application production code.

### Persistent product and UI context

Before asking a product or design question, the agent checks the current conversation, existing contracts, persisted project decisions, and the UI profile. If the project has no decision convention, durable decisions can use `.project/decisions.md` or `docs/architecture-decisions.md`. If no UI profile exists, Plan mode offers a bounded, extensible design catalog and persists the selected direction at `.design-system/ui-profile.json` (or the project's established equivalent).

An existing UI profile is shown with `Keep current UI` as the default. Feature-level choices such as table versus cards never overwrite the global profile.

This replaces slash commands like `/spec`, `/plan`, etc.
=======
### Copy the optional slash commands
>>>>>>> upstream/main

If you prefer explicit commands, copy the example command files from this repository into your project and adjust them to invoke the skills you installed:

```bash
mkdir -p .opencode/commands
cp /path/to/agent-skills/.opencode/commands/*.md .opencode/commands/
```

> **Note:** The repository currently does not include `.opencode/commands/*.md` on `main`. You can create your own command files or watch PR #200, which proposes adding them. Once they exist, the pattern above applies.

A typical command file looks like:

```markdown
---
description: Break work into small verifiable tasks
---

Invoke the planning-and-task-breakdown skill. Read the spec and create tasks with acceptance criteria.
```

Save it as `.opencode/commands/plan.md` to enable `/plan` in OpenCode.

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

### Example 2: Bug Fix

User:
```
This endpoint is returning 500 errors
```

Agent behavior:
- Invokes `debugging-and-error-recovery`
- Reproduces → localizes → fixes → adds guards

### Example 3: Code Review

User:
```
Review this PR
```

Agent behavior:
- Invokes `code-review-and-quality`
- Applies structured review (correctness, design, readability, etc.)

## Agent Expectations

For OpenCode to work correctly, the agent should:

- Always check if a skill applies before acting
- Use the `skill` tool to load the skill when it applies
- Never skip required workflows (spec, plan, test, etc.)
<<<<<<< HEAD
- In Plan mode, do not modify source code or silently choose product/UI behavior
- Apply routine validation, authorization, security, error handling, and testing responsibilities without turning them into user questionnaires
- Do not jump directly to implementation
=======
- Not jump directly to implementation
>>>>>>> upstream/main

These rules are enforced by your project's `AGENTS.md`, not by the copy of the skill itself.

## Limitations

<<<<<<< HEAD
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
=======
- Skill invocation depends on model compliance.
- OpenCode does not install skills automatically; copy or install the directories you need.
- If a skill references files under `references/`, you may need to copy those as well when installing manually.
>>>>>>> upstream/main

## Summary

1. Install the skills you need, either with `npx skills add addyosmani/agent-skills` or by copying them from a clone of this repository into `.opencode/skills/` (project), `~/.config/opencode/skills/` (global), or a cross-compatible path such as `.claude/skills/` / `.agents/skills/`.
2. Create your own project-local `AGENTS.md` with the rules and intent mapping above.
3. OpenCode discovers the skills and your `AGENTS.md` guides the agent to invoke them.
4. Optionally add `.opencode/commands/*.md` for explicit slash commands.

This keeps the reusable assets (skills) separate from the repository-specific configuration (the `addyosmani/agent-skills` root `AGENTS.md`).
