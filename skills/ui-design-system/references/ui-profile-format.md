# Persistent UI Profile Format

Use the project's established design-system convention first. If none exists, store this small profile at `.design-system/ui-profile.json`.

```json
{
  "schemaVersion": 1,
  "style": {
    "id": "clean-admin",
    "name": "Clean Admin"
  },
  "layout": {
    "navigation": "sidebar",
    "density": "balanced"
  },
  "motion": {
    "level": "subtle"
  },
  "platform": {
    "target": "web",
    "formFactors": ["desktop", "phone"]
  }
}
```

Keep only decisions the project needs. `style.id` is stable and extensible; `style.name` is human-readable. Layout, motion, and platform fields are optional. `platform.target` may be `web`, `flutter`, `react-native`, or `capacitor`; `platform.formFactors` may record supported `phone`, `tablet`, `large-screen`, `desktop`, or project-specific values. Add fields only for durable design decisions that multiple features should share. Keep safe areas, keyboard handling, navigation mechanics, and native transitions in implementation code. Do not store generated CSS, component instances, or a full token dump here.
