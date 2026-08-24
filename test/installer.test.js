"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const test = require("node:test");

const ROOT = path.resolve(__dirname, "..");
const { install, doctor, uninstall, packageVersion } = require("../src");
const { usage, formatReport, parseArgs } = require("../src/cli");
const PACKAGE_METADATA = JSON.parse(read(path.join(ROOT, "package.json")));

const PACKAGE_NAME = "fb-agent-skills";
const MANAGED_MARKER = "vzwarbee-agent-skills";

function makeEnvironment() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "agent-skills-home-"));
  return {
    home,
    env: {
      ...process.env,
      HOME: home,
      USERPROFILE: home,
      AGENT_SKILLS_STATE_DIR: path.join(home, ".agent-skills"),
      PATH: "",
    },
  };
}

function read(filePath) {
  return fs.readFileSync(filePath, "utf8");
}
function exists(filePath) {
  return fs.existsSync(filePath);
}
function opencodePath(home, relative) {
  return path.join(home, relative);
}

function npmChildEnvironment() {
  const env = { ...process.env };
  for (const name of Object.keys(env)) {
    if (name.toLowerCase() === "npm_config_dry_run") delete env[name];
  }
  return env;
}

function packageFixture(version) {
  const fixture = fs.mkdtempSync(
    path.join(os.tmpdir(), "agent-skills-package-"),
  );
  fs.cpSync(path.join(ROOT, "skills"), path.join(fixture, "skills"), {
    recursive: true,
  });
  fs.writeFileSync(
    path.join(fixture, "package.json"),
    JSON.stringify({ name: PACKAGE_NAME, version }),
  );
  return fixture;
}

test("install creates shared skills, thin adapter, managed instructions, state, and a healthy doctor result", () => {
  const { home, env } = makeEnvironment();
  const report = install({ root: ROOT, env, selected: ["opencode"] });
  assert.equal(report.errors.length, 0);
  assert.ok(
    exists(opencodePath(home, ".agents/skills/using-agent-skills/SKILL.md")),
  );
  assert.ok(exists(opencodePath(home, ".agents/skills/agents-init/SKILL.md")));
  assert.ok(
    exists(opencodePath(home, ".config/opencode/commands/agents-init.md")),
  );
  assert.match(
    read(opencodePath(home, ".config/opencode/AGENTS.md")),
    /vzwarbee-agent-skills:start/,
  );
  const state = JSON.parse(read(path.join(home, ".agent-skills/state.json")));
  assert.equal(state.schemaVersion, 1);
  assert.equal(state.packageName, PACKAGE_NAME);
  assert.equal(state.packageVersion, PACKAGE_METADATA.version);
  assert.deepEqual(Object.keys(state.agents), ["opencode"]);
  assert.equal(
    JSON.stringify(state).match(/password|secret|api[_-]?key|token/i),
    null,
  );
  const health = doctor({ root: ROOT, env });
  assert.equal(health.errors.length, 0);
});

test("install preserves existing user instructions and repeated install is idempotent", () => {
  const { home, env } = makeEnvironment();
  const instructions = "# My personal rules\n\nNever modify this.\n";
  const instructionsPath = opencodePath(home, ".config/opencode/AGENTS.md");
  fs.mkdirSync(path.dirname(instructionsPath), { recursive: true });
  fs.writeFileSync(instructionsPath, instructions);
  install({ root: ROOT, env, selected: ["opencode"] });
  install({ root: ROOT, env, selected: ["opencode"] });
  const content = read(instructionsPath);
  assert.equal((content.match(/vzwarbee-agent-skills:start/g) || []).length, 1);
  assert.equal((content.match(/vzwarbee-agent-skills:end/g) || []).length, 1);
  assert.match(content, /# My personal rules\n\nNever modify this\./);
  const restored = content.replace(
    /<!-- vzwarbee-agent-skills:start -->[\s\S]*?<!-- vzwarbee-agent-skills:end -->\n?/,
    "",
  );
  assert.equal(restored, instructions);
});

test("update changes only previously selected agents", () => {
  const { home, env } = makeEnvironment();
  install({ root: ROOT, env, selected: ["opencode", "codex"] });
  fs.mkdirSync(path.join(home, ".gemini"), { recursive: true });
  const report = install({ root: ROOT, env, mode: "update" });
  assert.deepEqual(report.agents.map((agent) => agent.name).sort(), [
    "codex",
    "opencode",
  ]);
  assert.equal(exists(path.join(home, ".gemini/skills")), false);
  assert.ok(exists(path.join(home, ".codex/skills/agents-init/SKILL.md")));
});

test("update refreshes the managed prompt and state version while preserving user text", () => {
  const { home, env } = makeEnvironment();
  const versionA = packageFixture("1.0.0");
  const versionB = packageFixture(PACKAGE_METADATA.version);
  const instructionsPath = path.join(home, ".config/opencode/AGENTS.md");
  fs.mkdirSync(path.dirname(instructionsPath), { recursive: true });
  fs.writeFileSync(instructionsPath, "# Keep this user rule.\n");
  install({ root: versionA, env, selected: ["opencode"] });
  const report = install({ root: versionB, env, mode: "update" });
  assert.equal(report.errors.length, 0);
  assert.ok(
    read(instructionsPath).includes(
      `Fullstack Agent Skills (managed by fb-agent-skills ${PACKAGE_METADATA.version})`,
    ),
  );
  assert.match(read(instructionsPath), /# Keep this user rule\./);
  assert.equal(
    JSON.parse(read(path.join(home, ".agent-skills/state.json")))
      .packageVersion,
    PACKAGE_METADATA.version,
  );
});

test("doctor reports a broken managed component without repairing it", () => {
  const { home, env } = makeEnvironment();
  install({ root: ROOT, env, selected: ["opencode"] });
  const commandPath = path.join(
    home,
    ".config/opencode/commands/agents-init.md",
  );
  fs.rmSync(commandPath);
  const report = doctor({ root: ROOT, env });
  assert.ok(report.errors.some((error) => error.includes("command adapter")));
  assert.equal(exists(commandPath), false);
});

test("uninstall removes only package-owned resources", () => {
  const { home, env } = makeEnvironment();
  const unrelatedSkill = path.join(home, ".agents/skills/my-skill/SKILL.md");
  const unrelatedCommand = path.join(
    home,
    ".config/opencode/commands/my-command.md",
  );
  const instructionsPath = path.join(home, ".config/opencode/AGENTS.md");
  fs.mkdirSync(path.dirname(unrelatedSkill), { recursive: true });
  fs.mkdirSync(path.dirname(unrelatedCommand), { recursive: true });
  fs.writeFileSync(unrelatedSkill, "# User skill\n");
  fs.writeFileSync(unrelatedCommand, "# User command\n");
  fs.writeFileSync(instructionsPath, "# User instructions\n");
  install({ root: ROOT, env, selected: ["opencode"] });
  const report = uninstall({ env });
  assert.equal(report.errors.length, 0);
  assert.ok(exists(unrelatedSkill));
  assert.ok(exists(unrelatedCommand));
  assert.equal(read(instructionsPath), "# User instructions\n");
  assert.equal(
    exists(path.join(home, ".agents/skills/using-agent-skills")),
    false,
  );
  assert.equal(exists(path.join(home, ".agent-skills/state.json")), false);
});

test("uninstall removes a global instruction file created solely by the package", () => {
  const { home, env } = makeEnvironment();
  install({ root: ROOT, env, selected: ["opencode"] });
  const instructionsPath = path.join(home, ".config/opencode/AGENTS.md");
  assert.ok(exists(instructionsPath));
  uninstall({ env });
  assert.equal(exists(instructionsPath), false);
});

test("corrupt managed markers stop update without overwriting the file", () => {
  const { home, env } = makeEnvironment();
  install({ root: ROOT, env, selected: ["opencode"] });
  const instructionsPath = path.join(home, ".config/opencode/AGENTS.md");
  const corrupt = "# User content\n<!-- vzwarbee-agent-skills:start -->\n";
  fs.writeFileSync(instructionsPath, corrupt);
  const report = install({ root: ROOT, env, mode: "update" });
  assert.ok(report.errors.some((error) => error.includes("markers")));
  assert.equal(read(instructionsPath), corrupt);
});

test("all supported adapters install shared skills and only their thin integration files", () => {
  const { home, env } = makeEnvironment();
  const selected = ["opencode", "codex", "claude", "cursor", "gemini"];
  const report = install({ root: ROOT, env, selected });
  assert.equal(report.errors.length, 0);
  for (const agent of selected) {
    const skillsRoot =
      agent === "opencode" ? ".agents/skills" : `.${agent}/skills`;
    assert.ok(
      exists(path.join(home, skillsRoot, "using-agent-skills/SKILL.md")),
      `${agent} shared skills missing`,
    );
    assert.ok(
      exists(path.join(home, skillsRoot, "mobile-acceptance/SKILL.md")),
      `${agent} mobile acceptance missing`,
    );
  }
  assert.ok(
    exists(path.join(home, ".config/opencode/commands/agents-init.md")),
  );
  assert.ok(exists(path.join(home, ".claude/commands/agents-init.md")));
  assert.ok(exists(path.join(home, ".gemini/commands/agents-init.toml")));
  assert.equal(exists(path.join(home, ".cursor/AGENTS.md")), false);
});

test("CLI help shows the public npx contract", () => {
  const help = usage();
  for (const command of ["install", "update", "doctor", "uninstall"]) {
    assert.match(
      help,
      new RegExp(`npx fb-agent-skills@latest ${command}`),
    );
  }
  assert.doesNotMatch(help, /@lecuong|lecuong-agent-skills/);
  assert.doesNotMatch(help, /@vzwarbee\/agent-skills/);
});

test("CLI shorthand defaults to a project install while explicit install remains global", () => {
  assert.deepEqual(parseArgs([]), {
    json: false,
    agent: null,
    command: "install",
    scope: "project",
    projectDir: null,
  });
  assert.equal(parseArgs(["install"]).scope, "global");
  assert.equal(parseArgs(["install", "--scope", "project"]).scope, "project");
  assert.equal(parseArgs(["--agent", "codex"]).scope, "project");
  assert.throws(() => parseArgs(["install", "--scope", "invalid"]), /scope/i);
  assert.throws(() => parseArgs(["install", "--scope", "global", "--project-dir", "."]), /project-dir/i);
});

test("project scope installs, checks, updates, and uninstalls only inside the selected project", () => {
  const { home, env } = makeEnvironment();
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "agent-skills-project-"));
  const report = install({ root: ROOT, env, selected: ["opencode"], scope: "project", projectDir: project });
  assert.equal(report.errors.length, 0);
  assert.equal(report.scope, "project");
  assert.ok(exists(path.join(project, ".agents/skills/using-agent-skills/SKILL.md")));
  assert.ok(exists(path.join(project, ".agent-skills/state.json")));
  const state = JSON.parse(read(path.join(project, ".agent-skills/state.json")));
  assert.equal(state.scope, "project");
  assert.equal(state.projectDir, project);
  assert.equal(exists(path.join(home, ".agents/skills")), false);
  assert.equal(doctor({ root: ROOT, env, scope: "project", projectDir: project }).errors.length, 0);
  assert.equal(install({ root: ROOT, env, mode: "update", scope: "project", projectDir: project }).errors.length, 0);
  assert.equal(uninstall({ env, scope: "project", projectDir: project }).errors.length, 0);
  assert.equal(exists(path.join(project, ".agent-skills/state.json")), false);
  assert.equal(exists(path.join(project, ".agents/skills/using-agent-skills")), false);
});

test("all adapters keep project installation files out of the user home", () => {
  const { home, env } = makeEnvironment();
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "agent-skills-project-"));
  const selected = ["opencode", "codex", "claude", "cursor", "gemini"];
  const report = install({ root: ROOT, env, selected, scope: "project", projectDir: project });
  assert.equal(report.errors.length, 0);
  for (const relative of [
    ".agents/skills/using-agent-skills/SKILL.md",
    ".claude/skills/using-agent-skills/SKILL.md",
    ".cursor/skills/using-agent-skills/SKILL.md",
    ".gemini/skills/using-agent-skills/SKILL.md",
    ".opencode/commands/agents-init.md",
    ".claude/commands/agents-init.md",
    ".gemini/commands/agents-init.toml",
  ]) assert.ok(exists(path.join(project, relative)), `${relative} missing`);
  assert.equal(exists(path.join(home, ".agents/skills")), false);
  assert.equal(exists(path.join(home, ".claude/skills")), false);
  assert.equal(exists(path.join(home, ".gemini/skills")), false);
});

test("project and global installation state remain isolated", () => {
  const { home, env } = makeEnvironment();
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "agent-skills-project-"));
  install({ root: ROOT, env, selected: ["codex"], scope: "global" });
  install({ root: ROOT, env, selected: ["opencode"], scope: "project", projectDir: project });
  uninstall({ env, scope: "project", projectDir: project });
  assert.ok(exists(path.join(home, ".codex/skills/using-agent-skills/SKILL.md")));
  assert.ok(exists(path.join(home, ".agent-skills/state.json")));
});

test("CLI report marks array-valued skill install and uninstall results as successful", () => {
  const installOutput = formatReport({
    command: "install",
    version: "1.0.0",
    agents: [
      {
        name: "opencode",
        components: {
          skills: { managed: ["agents-init"], skipped: [], errors: [] },
        },
      },
    ],
    warnings: [],
    errors: [],
  });
  assert.match(installOutput, /✓ skills/);
  const uninstallOutput = formatReport({
    command: "uninstall",
    agents: [
      {
        name: "opencode",
        components: { skills: { removed: ["agents-init"], warnings: [] } },
      },
    ],
    warnings: [],
    errors: [],
  });
  assert.match(uninstallOutput, /✓ skills/);
});

test("package metadata uses the public v1 identity and repository", () => {
  assert.equal(PACKAGE_METADATA.name, PACKAGE_NAME);
  assert.equal(
    PACKAGE_METADATA.repository.url,
    "git+https://github.com/vzwarbee/agent-skills.git",
  );
  assert.equal(
    PACKAGE_METADATA.homepage,
    "https://github.com/vzwarbee/agent-skills#readme",
  );
  assert.equal(
    PACKAGE_METADATA.bugs.url,
    "https://github.com/vzwarbee/agent-skills/issues",
  );
});

test("packed artifact contains the runtime, custom skills, and release assets and installs without the source checkout", () => {
  const temporary = fs.mkdtempSync(
    path.join(os.tmpdir(), "agent-skills-pack-"),
  );
  const npmEnv = npmChildEnvironment();
  const output = execFileSync(
    "npm",
    ["pack", "--json", "--pack-destination", temporary],
    {
      cwd: ROOT,
      encoding: "utf8",
      env: npmEnv,
    },
  );
  const metadata = JSON.parse(output)[0];
  assert.equal(metadata.name, PACKAGE_NAME);
  assert.ok(metadata.files.some((file) => file.path === "src/cli.js"));
  assert.ok(
    metadata.files.some(
      (file) =>
        file.path ===
        "skills/agents-init/scripts/detect-web-workspace.js",
    ),
  );
  for (const skill of [
    "agents-init",
    "main-engineering-workflow",
    "backend-planning",
    "ui-planning",
    "ui-design-system",
    "independent-testing",
    "browser-acceptance",
    "mobile-ui-engineering",
    "mobile-acceptance",
    "using-agent-skills",
  ]) {
    assert.ok(
      metadata.files.some((file) => file.path === `skills/${skill}/SKILL.md`),
      `${skill} missing from package`,
    );
  }
  for (const reference of [
    "skills/frontend-ui-engineering/references/accessibility-checklist.md",
    "skills/shipping-and-launch/references/definition-of-done.md",
    "skills/test-driven-development/references/testing-patterns.md",
  ]) {
    assert.ok(
      metadata.files.some((file) => file.path === reference),
      `${reference} missing from package`,
    );
  }
  for (const excluded of [
    "templates/opencode-global-AGENTS.md",
    ".codex-plugin/plugin.json",
    "CHANGELOG.md",
  ]) {
    assert.equal(
      metadata.files.some((file) => file.path === excluded),
      false,
      `${excluded} should not be published`,
    );
  }
  const installRoot = path.join(temporary, "consumer");
  fs.mkdirSync(installRoot);
  execFileSync(
    "npm",
    [
      "install",
      "--prefix",
      installRoot,
      "--no-save",
      "--ignore-scripts",
      path.join(temporary, metadata.filename),
    ],
    {
      encoding: "utf8",
      env: npmEnv,
    },
  );
  const { home, env } = makeEnvironment();
  const installedRoot = path.join(installRoot, "node_modules", "fb-agent-skills");
  const evidenceFixture = fs.mkdtempSync(
    path.join(os.tmpdir(), "agent-skills-evidence-"),
  );
  fs.writeFileSync(
    path.join(evidenceFixture, "package.json"),
    JSON.stringify({ dependencies: { next: "latest", react: "latest" } }),
  );
  fs.mkdirSync(path.join(evidenceFixture, "app"));
  const detectorPath = path.join(
    installedRoot,
    "skills/agents-init/scripts/detect-web-workspace.js",
  );
  const packedEvidence = JSON.parse(
    execFileSync(process.execPath, [detectorPath, evidenceFixture], {
      encoding: "utf8",
    }),
  );
  assert.deepEqual(
    packedEvidence.units[0].signals
      .filter((signal) => signal.kind === "framework")
      .map((signal) => signal.name),
    ["next", "react"],
  );
  const cliPath = path.join(installedRoot, "src", "cli.js");
  const result = execFileSync(
    process.execPath,
    [cliPath, "install", "--agent", "opencode", "--json"],
    { env, encoding: "utf8" },
  );
  assert.equal(JSON.parse(result).errors.length, 0);
  assert.ok(exists(path.join(home, ".agents/skills/agents-init/SKILL.md")));
  assert.ok(
    exists(
      path.join(
        home,
        ".agents/skills/shipping-and-launch/references/definition-of-done.md",
      ),
    ),
  );
  assert.equal(packageVersion(installedRoot), PACKAGE_METADATA.version);
  assert.match(
    read(path.join(home, ".config/opencode/AGENTS.md")),
    new RegExp(`${MANAGED_MARKER}:start`),
  );
  const health = execFileSync(process.execPath, [cliPath, "doctor", "--json"], {
    env,
    encoding: "utf8",
  });
  assert.equal(JSON.parse(health).errors.length, 0);
  const removal = execFileSync(
    process.execPath,
    [cliPath, "uninstall", "--json"],
    { env, encoding: "utf8" },
  );
  assert.equal(JSON.parse(removal).errors.length, 0);
  assert.equal(exists(path.join(home, ".agent-skills/state.json")), false);
  assert.equal(exists(path.join(home, ".agents/skills/agents-init")), false);
});
