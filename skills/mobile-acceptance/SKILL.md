---
name: mobile-acceptance
description: Performs token-efficient black-box acceptance for Flutter, React Native, and Capacitor Android/iOS integration, preferring repository E2E paths and using an already available Maestro CLI only when appropriate. Use when a separate Tester must verify native mobile behavior, device or simulator UI, permissions, keyboards, safe areas, plugins, or platform-specific flows. Do not use for browser-only acceptance or mobile UI implementation.
---

# Mobile Acceptance

## Overview

Act as an independent Tester for native mobile behavior. Exercise the smallest useful Android/iOS runtime surface, preserve the application and its established test strategy, and report evidence without turning acceptance into an implementation or debugging session.

## When to Use

Use for Flutter and React Native native flows, or Capacitor behavior that crosses a native boundary: permissions, keyboards, system UI, deep links, native navigation, plugin APIs, offline/device behavior, and platform-specific layout.

Do not use for ordinary browser acceptance, Flutter Web, or a Capacitor web-faithful page. Route those to `browser-acceptance`. Do not use this skill to implement or redesign UI; route that to `mobile-ui-engineering`.

## Target and Execution Matrix

Classify the target before opening a runtime:

| Target | Preferred path | Fallback | Boundary |
| --- | --- | --- | --- |
| Flutter native | Existing integration/project E2E command | Available, suitable Maestro flow; then framework-native supplementation | Flutter Web is `browser-acceptance` |
| React Native | Existing Detox, Appium, project E2E, or equivalent | Available, suitable Maestro flow; then framework-native supplementation | Do not substitute DOM/browser checks for native behavior |
| Capacitor web-faithful | Existing web E2E or `browser-acceptance` | Browser tooling | Web layout/forms/auth are not native acceptance |
| Capacitor native-dependent | Existing native/project E2E | Available, suitable Maestro flow; then native tooling | Use `browser-acceptance` too only when the same criterion crosses web and native layers |

Existing project acceptance paths take precedence. Never replace Detox, Appium, Flutter integration tests, project scripts, or another established framework merely to use Maestro. Do not install tools, alter project configuration, or add a permanent test framework during acceptance.

## Acceptance Levels

Choose one level from the handoff and do not expand it silently:

1. **Functional (default):** launch, deterministic actions, state transitions, visible or native assertions, and a concise result.
2. **Visual/device:** functional checks plus a focused screenshot or device-specific assertion for layout, safe areas, keyboard, orientation, density, or system UI.
3. **Diagnostic:** functional or visual acceptance plus targeted logs, network evidence, or native diagnostics requested by the criterion or needed to classify a failure.

## Workflow

1. Build a test matrix first: criterion, target, platform, runtime, acceptance level, path, and stop condition. Prefer the smallest platform matrix that covers risk; Android and iOS are not automatically both required.
2. Inspect package scripts, project test configuration, and available commands. Run the narrowest established E2E path that exercises the criterion.
3. If no suitable project path exists, detect Maestro without installing it (`command -v maestro` or the platform equivalent). Use it only when the CLI is already available and the runtime and flow are appropriate. A missing CLI is not permission to install it.
4. Use framework-native or device tooling only as targeted supplementation. Static checks or unit tests do not prove a required runtime interaction.
5. Reuse one app/runtime session for related scenarios. Reset state deliberately, use stable visible labels or accessibility identifiers, and keep actions deterministic.
6. Assert after each meaningful transition. Capture screenshots only for a visual/device level, a failure, or explicit evidence. Collect logs only for a diagnostic level or an unresolved failure.
7. Stop at a clear FAIL. Record the first failing criterion and evidence; do not spend tokens diagnosing a failure unless diagnosis is requested or required to distinguish FAIL from BLOCKED.
8. Report `PASS`, `FAIL`, or `BLOCKED` per criterion with platform, path, runtime, level, and evidence. `BLOCKED` means the criterion could not be exercised because the required runtime or suitable path was unavailable, not that an optional tool was absent.

## Framework Notes

### Flutter

Prefer the repository's integration or project E2E command and its configured device. Use Maestro only for an available, suitable ad hoc flow. Keep Flutter Web in the browser route. A widget test or analyzer result may supplement acceptance but cannot replace a native runtime assertion when the requirement is device behavior.

### React Native

Prefer Detox, Appium, or the repository's configured E2E path, including its existing device lifecycle. Use Maestro only as an available fallback for a focused flow. Do not infer native keyboard, permission, safe-area, or plugin behavior from a browser or DOM check.

### Capacitor

Separate the web-faithful portion from the native boundary. Test web-only UI, forms, routing, and browser APIs through `browser-acceptance`; test permissions, plugins, native navigation, status bars, keyboards, and device integration through this skill. Compose both skills only when one acceptance criterion genuinely crosses both layers, and keep their evidence separate.

## Independent-Test Boundary

Load this skill with `independent-testing` when a separate Tester is required. Use a separate session or worktree as requested, black-box inputs and observable outputs, and no production-code or application-configuration changes. Do not automatically load browser acceptance, UI implementation, or diagnostic skills; compose them only from the classified target and handoff.

## Maestro Rules

Maestro is a conditional execution path, not a dependency. Detect availability first, verify that it can reach the requested runtime, and use a small deterministic flow. Never install it, silently modify the repository to adopt it, or let it outrank a suitable established project E2E path. If no suitable runtime path can exercise the criterion, report the precise block and the missing capability.

## Common Rationalizations

- “There is no E2E suite, so acceptance is blocked.” First check an already available Maestro CLI or suitable native runtime path.
- “Install Maestro so this test can run.” Do not install tools during acceptance.
- “A browser proves the Capacitor plugin works.” Browser evidence proves only the web-faithful portion.
- “Every action needs a screenshot and logs.” Match evidence to the selected level and failure state.
- “Both platforms must always run.” Select platforms from the risk and acceptance matrix.
- “I should fix the failing app while testing.” Stop at FAIL and hand off the first failing evidence.

## Red Flags

- Running browser checks for native-only behavior.
- Replacing a repository E2E framework with an ad hoc Maestro flow.
- Claiming PASS from a static, widget, or unit check when device behavior is required.
- Rebuilding or restarting the app for every scenario without a reset need.
- Installing tools, editing production code, changing app configuration, or adding test dependencies.
- Loading both browser and mobile acceptance without a real Capacitor cross-layer criterion.

## Verification

Before handoff, confirm that the report names the baseline, target and platform matrix, chosen level, established E2E precedence, Maestro availability and use (or non-use), runtime path, assertions, and evidence. Confirm that a clear failure stopped further diagnosis, the independent session remained black-box, no application files changed, and browser acceptance was used only for web-faithful behavior.
