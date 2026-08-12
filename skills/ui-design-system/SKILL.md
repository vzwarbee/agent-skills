---
name: ui-design-system
description: Enforces an established web or mobile component system through existing tokens and reusable components. Use when implementing a feature inside an already-approved UI system for web, Flutter, React Native, or Capacitor. Do not use for choosing a new design direction or backend-only work.
---

# UI Design System

## Overview

This skill is the bridge between a UI planning decision and implementation. It reads the persisted profile, translates its stable decisions into constraints for the feature, and preserves the project's existing web or mobile components and tokens. It does not choose the product direction or replace web or mobile engineering guidance.

## When to Use

Use after `ui-planning` has found or selected a profile, before implementing a UI feature. Use it when a project has a design-system profile, UI tokens, or an established visual direction that must remain consistent.

Do not use it to introduce a new global style without an approved UI-planning decision, or to implement accessibility and component behavior in place of `frontend-ui-engineering` or `mobile-ui-engineering`.

## Process

1. Locate the profile using the project convention, falling back to `.design-system/ui-profile.json` only when no convention exists.
2. Read the minimal profile and existing design tokens/components that implement it.
3. If the profile is missing, invalid, or conflicts with the codebase, stop and surface the inconsistency; do not invent a replacement direction.
4. Apply the profile's style, layout, density, and motion decisions to the feature through existing primitives.
5. Keep feature-level choices (for example, table versus cards) local to the feature plan and components.
6. Prefer existing tokens and components. Add a token or component only when the feature has a real reusable need.
7. Hand web implementation to `frontend-ui-engineering`, or Flutter/React Native/Capacitor-native implementation to `mobile-ui-engineering`, for responsive/adaptive behavior, accessibility, state handling, and component quality.

## Profile Contract

The default profile format is documented in [`ui-profile-format`](../../references/ui-profile-format.md). It is intentionally small:

```json
{
  "schemaVersion": 1,
  "style": { "id": "clean-admin", "name": "Clean Admin" },
  "layout": { "navigation": "sidebar", "density": "balanced" },
  "motion": { "level": "subtle" }
}
```

Omit fields the project does not need. Do not turn the profile into generated CSS, a component registry, or a complete token export.

The profile may include small durable target context when the project needs it:

```json
{
  "platform": { "target": "react-native", "formFactors": ["phone", "tablet"] }
}
```

Keep platform mechanics—safe-area insets, keyboard handling, native navigation, system bars, and transitions—in implementation code. Do not force these optional fields into an existing profile or replace the established schema.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| “The profile is only a suggestion.” | It is the persisted product decision that prevents visual drift. |
| “I can add a new palette for this page.” | Use existing tokens unless a global change was explicitly approved. |
| “The profile should contain every component property.” | Keep durable design decisions small; implementation belongs in code and the frontend skill. |

## Red Flags

- The feature changes navigation, density, or style without a UI decision.
- New raw colors, spacing, or radius values bypass existing tokens.
- The profile is rewritten as a side effect of feature implementation.
- Missing/invalid profile data is silently defaulted.
- Profile application is treated as a substitute for accessibility testing.

## Verification

- [ ] The approved profile was located and parsed.
- [ ] Existing tokens and primitives were reused.
- [ ] Feature-level layout choices did not overwrite global profile decisions.
- [ ] Missing or conflicting profile data was surfaced rather than invented.
- [ ] `frontend-ui-engineering` or `mobile-ui-engineering` covers accessibility, responsive/adaptive behavior, and UI states for the target.
