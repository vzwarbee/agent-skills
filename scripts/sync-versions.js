#!/usr/bin/env node
"use strict";

const fs = require("node:fs");

const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));

const version = packageJson.version;

const manifestPaths = [
  "plugin.json",
  ".codex-plugin/plugin.json",
  ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json",
  ".agents/plugins/marketplace.json",
];

for (const manifestPath of manifestPaths) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

  if ("version" in manifest) {
    manifest.version = version;
  } else {
    const plugin = manifest.plugins?.find(
      (item) => item.name === "agent-skills",
    );

    if (!plugin) {
      throw new Error(`${manifestPath}: agent-skills plugin not found`);
    }

    plugin.version = version;
  }

  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  console.log(`${manifestPath} → ${version}`);
}
