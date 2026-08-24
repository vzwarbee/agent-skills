#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const SCHEMA_VERSION = 1;
const MAX_DEPTH = 4;
const IGNORED_DIRECTORIES = new Set([
  ".cache",
  ".git",
  ".next",
  ".nuxt",
  ".turbo",
  "build",
  "coverage",
  "dist",
  "node_modules",
]);
const FRAMEWORK_PACKAGES = new Set([
  "@angular/core",
  "@hapi/hapi",
  "@nestjs/core",
  "@remix-run/dev",
  "@sveltejs/kit",
  "express",
  "fastify",
  "hono",
  "koa",
  "next",
  "nuxt",
  "react",
  "svelte",
  "vite",
  "vue",
]);
const GENERIC_MANIFESTS = new Map([
  ["Gemfile", "ruby"],
  ["build.gradle", "jvm"],
  ["build.gradle.kts", "jvm"],
  ["composer.json", "php"],
  ["go.mod", "go"],
  ["pom.xml", "jvm"],
  ["pyproject.toml", "python"],
  ["requirements.txt", "python"],
]);

function sortedUnique(values) {
  return [...new Set(values)].sort();
}

function toPosix(value) {
  return value.split(path.sep).join("/");
}

function relativePath(root, target) {
  const relative = toPosix(path.relative(root, target));
  return relative || ".";
}

function isInsideRoot(root, target) {
  const relative = path.relative(root, target);
  return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
}

function safeLstat(target) {
  try {
    return fs.lstatSync(target);
  } catch (_) {
    return null;
  }
}

function isFile(target) {
  const stat = safeLstat(target);
  return Boolean(stat && stat.isFile());
}

function readJson(target, root, warnings) {
  if (!isFile(target)) return null;
  try {
    return JSON.parse(fs.readFileSync(target, "utf8"));
  } catch (error) {
    warnings.push(`Invalid JSON in ${relativePath(root, target)}: ${error.message}`);
    return null;
  }
}

function packageDependencies(manifest) {
  if (!manifest) return [];
  return sortedUnique(
    ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"]
      .flatMap((key) => Object.keys(manifest[key] || {})),
  );
}

function npmWorkspacePatterns(manifest) {
  if (!manifest || !manifest.workspaces) return [];
  if (Array.isArray(manifest.workspaces)) return manifest.workspaces;
  if (Array.isArray(manifest.workspaces.packages)) return manifest.workspaces.packages;
  return [];
}

function stripQuotes(value) {
  const trimmed = value.trim();
  if ((trimmed.startsWith("'") && trimmed.endsWith("'")) || (trimmed.startsWith('"') && trimmed.endsWith('"'))) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function pnpmWorkspacePatterns(target, root, warnings) {
  if (!isFile(target)) return [];
  const lines = fs.readFileSync(target, "utf8").split(/\r?\n/);
  const patterns = [];
  let inPackages = false;
  let packagesIndent = -1;

  for (const rawLine of lines) {
    const withoutComment = rawLine.replace(/\s+#.*$/, "");
    if (!withoutComment.trim()) continue;
    const indent = withoutComment.match(/^\s*/)[0].length;
    const trimmed = withoutComment.trim();
    if (!inPackages && /^packages\s*:\s*$/.test(trimmed)) {
      inPackages = true;
      packagesIndent = indent;
      continue;
    }
    if (!inPackages) continue;
    if (indent <= packagesIndent && !trimmed.startsWith("-")) break;
    const match = trimmed.match(/^-\s*(.+)$/);
    if (!match) {
      warnings.push(`Unsupported pnpm workspace syntax in ${relativePath(root, target)}: ${trimmed}`);
      continue;
    }
    const pattern = stripQuotes(match[1]);
    if (pattern) patterns.push(pattern);
  }

  if (!inPackages) warnings.push(`No top-level packages list found in ${relativePath(root, target)}`);
  return sortedUnique(patterns);
}

function validWorkspacePattern(pattern, warnings) {
  if (typeof pattern !== "string" || !pattern.trim()) return false;
  const normalized = toPosix(pattern.trim());
  if (path.isAbsolute(pattern) || normalized.split("/").includes("..")) {
    warnings.push(`Workspace pattern points outside the project root: ${pattern}`);
    return false;
  }
  if (normalized.startsWith("!")) {
    warnings.push(`Exclusion workspace patterns are not supported yet: ${pattern}`);
    return false;
  }
  return true;
}

function globRegex(pattern) {
  let expression = "^";
  const normalized = toPosix(pattern).replace(/^\.\//, "").replace(/\/$/, "");
  for (let index = 0; index < normalized.length; index += 1) {
    const character = normalized[index];
    if (character === "*" && normalized[index + 1] === "*") {
      expression += ".*";
      index += 1;
    } else if (character === "*") {
      expression += "[^/]*";
    } else if (character === "?") {
      expression += "[^/]";
    } else {
      expression += character.replace(/[|\\{}()[\]^$+?.]/g, "\\$&");
    }
  }
  return new RegExp(`${expression}$`);
}

function directoryEntries(directory) {
  try {
    return fs.readdirSync(directory, { withFileTypes: true });
  } catch (_) {
    return [];
  }
}

function walkDirectories(root, warnings) {
  const directories = [];

  function visit(directory, depth) {
    if (depth > MAX_DEPTH) return;
    for (const entry of directoryEntries(directory).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      if (IGNORED_DIRECTORIES.has(entry.name) || entry.name.startsWith(".")) continue;
      const target = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) {
        warnings.push(`Skipped symbolic link during workspace inspection: ${relativePath(root, target)}`);
        continue;
      }
      if (!isInsideRoot(root, target)) continue;
      directories.push(target);
      visit(target, depth + 1);
    }
  }

  visit(root, 1);
  return directories;
}

function manifestsIn(directory) {
  const names = directoryEntries(directory)
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name);
  return sortedUnique(
    names.filter((name) => name === "package.json" || GENERIC_MANIFESTS.has(name) || name.endsWith(".csproj")),
  );
}

function supportingSignals(directory, dependencies) {
  const signals = [];
  const checks = [];
  if (dependencies.includes("next")) {
    checks.push(
      ["directory", "app"],
      ["directory", "pages"],
      ["directory", "src/app"],
      ["directory", "src/pages"],
    );
    for (const name of ["next.config.js", "next.config.mjs", "next.config.cjs", "next.config.ts"]) {
      checks.push(["config", name]);
    }
  }
  if (dependencies.includes("nuxt")) {
    for (const name of ["app", "pages", "server"]) checks.push(["directory", name]);
    for (const name of ["nuxt.config.js", "nuxt.config.mjs", "nuxt.config.ts"]) checks.push(["config", name]);
  }
  if (dependencies.includes("@sveltejs/kit")) {
    checks.push(["directory", "src/routes"], ["config", "svelte.config.js"]);
  }
  if (dependencies.includes("@remix-run/dev")) checks.push(["directory", "app/routes"]);

  for (const [kind, name] of checks) {
    const stat = safeLstat(path.join(directory, name));
    if (!stat || stat.isSymbolicLink()) continue;
    if (kind === "directory" && stat.isDirectory()) signals.push({ kind, name, source: name });
    if (kind === "config" && stat.isFile()) signals.push({ kind, name, source: name });
  }
  return signals;
}

function analyzeUnit(root, directory, warnings) {
  const manifests = manifestsIn(directory);
  const packagePath = path.join(directory, "package.json");
  const manifest = manifests.includes("package.json") ? readJson(packagePath, root, warnings) : null;
  const dependencies = packageDependencies(manifest);
  const signals = [];

  for (const dependency of dependencies) {
    if (FRAMEWORK_PACKAGES.has(dependency)) {
      signals.push({ kind: "framework", name: dependency, source: "package.json" });
    }
  }
  signals.push(...supportingSignals(directory, dependencies));

  for (const name of manifests) {
    let ecosystem = GENERIC_MANIFESTS.get(name);
    if (name.endsWith(".csproj")) ecosystem = "dotnet";
    if (ecosystem) signals.push({ kind: "ecosystem", name: ecosystem, source: name });
  }

  signals.sort((left, right) =>
    `${left.kind}\0${left.name}\0${left.source}`.localeCompare(`${right.kind}\0${right.name}\0${right.source}`),
  );

  return {
    path: relativePath(root, directory),
    manifests,
    package: manifest
      ? {
          name: typeof manifest.name === "string" ? manifest.name : null,
          private: manifest.private === true,
          type: typeof manifest.type === "string" ? manifest.type : null,
        }
      : null,
    dependencies,
    scripts: sortedUnique(Object.keys(manifest?.scripts || {})),
    signals,
  };
}

function detectPackageManager(root, rootManifest) {
  if (typeof rootManifest?.packageManager === "string") {
    return rootManifest.packageManager.split("@")[0] || null;
  }
  for (const [name, manager] of [
    ["pnpm-lock.yaml", "pnpm"],
    ["yarn.lock", "yarn"],
    ["bun.lock", "bun"],
    ["bun.lockb", "bun"],
    ["package-lock.json", "npm"],
  ]) {
    if (isFile(path.join(root, name))) return manager;
  }
  return null;
}

function analyzeWorkspace(projectDirectory = process.cwd()) {
  const selected = path.resolve(projectDirectory);
  const stat = safeLstat(selected);
  if (!stat || !stat.isDirectory()) throw new Error(`Project directory does not exist or is not a directory: ${selected}`);
  const root = fs.realpathSync(selected);
  const warnings = [];
  const rootManifest = readJson(path.join(root, "package.json"), root, warnings);
  const pnpmPath = path.join(root, "pnpm-workspace.yaml");
  const pnpmPatterns = pnpmWorkspacePatterns(pnpmPath, root, warnings);
  const npmPatterns = npmWorkspacePatterns(rootManifest);
  const rawPatterns = isFile(pnpmPath) ? pnpmPatterns : npmPatterns;
  const patterns = sortedUnique(rawPatterns.filter((pattern) => validWorkspacePattern(pattern, warnings)).map((pattern) => toPosix(pattern)));
  const workspaceConfig = isFile(pnpmPath)
    ? { kind: "pnpm", patterns }
    : npmPatterns.length > 0
      ? { kind: "npm", patterns }
      : null;
  const directories = walkDirectories(root, warnings);
  let unitDirectories;

  if (workspaceConfig) {
    const matchers = patterns.map(globRegex);
    unitDirectories = directories.filter((directory) => {
      const relative = relativePath(root, directory);
      return manifestsIn(directory).length > 0 && matchers.some((matcher) => matcher.test(relative));
    });
  } else {
    unitDirectories = directories.filter((directory) => manifestsIn(directory).length > 0);
  }

  const allUnitDirectories = [root, ...unitDirectories]
    .filter((directory, index, values) => values.indexOf(directory) === index)
    .sort((left, right) => relativePath(root, left).localeCompare(relativePath(root, right)));

  return {
    schemaVersion: SCHEMA_VERSION,
    root,
    packageManager: detectPackageManager(root, rootManifest),
    workspaceConfig,
    units: allUnitDirectories.map((directory) => analyzeUnit(root, directory, warnings)),
    warnings: sortedUnique(warnings),
  };
}

function main(argv = process.argv.slice(2), io = console) {
  try {
    const report = analyzeWorkspace(argv[0] || process.cwd());
    io.log(JSON.stringify(report, null, 2));
    return 0;
  } catch (error) {
    io.error(`Workspace evidence failed: ${error.message}`);
    return 1;
  }
}

if (require.main === module) process.exitCode = main();

module.exports = {
  analyzeWorkspace,
  main,
};
