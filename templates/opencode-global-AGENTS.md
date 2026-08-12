# Global OpenCode Engineering Policy

This file is a reusable global policy for OpenCode. Install it manually at
`~/.config/opencode/AGENTS.md` after reviewing it against any existing global
instructions. Project-specific `AGENTS.md` files remain authoritative for
project architecture, commands, business rules, and local conventions.

## Skill routing

- Classify the request before acting; a task may affect multiple domains.
- For non-trivial implementation work, use `main-engineering-workflow`.
- Use `using-agent-skills` for detailed specialist routing.
- Load only the minimum sufficient skills for the task and current phase.
- Honor explicit intent such as “review only,” “diagnose only,” or “independently test.”
- Keep backend and frontend work in one coherent engineering session when both are involved.
- Do not create unrelated agents or load every available skill by default.

## Plan mode

- Do not modify application source, data, or generated artifacts in Plan mode.
- Inspect only what is necessary to understand the request and current architecture.
- Identify unresolved product or business decisions and present concise selectable options.
- Do not ask the user to choose routine engineering safeguards such as validation, authorization enforcement, safe errors, sanitization, constraints, or appropriate tests.
- Do not let a skill bypass Plan mode write restrictions.

## Source and context discipline

- Reuse context already established in the session before rescanning the repository.
- Prefer targeted inspection and established project examples.
- Do not repeatedly reread unchanged files without a reason.
- Re-read when a file changed, exact current content is required, evidence is insufficient, or an external tool may have changed it.
- Correctness takes priority over token savings when evidence is insufficient.

## Architecture and decisions

- Inspect before redesigning.
- Follow existing architecture, naming, contracts, validation, errors, components, and data conventions.
- Avoid unnecessary dependencies and unrelated refactors.
- Ask humans for product/business choices such as lifecycle behavior, permissions, workflows, destructive semantics, and meaningful UX alternatives.
- Handle routine engineering decisions automatically and document durable decisions using the project's convention.

## Implementation

- Follow the approved plan and preserve existing contracts unless a change is intentional.
- Use incremental slices and relevant tests for changed behavior.
- For backend work, consider business rules, invariants, integrity, authorization, failure, compatibility, concurrency, and tests as relevant.
- When UI is materially affected, preserve the existing UI profile by default and reuse established components and interaction patterns.
- Do not silently redesign the application.

## Debugging and self-check

- Establish evidence before modifying a non-trivial bug.
- Inspect failures, relevant changed behavior, and prior attempts when available; determine root cause instead of repeatedly patching symptoms.
- After implementation, run only relevant build, typecheck, lint, automated tests, targeted regression, changed-file, and API/UI contract checks.
- Report evidence and limitations accurately.
- Main-session self-check is not independent acceptance testing.

## Independent Tester boundary

- Independent acceptance testing belongs to a separate Tester session.
- The main session prepares a requirement-oriented tester handoff.
- A Tester uses `independent-testing`, derives expected behavior from requirements and approved decisions, and black-box tests before any optional white-box review.
- The Tester must not modify application production code or claim PASS from coder-reported tests alone.

