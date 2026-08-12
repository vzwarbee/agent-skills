# Spec: OpenCode Main Engineering Workflow

## Objective

Customize the Agent Skills pack with a single-session workflow for full-stack engineering in OpenCode. The workflow covers planning, product decisions, backend and frontend reasoning, implementation, integration, self-check, and a concise handoff to an independent tester. It must preserve existing architecture and reuse specialist skills without creating backend/frontend agents or a second orchestration layer.

## Commands

OpenCode uses natural-language intent routing through `AGENTS.md` and the `skill` tool. Validation commands for this repository are:

- Structural skills: `node scripts/validate-skills.js`
- Routing/evals: `node scripts/run-evals.js`
- Reference links: `node scripts/validate-reference-links.js`
- Artifact paths: `node scripts/validate-artifact-paths.js`
- Command parity: `node scripts/validate-commands.js`

## Project Structure

- `skills/main-engineering-workflow/` — single-session lifecycle
- `skills/backend-planning/` — backend reasoning checklist
- `skills/ui-planning/` — product-facing UI planning and profile selection
- `skills/ui-design-system/` — persisted profile application
- `references/` — shared decision and UI profile formats
- `evals/cases/` — routing and behavioral expectations

## Code Style

Skills are Markdown-first, use kebab-case directories, and include valid YAML frontmatter. Cross-skill behavior is referenced by name rather than copied. Instructions must be actionable, contextual, and include verification gates.

## Testing Strategy

Use structural validation for every new skill, deterministic routing evals for trigger vocabulary, and dialogue evals for the planning/handoff contract. Run the repository's link, artifact, and command-parity validators because the change touches skill and OpenCode documentation.

## Boundaries

- Always: inspect existing architecture before proposing changes; distinguish product decisions from engineering responsibilities; reuse relevant specialist skills; keep frontend/backend/integration in one session; self-check before tester handoff.
- Ask first: business rules and meaningful UI choices that change observable product behavior; architectural changes when existing conventions are insufficient.
- Never: create separate backend/frontend/coder/reviewer agents for this workflow; silently redesign a project; claim independent tester approval; duplicate specialist skill instructions; add CI/CD or deployment behavior.

## Success Criteria

- New backend, first-UI, later-UI, full-stack, persisted-decision, and completion scenarios route to the intended skills and behavior.
- A missing UI profile leads to a bounded, extensible style choice and persistence; an existing profile defaults to keeping the current UI.
- Backend planning covers the required domain, data, consistency, security, performance, migration, and test concerns without prescribing one architecture.
- Completed work ends with self-check evidence and a tester handoff in the required format.
