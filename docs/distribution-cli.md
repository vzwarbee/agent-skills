# Public Distribution CLI

The maintained distribution is prepared for the npm package `@lecuong/agent-skills`. Users do not need to clone this repository or run Git commands.

```bash
npx @lecuong/agent-skills@latest install
npx @lecuong/agent-skills@latest update
npx @lecuong/agent-skills@latest doctor
npx @lecuong/agent-skills@latest uninstall
```

`install` detects supported agents and installs shared skills plus only the adapters each agent needs. Use `--agent opencode,codex` to select agents explicitly. Supported initial adapters are OpenCode, Codex, Claude Code, Cursor skills, and Gemini CLI. Cursor global rules remain settings-managed and therefore are not edited by this CLI. Windsurf, Kiro, GitHub Copilot, Antigravity, and Command Code remain deferred until their current user-level skill/command formats can be integrated from confirmed repository evidence.

`update` reads the versioned state at `~/.agent-skills/state.json` and updates only agents previously selected or managed. Newly detected agents are left untouched. `doctor` is read-only and reports missing or broken package-managed components. `uninstall` removes only package-owned skills, adapters, state, and managed instruction blocks; unrelated skills, commands, and user content remain.

Global instruction files use these stable markers:

```markdown
<!-- lecuong-agent-skills:start -->
Managed content
<!-- lecuong-agent-skills:end -->
```

Only the marked block is replaced or removed. Missing, duplicated, or out-of-order markers stop the affected operation without overwriting the file.

The package is not published by repository tests. Maintainers synchronize upstream changes, run the test suite, inspect `npm pack`, and release the resulting npm version.
