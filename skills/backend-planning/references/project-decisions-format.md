# Persistent Project Decisions Format

Use the project's existing ADR or decision convention first. This is the fallback format for `.project/decisions.md` or `docs/architecture-decisions.md`.

```markdown
# Project Decisions

## DEC-001 — <short decision title>

- Status: accepted | superseded
- Date: YYYY-MM-DD
- Scope: <domain, feature, or system boundary>

### Decision

<The durable business rule or architecture choice.>

### Rationale

<Why this option was chosen over the meaningful alternatives.>

### Consequences

- <Observable or maintenance consequence>
- <Constraint future work must respect>

### Revisit when

<The condition that would justify revisiting this decision.>
```

Rules:

- Give each decision a stable ID and one durable subject.
- Record business rules and architecture, not transient implementation notes.
- Mark an old decision superseded and link the replacement instead of deleting history.
- Check this record before asking a question that may already be resolved.
