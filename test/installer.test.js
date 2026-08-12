'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..');
const { install, doctor, uninstall, packageVersion } = require('../src');

function makeEnvironment() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-home-'));
  return {
    home,
    env: {
      ...process.env,
      HOME: home,
      USERPROFILE: home,
      AGENT_SKILLS_STATE_DIR: path.join(home, '.agent-skills'),
      PATH: '',
    },
  };
}

function read(filePath) { return fs.readFileSync(filePath, 'utf8'); }
function exists(filePath) { return fs.existsSync(filePath); }
function opencodePath(home, relative) { return path.join(home, relative); }

function packageFixture(version) {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-package-'));
  fs.cpSync(path.join(ROOT, 'skills'), path.join(fixture, 'skills'), { recursive: true });
  fs.writeFileSync(path.join(fixture, 'package.json'), JSON.stringify({ name: '@lecuong/agent-skills', version }));
  return fixture;
}

test('install creates shared skills, thin adapter, managed instructions, state, and a healthy doctor result', () => {
  const { home, env } = makeEnvironment();
  const report = install({ root: ROOT, env, selected: ['opencode'] });
  assert.equal(report.errors.length, 0);
  assert.ok(exists(opencodePath(home, '.agents/skills/using-agent-skills/SKILL.md')));
  assert.ok(exists(opencodePath(home, '.agents/skills/agents-init/SKILL.md')));
  assert.ok(exists(opencodePath(home, '.config/opencode/commands/agents-init.md')));
  assert.match(read(opencodePath(home, '.config/opencode/AGENTS.md')), /lecuong-agent-skills:start/);
  assert.ok(exists(path.join(home, '.agent-skills/state.json')));
  const health = doctor({ root: ROOT, env });
  assert.equal(health.errors.length, 0);
});

test('install preserves existing user instructions and repeated install is idempotent', () => {
  const { home, env } = makeEnvironment();
  const instructions = '# My personal rules\n\nNever modify this.\n';
  const instructionsPath = opencodePath(home, '.config/opencode/AGENTS.md');
  fs.mkdirSync(path.dirname(instructionsPath), { recursive: true });
  fs.writeFileSync(instructionsPath, instructions);
  install({ root: ROOT, env, selected: ['opencode'] });
  install({ root: ROOT, env, selected: ['opencode'] });
  const content = read(instructionsPath);
  assert.equal((content.match(/lecuong-agent-skills:start/g) || []).length, 1);
  assert.equal((content.match(/lecuong-agent-skills:end/g) || []).length, 1);
  assert.match(content, /# My personal rules\n\nNever modify this\./);
  const restored = content.replace(/<!-- lecuong-agent-skills:start -->[\s\S]*?<!-- lecuong-agent-skills:end -->\n?/, '');
  assert.equal(restored, instructions);
});

test('update changes only previously selected agents', () => {
  const { home, env } = makeEnvironment();
  install({ root: ROOT, env, selected: ['opencode', 'codex'] });
  fs.mkdirSync(path.join(home, '.gemini'), { recursive: true });
  const report = install({ root: ROOT, env, mode: 'update' });
  assert.deepEqual(report.agents.map(agent => agent.name).sort(), ['codex', 'opencode']);
  assert.equal(exists(path.join(home, '.gemini/skills')), false);
  assert.ok(exists(path.join(home, '.codex/skills/agents-init/SKILL.md')));
});

test('update refreshes the managed prompt and state version while preserving user text', () => {
  const { home, env } = makeEnvironment();
  const versionA = packageFixture('1.0.0');
  const versionB = packageFixture('1.0.1');
  const instructionsPath = path.join(home, '.config/opencode/AGENTS.md');
  fs.mkdirSync(path.dirname(instructionsPath), { recursive: true });
  fs.writeFileSync(instructionsPath, '# Keep this user rule.\n');
  install({ root: versionA, env, selected: ['opencode'] });
  const report = install({ root: versionB, env, mode: 'update' });
  assert.equal(report.errors.length, 0);
  assert.match(read(instructionsPath), /Agent Skills \(managed by @lecuong\/agent-skills 1\.0\.1\)/);
  assert.match(read(instructionsPath), /# Keep this user rule\./);
  assert.equal(JSON.parse(read(path.join(home, '.agent-skills/state.json'))).packageVersion, '1.0.1');
});

test('doctor reports a broken managed component without repairing it', () => {
  const { home, env } = makeEnvironment();
  install({ root: ROOT, env, selected: ['opencode'] });
  const commandPath = path.join(home, '.config/opencode/commands/agents-init.md');
  fs.rmSync(commandPath);
  const report = doctor({ root: ROOT, env });
  assert.ok(report.errors.some(error => error.includes('command adapter')));
  assert.equal(exists(commandPath), false);
});

test('uninstall removes only package-owned resources', () => {
  const { home, env } = makeEnvironment();
  const unrelatedSkill = path.join(home, '.agents/skills/my-skill/SKILL.md');
  const unrelatedCommand = path.join(home, '.config/opencode/commands/my-command.md');
  const instructionsPath = path.join(home, '.config/opencode/AGENTS.md');
  fs.mkdirSync(path.dirname(unrelatedSkill), { recursive: true });
  fs.mkdirSync(path.dirname(unrelatedCommand), { recursive: true });
  fs.writeFileSync(unrelatedSkill, '# User skill\n');
  fs.writeFileSync(unrelatedCommand, '# User command\n');
  fs.writeFileSync(instructionsPath, '# User instructions\n');
  install({ root: ROOT, env, selected: ['opencode'] });
  const report = uninstall({ env });
  assert.equal(report.errors.length, 0);
  assert.ok(exists(unrelatedSkill));
  assert.ok(exists(unrelatedCommand));
  assert.equal(read(instructionsPath), '# User instructions\n');
  assert.equal(exists(path.join(home, '.agents/skills/using-agent-skills')), false);
  assert.equal(exists(path.join(home, '.agent-skills/state.json')), false);
});

test('uninstall removes a global instruction file created solely by the package', () => {
  const { home, env } = makeEnvironment();
  install({ root: ROOT, env, selected: ['opencode'] });
  const instructionsPath = path.join(home, '.config/opencode/AGENTS.md');
  assert.ok(exists(instructionsPath));
  uninstall({ env });
  assert.equal(exists(instructionsPath), false);
});

test('corrupt managed markers stop update without overwriting the file', () => {
  const { home, env } = makeEnvironment();
  install({ root: ROOT, env, selected: ['opencode'] });
  const instructionsPath = path.join(home, '.config/opencode/AGENTS.md');
  const corrupt = '# User content\n<!-- lecuong-agent-skills:start -->\n';
  fs.writeFileSync(instructionsPath, corrupt);
  const report = install({ root: ROOT, env, mode: 'update' });
  assert.ok(report.errors.some(error => error.includes('markers')));
  assert.equal(read(instructionsPath), corrupt);
});

test('packed artifact contains the runtime and installs without the source checkout', () => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-pack-'));
  const output = execFileSync('npm', ['pack', '--json', '--pack-destination', temporary], { cwd: ROOT, encoding: 'utf8' });
  const metadata = JSON.parse(output)[0];
  assert.equal(metadata.name, '@lecuong/agent-skills');
  assert.ok(metadata.files.some(file => file.path === 'src/cli.js'));
  assert.ok(metadata.files.some(file => file.path === 'skills/agents-init/SKILL.md'));
  const installRoot = path.join(temporary, 'consumer');
  fs.mkdirSync(installRoot);
  execFileSync('npm', ['install', '--prefix', installRoot, '--no-save', '--ignore-scripts', path.join(temporary, metadata.filename)], { encoding: 'utf8' });
  const { home, env } = makeEnvironment();
  const cliPath = path.join(installRoot, 'node_modules', '@lecuong', 'agent-skills', 'src', 'cli.js');
  const result = execFileSync(process.execPath, [cliPath, 'install', '--agent', 'opencode', '--json'], { env, encoding: 'utf8' });
  assert.equal(JSON.parse(result).errors.length, 0);
  assert.ok(exists(path.join(home, '.agents/skills/agents-init/SKILL.md')));
  assert.equal(packageVersion(path.join(installRoot, 'node_modules', '@lecuong', 'agent-skills')), '1.0.0');
});
