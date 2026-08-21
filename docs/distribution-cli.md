# Public Distribution CLI

This `vzwarbee` maintained distribution is published as `@vzwarbee/agent-skills` and is based on [Addy Osmani's upstream Agent Skills](https://github.com/addyosmani/agent-skills). Users do not need to clone this repository or run Git commands.

The shortest command installs into the current project:

```bash
npx @vzwarbee/agent-skills@latest
npx @vzwarbee/agent-skills@latest --agent opencode,codex
```

Project state is stored in `<project>/.agent-skills/state.json`. Use `--project-dir <path>` to target another workspace.

Explicit `install` without `--scope` preserves the v1 global behavior. Global state remains at `~/.agent-skills/state.json`:

```bash
npx @vzwarbee/agent-skills@latest install
npx @vzwarbee/agent-skills@latest install --scope global
```

Select the same scope for lifecycle commands:

```bash
npx @vzwarbee/agent-skills@latest update --scope project
npx @vzwarbee/agent-skills@latest doctor --scope project
npx @vzwarbee/agent-skills@latest uninstall --scope project
```

`install` detects supported agents and installs shared skills plus only the adapters each agent needs. Use `--agent opencode,codex` to select agents explicitly. Supported adapters are OpenCode, Codex, Claude Code, Cursor skills, and Gemini CLI. Cursor global rules remain settings-managed and therefore are not edited by this CLI. Native installation instructions for these agents are collected in the README; this CLI is the convenience option for managing several supported agents together.

`update` reads the state for the selected scope and updates only agents previously selected or managed. Newly detected agents are left untouched. `doctor` is read-only and reports missing or broken package-managed components. `uninstall` removes only package-owned skills, adapters, state, and managed instruction blocks in that scope; unrelated skills, commands, user content, and the other scope remain.

Global instruction files use these stable markers:

```markdown
<!-- vzwarbee-agent-skills:start -->
Managed content
<!-- vzwarbee-agent-skills:end -->
```

Only the marked block is replaced or removed. Missing, duplicated, or out-of-order markers stop the affected operation without overwriting the file.

The package is not published by repository tests. Maintainers synchronize upstream changes, run the test suite, inspect `npm pack`, and release the resulting npm version.
