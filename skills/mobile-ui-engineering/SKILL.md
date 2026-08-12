---
name: mobile-ui-engineering
description: Provides platform-specific UI guidance for Flutter, React Native, and Capacitor Android/iOS surfaces: native components, adaptive constraints, touch, safe areas, keyboards, navigation, accessibility, and WebView/plugin integration. Use when a task names Flutter, React Native, Capacitor, Android/iOS UI, or mobile-specific layout, input, or system UI. Do not use for ordinary web-only UI.
---

# Mobile UI Engineering

## Overview

Implement and review mobile UI within the project's existing architecture. Share product intent with `ui-planning` and `ui-design-system`, then add only the mobile implementation constraints that the target and requirement demand. This is a specialist, not a replacement for `main-engineering-workflow` or the shared web frontend skill.

## When to Use

Use for Flutter, React Native, or Capacitor work involving:

- native screens, components, navigation, gestures, forms, or platform behavior;
- phone/tablet/large-screen adaptation, orientation, safe areas, system UI, or keyboards;
- Android/iOS differences, accessibility semantics, native modules/plugins, permissions, lifecycle, deep links, or device capabilities;
- a Capacitor issue at the WebView/native boundary.

Do not use for ordinary web-only React/Next/Vue/Angular UI, backend/API-only work, mobile acceptance automation, emulator/device setup, or a new app scaffold. Use the existing web frontend route when a Capacitor feature is fully web-layer behavior with no native constraint.

## Target Detection and Routing

Identify the target from project files, package manifests, source conventions, and the request before choosing implementation guidance:

| Target | Compose | Boundary |
|---|---|---|
| Web | `ui-planning`/`ui-design-system` when material, then `frontend-ui-engineering` | DOM/CSS/browser concepts are valid |
| Flutter | Shared UI skills when needed plus this skill | Widget tree, constraints, semantics, platform channels |
| React Native | Shared UI skills when needed plus this skill | Native components, Flexbox, Pressable/touch, native navigation |
| Capacitor web-only | Existing web UI skills | Treat the app as its web layer |
| Capacitor native boundary | This skill plus relevant web skill when implementation remains in WebView code | Explicitly reason across WebView, plugin, Android, and iOS |

For hybrid/full-stack work, keep one main engineering session and add `backend-planning`, API, security, or testing skills only when the task requires them. Do not split mobile and backend implementation into separate agents automatically.

If the framework cannot be identified reliably, inspect project evidence and surface the ambiguity. Do not load every frontend skill or invent a framework architecture.

## Shared Mobile Constraints

Apply only the constraints relevant to the requirement and supported form factors:

### Layout and adaptation

- Design for available window constraints, not a single phone width or hardware model.
- Separate responsive fitting from adaptive decisions such as changing navigation, input, or information hierarchy.
- Account for phone, tablet, and large-screen layouts when project scope supports them.
- Consider portrait/landscape, text scaling, constrained height, overflow, scroll ownership, and keyboard-visible height.
- Do not merely shrink a desktop/web layout onto a phone.

### Touch and gestures

- Keep controls comfortably tappable and provide visible/semantic feedback.
- Check tap, swipe, drag, long-press, scroll, and gesture conflict behavior only when the product uses them.
- Prevent accidental destructive actions and retain an obvious accessible alternative to gesture-only behavior.

### Navigation

Respect the existing navigation architecture. Reason about stacks, tabs, bottom navigation, drawers, rails, modals, full-screen dialogs, back behavior, deep links, and platform conventions as applicable. Do not introduce or replace a navigation library without an explicit architecture decision.

### Keyboard and forms

Check input type, focus, validation, submit/action behavior, keyboard dismissal, and whether focused fields and primary actions remain usable above the software keyboard. Preserve the project's form/state architecture.

### Safe areas and system UI

When relevant, account for status bars, notches/cutouts, navigation bars, home indicators, edge-to-edge layouts, bottom sheets, and full-screen overlays. Reuse project primitives and framework mechanisms such as safe-area insets; do not add arbitrary padding.

### Accessibility

Use framework-native semantics. Check accessible names/labels, roles, focus order, screen-reader state, text scaling, disabled/selected/expanded state, contrast where visual work is in scope, and touch usability. Do not copy HTML ARIA patterns blindly into Flutter or React Native.

## Framework Guidance

### Flutter

Reason in terms of the widget tree, layout constraints, `SafeArea`, `MediaQuery` or the project's abstraction, `LayoutBuilder` or other constraint-driven layout, Material/Cupertino behavior, navigation, semantics, input devices, and platform channels/plugins. Prefer capability- or constraint-based adaptation over platform checks used only to guess layout. DOM, CSS selectors, HTML semantics, and browser viewport assumptions apply only when the project explicitly targets Flutter Web and the implementation boundary is web.

### React Native

Reason in terms of native React components, Flexbox, `Pressable`/touchables, existing navigation, safe-area and keyboard handling, Android/iOS differences, accessibility labels/roles/states, native modules, and platform-specific files only where the project already uses them. React Native is not React DOM; do not prescribe browser CSS, DOM APIs, or HTML semantics for native components.

### Capacitor

First classify the change as web-layer or native-boundary behavior:

- Web-layer component, CSS, form, or layout with no native constraint → use the existing web frontend path.
- WebView behavior, safe area, keyboard, plugin, permission, lifecycle, deep link, status/navigation bar, push, camera/filesystem/device capability, or native shell behavior → use this skill and add the relevant web skill when the implementation remains in web code.

Preserve the existing Capacitor bridge, plugin, and app-shell architecture. Do not add native code merely because the app is packaged with Capacitor.

## UI Profile and Design System

Use `ui-planning` for product/UI decisions and `ui-design-system` for the persisted visual direction. Keep shared decisions—style, typography, spacing/density, brand behavior—separate from platform mechanics such as safe-area handling, navigation components, keyboard behavior, and native transitions.

An existing profile remains authoritative and `Keep current UI` remains the default. If the project needs durable platform context, add a small optional platform/form-factor field to the established profile rather than replacing its schema or storing generated component configuration. Feature-level layout choices remain local to the feature.

## Architecture Boundaries

- Preserve the framework, state management, navigation, design system, and plugin architecture already chosen by the project.
- Do not force Redux, Riverpod, BLoC, a navigation library, Material, Cupertino, or a new component system.
- Do not restructure the whole app to solve one screen or platform edge case.
- Keep implementation guidance proportional to the target and evidence.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| “Mobile is just a smaller web page.” | Native layout, input, navigation, safe-area, and accessibility behavior require target-aware decisions. |
| “React Native is React, so DOM/CSS advice is enough.” | Native components and platform semantics differ from React DOM; inspect the existing native architecture. |
| “Every Capacitor task needs native code.” | Many Capacitor changes are web-layer work; add mobile guidance only at a real WebView/native boundary. |
| “I should choose a new state or navigation library.” | Existing project architecture wins unless the request explicitly authorizes an architecture change. |
| “A platform check is the easiest responsive solution.” | Constraints and capabilities usually express layout intent more reliably than device or OS guesses. |
| “ARIA markup can be copied into native UI.” | Flutter and React Native use framework-native accessibility semantics; HTML patterns do not transfer directly. |

## Red Flags

- A web-only UI task loads this skill without mobile evidence.
- A Capacitor web-layer change is treated as native work without a native constraint.
- Fixed phone widths, orientation-only layout decisions, or arbitrary safe-area padding are introduced.
- Keyboard, back behavior, text scaling, or accessible state is ignored for a relevant mobile screen.
- DOM/CSS/HTML semantics are prescribed for Flutter or React Native native components.
- A new state manager, navigation library, design system, or platform fork is introduced without a project decision.
- Mobile acceptance automation, emulator setup, or device testing is added despite this skill's implementation-only scope.

## Verification

- [ ] The target was identified from project evidence: web, Flutter, React Native, Capacitor web-layer, or Capacitor native boundary.
- [ ] Shared UI planning/design-system skills were composed only when product or visual decisions were material.
- [ ] Existing framework, state, navigation, plugin, and design-system architecture was preserved.
- [ ] Layout uses available constraints and relevant phone/tablet/large-screen behavior.
- [ ] Relevant touch, navigation, keyboard, safe-area, system UI, and accessibility behavior was considered.
- [ ] Flutter guidance avoids browser assumptions; React Native guidance avoids DOM/CSS assumptions.
- [ ] Capacitor web/native boundaries are explicit and web-only work remains on the web route.
- [ ] No mobile acceptance automation, emulator setup, or framework dependency was added by this workflow.
