---
name: ui-planning
description: Plans product-facing UI choices and persistent design direction across web, Flutter, React Native, and Capacitor interfaces without writing components. Use when a task materially creates or changes screens, flows, layouts, forms, navigation, responsive behavior, interaction patterns, or visual design. Do not use for backend-only work or ordinary UI bug fixes.
---

# UI Planning

## Overview

This skill decides what the interface should be for a feature. It keeps global design direction, feature-level presentation, platform target, and implementation quality separate. `ui-design-system` applies the persisted profile, while `frontend-ui-engineering` governs web implementation and `mobile-ui-engineering` governs Flutter, React Native, and Capacitor-native implementation concerns.

## When to Use

Use in Plan mode for new screens, user flows, dashboards, forms, tables, navigation, responsive layouts, or meaningful UI behavior.

Do not use it to silently redesign an existing product, to replace the frontend engineering skill, or to ask about minor visual details that do not change the experience.

## Process

### 1. Inspect the current UI context

Check project instructions, existing screens, shared components, tokens, layout primitives, responsive patterns, and tests. Then look for a persistent profile using the project's established convention. If none exists, use `.design-system/ui-profile.json` as the default target and follow [`ui-profile-format`](../../references/ui-profile-format.md).

Also check conversation context and persisted project decisions before asking a question.

Identify the UI target before making implementation-oriented recommendations:

```text
Web → existing web UI skills
Flutter / React Native → shared UI planning + mobile-ui-engineering
Capacitor → classify web-layer behavior versus WebView/native boundary
```

For Capacitor, keep web-only layout and form decisions on the web route. Add mobile-specific planning only when safe areas, keyboards, plugins, lifecycle, deep links, system UI, or another native boundary is in scope. Do not create framework-specific planning skills.

### 2. Select global direction only when needed

If no UI profile exists, offer a small, extensible catalog of design directions. Use project-relevant options where evidence exists; otherwise examples may include:

```text
Choose the initial UI direction:

○ Modern SaaS — clear hierarchy, functional surfaces, restrained emphasis
○ Clean Admin — dense information, strong navigation, efficient scanning
○ Soft Education — approachable surfaces, calm color, supportive feedback
○ Material — explicit elevation, robust component states, familiar patterns
○ Dark Professional — dark surfaces, high contrast, focused data presentation
○ Custom — describe a direction and record its stable traits
```

These are catalog entries, not a closed enum. New styles can be added with an `id`, human name, short intent, and only the traits the project needs. Do not ask dozens of aesthetic questions; request at most a few meaningful follow-ups such as density, navigation, or page composition.

If a profile exists, present it like this and make the first option the default/recommended choice:

```text
Current UI: <style name>

● Keep current UI (Recommended)
○ Modify current UI
○ Change design direction
```

Normal feature work must not silently choose Modify or Change.

### 3. Persist the selected profile

After a new direction is selected, create or update the profile at the established path. Keep it small and describe design decisions, not generated component configuration. A minimal profile can look like:

```json
{
  "schemaVersion": 1,
  "style": { "id": "clean-admin", "name": "Clean Admin" },
  "layout": { "navigation": "sidebar", "density": "balanced" },
  "motion": { "level": "subtle" }
}
```

Do not overwrite an existing profile from a feature-level choice. Record the profile path in the plan. If no choice has been approved, remain in Plan mode and do not invent a global direction.

### 4. Choose feature-level presentation separately

Once the global profile is known, ask only useful feature questions. For example:

```text
User management presentation?

○ Data table
○ Card grid
● Table desktop + cards mobile (Recommended)
```

This choice controls the feature layout, not the global style, navigation, density, or motion profile. Keep it in the feature plan or implementation contract.

### 5. Trace UI through the full stack

For data-backed UI, plan the complete path:

```text
Database → Domain/service → API/DTO → Frontend data layer → UI → Feedback
```

Include loading, empty, error, success, permission, validation, and responsive states. Check field names, nullability, enums, pagination, filtering, and retry behavior against the backend plan.

### 6. Hand off implementation concerns

After deciding what to build, invoke `ui-design-system` to apply the profile and then compose `frontend-ui-engineering` for web implementation or `mobile-ui-engineering` for Flutter/React Native/Capacitor-native implementation. Add the web skill too when a Capacitor feature crosses both layers. Do not duplicate their implementation checklists here.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| “This feature can pick its own style.” | Global style and feature layout are separate; preserve the current profile by default. |
| “I need to ask about every color and spacing value.” | Ask only decisions that change product experience; use the profile and existing tokens for the rest. |
| “A profile is unnecessary documentation.” | It prevents repeated questions and accidental global redesign across sessions. |
| “The backend contract can be decided later.” | UI states and validation depend on the real end-to-end contract. |

## Red Flags

- A feature request silently changes the global profile.
- The current UI is not shown when a profile exists.
- Feature layout is written into global style fields.
- A new profile is a giant generated token dump.
- Loading, empty, error, permission, or responsive states are absent from the plan.

## Verification

- [ ] Existing UI/profile context was inspected before asking.
- [ ] A missing profile produced a bounded but extensible style selection.
- [ ] An existing profile offered Keep current UI as the default.
- [ ] Feature-level layout decisions remain separate from global style.
- [ ] The profile is persisted at the project-approved path in the minimal format.
- [ ] The plan aligns UI states and contracts with backend/API behavior.
- [ ] The platform target and any Capacitor web/native boundary are explicit.
