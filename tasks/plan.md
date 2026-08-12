# Implementation Plan: OpenCode Main Engineering Workflow

## Overview

Add four composable skills and shared persistence formats, then connect them to OpenCode's root routing guidance and eval catalog. Existing specialist skills and persona orchestration remain intact.

## Tasks

### Phase 1: Workflow contracts

- [x] Add shared project-decision and UI-profile format references.
- [x] Add `main-engineering-workflow`, `backend-planning`, `ui-planning`, and `ui-design-system` skills.

### Phase 2: OpenCode integration

- [x] Update `AGENTS.md`, OpenCode setup guidance, and the skill catalog to document contextual routing and the single-session boundary.

### Phase 3: Verification coverage

- [x] Add routing and dialogue eval cases for the six requested scenarios.
- [x] Run all repository validators and inspect the final diff for scope and upstream preservation.

## Checkpoints

- Skills pass structural lint and reference links.
- Routing evals pass with each new skill's positive prompts in the expected top-k.
- Documentation contains no claim of an independent tester PASS or multi-agent main workflow.

## Risks and Mitigations

| Risk | Mitigation |
|---|---|
| New skill descriptions collide with existing routing | Keep descriptions narrow and run deterministic evals. |
| UI profile becomes an accidental redesign mechanism | Make Keep current UI the default and separate global profile from feature layout. |
| Custom skills duplicate specialist guidance | Reference API, security, performance, frontend, testing, and debugging skills by name. |
