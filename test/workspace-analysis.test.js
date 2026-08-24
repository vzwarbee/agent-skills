"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const DETECTOR_PATH = path.resolve(
  __dirname,
  "../skills/agents-init/scripts/detect-web-workspace.js",
);

function detector() {
  return require(DETECTOR_PATH);
}

function fixture() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "workspace-evidence-"));
}

function write(root, relativePath, content = "") {
  const target = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(
    target,
    typeof content === "string" ? content : `${JSON.stringify(content, null, 2)}\n`,
  );
  return target;
}

function signalNames(unit, kind) {
  return unit.signals
    .filter((signal) => signal.kind === kind)
    .map((signal) => signal.name);
}

test("reports deterministic Next.js root evidence without classifying it", () => {
  const root = fixture();
  write(root, "package.json", {
    name: "storefront",
    private: true,
    packageManager: "npm@11.0.0",
    scripts: { test: "node --test", dev: "next dev", build: "next build" },
    dependencies: { react: "latest", next: "latest" },
    devDependencies: { typescript: "latest" },
  });
  write(root, "package-lock.json", "{}\n");
  write(root, "next.config.mjs", "export default {};\n");
  write(root, "src/app/page.tsx", "export default function Page() {}\n");

  const before = fs.readdirSync(root, { recursive: true }).sort();
  const report = detector().analyzeWorkspace(root);
  const after = fs.readdirSync(root, { recursive: true }).sort();

  assert.equal(report.schemaVersion, 1);
  assert.equal(report.root, fs.realpathSync(root));
  assert.equal(report.packageManager, "npm");
  assert.equal(report.workspaceConfig, null);
  assert.deepEqual(report.warnings, []);
  assert.equal(report.units.length, 1);
  assert.equal(report.units[0].path, ".");
  assert.deepEqual(report.units[0].dependencies, ["next", "react", "typescript"]);
  assert.deepEqual(report.units[0].scripts, ["build", "dev", "test"]);
  assert.deepEqual(signalNames(report.units[0], "framework"), ["next", "react"]);
  assert.deepEqual(signalNames(report.units[0], "directory"), ["src/app"]);
  assert.deepEqual(signalNames(report.units[0], "config"), ["next.config.mjs"]);
  for (const forbidden of ["role", "confidence", "recommendation", "instructions"]) {
    assert.equal(forbidden in report, false);
    assert.equal(forbidden in report.units[0], false);
  }
  assert.deepEqual(after, before);
  assert.deepEqual(detector().analyzeWorkspace(root), report);
});

test("discovers separate React and Express npm workspaces", () => {
  const root = fixture();
  write(root, "package.json", {
    private: true,
    workspaces: { packages: ["apps/*"] },
  });
  write(root, "package-lock.json", "{}\n");
  write(root, "apps/frontend/package.json", {
    dependencies: { react: "latest", vite: "latest" },
    scripts: { dev: "vite" },
  });
  write(root, "apps/backend/package.json", {
    dependencies: { express: "latest" },
    scripts: { start: "node server.js" },
  });

  const report = detector().analyzeWorkspace(root);

  assert.deepEqual(report.workspaceConfig, {
    kind: "npm",
    patterns: ["apps/*"],
  });
  assert.deepEqual(report.units.map((unit) => unit.path), [
    ".",
    "apps/backend",
    "apps/frontend",
  ]);
  assert.deepEqual(signalNames(report.units[1], "framework"), ["express"]);
  assert.deepEqual(signalNames(report.units[2], "framework"), ["react", "vite"]);
});

test("discovers separate Vue and Nest pnpm workspaces", () => {
  const root = fixture();
  write(root, "package.json", { private: true, packageManager: "pnpm@10.0.0" });
  write(root, "pnpm-workspace.yaml", "packages:\n  - 'frontend'\n  - \"backend\"\n");
  write(root, "frontend/package.json", {
    dependencies: { vue: "latest", vite: "latest" },
  });
  write(root, "backend/package.json", {
    dependencies: { "@nestjs/core": "latest" },
  });

  const report = detector().analyzeWorkspace(root);

  assert.equal(report.packageManager, "pnpm");
  assert.deepEqual(report.workspaceConfig, {
    kind: "pnpm",
    patterns: ["backend", "frontend"],
  });
  assert.deepEqual(report.units.map((unit) => unit.path), [
    ".",
    "backend",
    "frontend",
  ]);
  assert.deepEqual(signalNames(report.units[1], "framework"), ["@nestjs/core"]);
  assert.deepEqual(signalNames(report.units[2], "framework"), ["vite", "vue"]);
});

test("does not infer roles from misleading directory names", () => {
  const root = fixture();
  write(root, "package.json", { private: true });
  write(root, "frontend/package.json", { name: "frontend" });
  write(root, "backend/package.json", { name: "backend" });

  const report = detector().analyzeWorkspace(root);

  assert.deepEqual(report.units.map((unit) => unit.path), [
    ".",
    "backend",
    "frontend",
  ]);
  assert.deepEqual(report.units.flatMap((unit) => signalNames(unit, "framework")), []);
});

test("warns for malformed manifests and records generic ecosystems", () => {
  const root = fixture();
  write(root, "package.json", "{not json\n");
  write(root, "pyproject.toml", "[project]\nname = 'api'\n");
  write(root, "services/payments/go.mod", "module example.test/payments\n");
  write(root, "services/billing/composer.json", "{}\n");
  write(root, "services/admin/Gemfile", "source 'https://rubygems.org'\n");
  write(root, "services/catalog/pom.xml", "<project />\n");
  write(root, "services/accounts/Accounts.csproj", "<Project />\n");

  const report = detector().analyzeWorkspace(root);

  assert.match(report.warnings.join("\n"), /Invalid JSON in package.json/);
  assert.deepEqual(signalNames(report.units[0], "ecosystem"), ["python"]);
  assert.deepEqual(
    report.units
      .flatMap((unit) => signalNames(unit, "ecosystem"))
      .sort(),
    ["dotnet", "go", "jvm", "php", "python", "ruby"],
  );
});

test("warns instead of guessing when pnpm workspace syntax is unsupported", () => {
  const root = fixture();
  write(root, "package.json", { private: true });
  write(root, "pnpm-workspace.yaml", "packages: ['apps/*']\n");
  write(root, "apps/web/package.json", { dependencies: { react: "latest" } });

  const report = detector().analyzeWorkspace(root);

  assert.deepEqual(report.workspaceConfig, { kind: "pnpm", patterns: [] });
  assert.deepEqual(report.units.map((unit) => unit.path), ["."]);
  assert.match(report.warnings.join("\n"), /No top-level packages list/);
});

test("rejects out-of-root workspace patterns and ignores generated directories", () => {
  const root = fixture();
  write(root, "package.json", {
    private: true,
    workspaces: ["../outside", "apps/*"],
  });
  write(root, "apps/web/package.json", { dependencies: { react: "latest" } });
  write(root, "node_modules/fake/package.json", { dependencies: { next: "latest" } });
  write(root, ".next/package.json", { dependencies: { next: "latest" } });

  const report = detector().analyzeWorkspace(root);

  assert.match(report.warnings.join("\n"), /outside the project root/);
  assert.deepEqual(report.units.map((unit) => unit.path), [".", "apps/web"]);
});

test("does not follow workspace symlinks outside the project root", (t) => {
  const root = fixture();
  const outside = fixture();
  write(root, "package.json", { private: true, workspaces: ["apps/*"] });
  write(outside, "package.json", { dependencies: { express: "latest" } });
  fs.mkdirSync(path.join(root, "apps"), { recursive: true });
  try {
    fs.symlinkSync(outside, path.join(root, "apps", "external"), "dir");
  } catch (error) {
    t.skip(`Symlinks unavailable: ${error.message}`);
    return;
  }

  const report = detector().analyzeWorkspace(root);

  assert.deepEqual(report.units.map((unit) => unit.path), ["."]);
  assert.match(report.warnings.join("\n"), /symbolic link/);
});

test("CLI returns a concise error for an invalid project directory", () => {
  const errors = [];
  const code = detector().main([path.join(fixture(), "missing")], {
    log() {},
    error(message) {
      errors.push(message);
    },
  });

  assert.equal(code, 1);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^Workspace evidence failed:/);
  assert.doesNotMatch(errors[0], /\n\s+at /);
});
