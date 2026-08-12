'use strict';

const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const { ADAPTERS, getAdapter } = require('./adapters');
const { readState, writeState, statePath } = require('./core/state');
const { mergeManagedBlock, removeManagedBlock, hasManagedBlock } = require('./core/managed-block');
const { copyDirectory, ensureDirectory, readJson, safeRemove, writeTextAtomic, pathExists } = require('./core/filesystem');

const PACKAGE_NAME = '@vzwarbee/agent-skills';
const STATE_SCHEMA_VERSION = 1;
const SKILLS_MANIFEST = '.agent-skills-manifest.json';
const COMMAND_MARKER = 'vzwarbee-agent-skills:command';

function packageRoot() {
  return path.resolve(__dirname, '..');
}

function packageVersion(root = packageRoot()) {
  return readJson(path.join(root, 'package.json')).version;
}

function homeDirectory(env = process.env) {
  return env.HOME || env.USERPROFILE || os.homedir();
}

function stateDirectory(env = process.env) {
  return env.AGENT_SKILLS_STATE_DIR || path.join(homeDirectory(env), '.agent-skills');
}

function absoluteUserPath(relativePath, env) {
  return path.join(homeDirectory(env), relativePath);
}

function skillNames(root) {
  return fs.readdirSync(path.join(root, 'skills'), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
}

function parseAgents(value) {
  if (!value) return null;
  const names = value.split(',').map(name => name.trim().toLowerCase()).filter(Boolean);
  return [...new Set(names)];
}

function validateAgentNames(names) {
  const unknown = names.filter(name => !ADAPTERS[name]);
  if (unknown.length) {
    throw new Error(`Unsupported agent(s): ${unknown.join(', ')}. Supported agents: ${Object.keys(ADAPTERS).join(', ')}.`);
  }
}

function installedManifest(skillsPath) {
  const manifestPath = path.join(skillsPath, SKILLS_MANIFEST);
  if (!pathExists(manifestPath)) return { path: manifestPath, names: [] };
  const manifest = readJson(manifestPath);
  if (manifest.packageName !== PACKAGE_NAME || manifest.schemaVersion !== STATE_SCHEMA_VERSION) {
    throw new Error(`Unsupported skills manifest at ${manifestPath}`);
  }
  return { path: manifestPath, names: Array.isArray(manifest.skills) ? manifest.skills : [] };
}

function writeSkillsManifest(skillsPath, names, version) {
  writeTextAtomic(path.join(skillsPath, SKILLS_MANIFEST), JSON.stringify({
    schemaVersion: STATE_SCHEMA_VERSION,
    packageName: PACKAGE_NAME,
    packageVersion: version,
    skills: [...new Set(names)].sort(),
  }, null, 2) + '\n');
}

function sourceSkillPath(root, name) {
  return path.join(root, 'skills', name);
}

function destinationIsManaged(manifestNames, name) {
  return manifestNames.includes(name);
}

function syncSkills({ root, skillsPath, version, mode, previousNames = [] }) {
  ensureDirectory(skillsPath);
  const manifest = installedManifest(skillsPath);
  const managedBefore = new Set([...manifest.names, ...previousNames]);
  const names = mode === 'install' ? skillNames(root) : [...previousNames].sort();
  const managed = new Set(managedBefore);
  const skipped = [];
  const errors = [];

  for (const name of names) {
    const source = sourceSkillPath(root, name);
    const destination = path.join(skillsPath, name);
    const ownsDestination = managed.has(name);
    try {
      if (!ownsDestination && pathExists(destination)) {
        skipped.push(name);
        continue;
      }
      if (!pathExists(source)) {
        throw new Error(`Package skill is missing: ${source}`);
      }
      copyDirectory(source, destination);
      managed.add(name);
    } catch (error) {
      errors.push(`${name}: ${error.message}`);
    }
  }

  if (managed.size || pathExists(manifest.path)) writeSkillsManifest(skillsPath, [...managed], version);
  return { managed: [...managed].sort(), skipped, errors, manifestPath: manifest.path };
}

function removeManagedSkills({ skillsPath, names }) {
  if (!pathExists(skillsPath)) return { removed: [], warnings: [] };
  const manifest = installedManifest(skillsPath);
  const owned = new Set(manifest.names);
  const removed = [];
  const warnings = [];
  for (const name of names) {
    if (!owned.has(name)) {
      warnings.push(`Skill ${name} is not recorded as package-managed; preserved.`);
      continue;
    }
    const destination = path.join(skillsPath, name);
    if (pathExists(destination)) {
      safeRemove(destination, skillsPath);
      removed.push(name);
    }
    owned.delete(name);
  }
  if (owned.size) writeSkillsManifest(skillsPath, [...owned], manifest.version || 'unknown');
  else if (pathExists(manifest.path)) safeRemove(manifest.path, skillsPath);
  return { removed, warnings };
}

function managedInstructions(adapter, version) {
  return [
    `# Agent Skills (managed by ${PACKAGE_NAME} ${version})`,
    '',
    'Use the installed skills as the shared source of truth for engineering workflows.',
    'Route incoming work through `using-agent-skills` and load only the minimum sufficient skills.',
    'Use `agents-init` when initializing or refreshing the agent workflow context.',
  ].join('\n');
}

function commandContent(adapter, version) {
  if (adapter.commandFormat === 'toml') {
    return `# ${COMMAND_MARKER}\ndescription = "Initialize Agent Skills context"\nprompt = """Read and follow the installed agents-init skill from ${adapter.skillsRelativePath}/agents-init/SKILL.md. Keep this command as a thin adapter; do not duplicate the workflow."""\n`;
  }
  return `<!-- ${COMMAND_MARKER} -->\n---\ndescription: Initialize Agent Skills context\n---\n\nRead and follow the installed \`agents-init\` skill at ${adapter.skillsRelativePath}/agents-init/SKILL.md. Keep this command as a thin adapter; do not duplicate the workflow.\n`;
}

function fileContainsMarker(filePath, marker = COMMAND_MARKER) {
  return pathExists(filePath) && fs.readFileSync(filePath, 'utf8').includes(marker);
}

function syncCommand({ adapter, env, version, mode, previouslyManaged }) {
  if (!adapter.commandPath) return { managed: false, skipped: false };
  const destination = absoluteUserPath(adapter.commandPath, env);
  const shouldManage = mode === 'install' ? !pathExists(destination) || previouslyManaged : previouslyManaged;
  if (!shouldManage && pathExists(destination)) return { managed: false, skipped: true, path: destination };
  if (pathExists(destination) && !fileContainsMarker(destination)) {
    return { managed: false, skipped: true, conflict: true, path: destination };
  }
  ensureDirectory(path.dirname(destination));
  writeTextAtomic(destination, commandContent(adapter, version));
  return { managed: true, skipped: false, path: destination };
}

function removeCommand({ adapter, env, previouslyManaged }) {
  if (!adapter.commandPath || !previouslyManaged) return { removed: false };
  const destination = absoluteUserPath(adapter.commandPath, env);
  if (!pathExists(destination)) return { removed: false, path: destination };
  if (!fileContainsMarker(destination)) return { removed: false, warning: `Command adapter was changed or is not package-owned: ${destination}` };
  safeRemove(destination, path.dirname(destination));
  return { removed: true, path: destination };
}

function syncGlobalInstructions({ adapter, env, version, mode, previouslyManaged }) {
  if (!adapter.globalInstructionsPath) return { managed: false, skipped: false };
  const destination = absoluteUserPath(adapter.globalInstructionsPath, env);
  const exists = pathExists(destination);
  if (mode === 'update' && !previouslyManaged) return { managed: false, skipped: true, path: destination };
  const current = exists ? fs.readFileSync(destination, 'utf8') : '';
  let next;
  try {
    next = mergeManagedBlock(current, managedInstructions(adapter, version));
  } catch (error) {
    return { managed: false, skipped: false, error: error.message, path: destination };
  }
  ensureDirectory(path.dirname(destination));
  writeTextAtomic(destination, next);
  return { managed: true, created: !exists, skipped: false, path: destination };
}

function removeGlobalInstructions({ adapter, env, previouslyManaged, created }) {
  if (!adapter.globalInstructionsPath || !previouslyManaged) return { removed: false };
  const destination = absoluteUserPath(adapter.globalInstructionsPath, env);
  if (!pathExists(destination)) return { removed: false, path: destination };
  const current = fs.readFileSync(destination, 'utf8');
  try {
    const next = removeManagedBlock(current);
    if (created && next.trim() === '') {
      safeRemove(destination, path.dirname(destination));
      return { removed: next !== current, fileRemoved: true, path: destination };
    }
    if (next !== current) writeTextAtomic(destination, next);
    return { removed: next !== current, fileRemoved: false, path: destination };
  } catch (error) {
    return { removed: false, error: error.message, path: destination };
  }
}

function baseAgentState(adapter, env) {
  return {
    enabled: true,
    skills: { path: absoluteUserPath(adapter.skillsPath, env), names: [] },
    command: adapter.commandPath ? { path: absoluteUserPath(adapter.commandPath, env), managed: false } : null,
    globalInstructions: adapter.globalInstructionsPath ? { path: absoluteUserPath(adapter.globalInstructionsPath, env), managed: false } : null,
  };
}

function selectAgents({ selected, env }) {
  if (selected) {
    validateAgentNames(selected);
    return selected;
  }
  return detectAgents(env);
}

function detectAgents(env = process.env) {
  return Object.values(ADAPTERS).filter(adapter => adapter.detect(env)).map(adapter => adapter.name);
}

function install({ root = packageRoot(), env = process.env, selected = null, mode = 'install' }) {
  const version = packageVersion(root);
  const existingState = readState(stateDirectory(env));
  if (mode === 'update' && !existingState) {
    return {
      command: mode,
      version,
      detectedAgents: detectAgents(env),
      selectedAgents: [],
      agents: [],
      errors: [`No installation state found at ${statePath(stateDirectory(env))}. Run install first.`],
      warnings: [],
      statePath: statePath(stateDirectory(env)),
    };
  }
  const names = mode === 'update'
    ? Object.keys(existingState?.agents || {})
    : selectAgents({ selected, env });
  const state = existingState || {
    schemaVersion: STATE_SCHEMA_VERSION,
    packageName: PACKAGE_NAME,
    packageVersion: version,
    installedAt: new Date().toISOString(),
    agents: {},
  };
  const report = { command: mode, version, detectedAgents: detectAgents(env), selectedAgents: names, agents: [], errors: [], warnings: [] };
  for (const name of names) {
    const adapter = getAdapter(name);
    const previous = state.agents[name];
    const agentReport = { name, components: {} };
    const skills = syncSkills({
      root,
      skillsPath: absoluteUserPath(adapter.skillsPath, env),
      version,
      mode,
      previousNames: previous?.skills?.names || [],
    });
    agentReport.components.skills = skills;
    report.warnings.push(...skills.skipped.map(skill => `${name}: existing skill preserved: ${skill}`));
    report.errors.push(...skills.errors.map(error => `${name}: ${error}`));
    const command = syncCommand({ adapter, env, version, mode, previouslyManaged: previous?.command?.managed === true });
    agentReport.components.command = command;
    if (command.conflict) report.warnings.push(`${name}: existing command preserved: ${command.path}`);
    const global = syncGlobalInstructions({ adapter, env, version, mode, previouslyManaged: previous?.globalInstructions?.managed === true || mode === 'install' });
    agentReport.components.globalInstructions = global;
    if (global.error) report.errors.push(`${name}: ${global.error}`);
    state.agents[name] = {
      ...(previous || baseAgentState(adapter, env)),
      enabled: true,
      skills: { path: absoluteUserPath(adapter.skillsPath, env), names: skills.managed },
      command: adapter.commandPath ? { path: absoluteUserPath(adapter.commandPath, env), managed: command.managed || previous?.command?.managed === true } : null,
      globalInstructions: adapter.globalInstructionsPath ? {
        path: absoluteUserPath(adapter.globalInstructionsPath, env),
        managed: global.managed || previous?.globalInstructions?.managed === true,
        created: global.created || previous?.globalInstructions?.created === true,
      } : null,
    };
    report.agents.push(agentReport);
  }
  if (!names.length) report.warnings.push('No supported coding agents detected or selected. Use --agent to select one explicitly.');
  state.packageVersion = version;
  state.updatedAt = new Date().toISOString();
  state.schemaVersion = STATE_SCHEMA_VERSION;
  state.packageName = PACKAGE_NAME;
  writeState(stateDirectory(env), state);
  report.statePath = statePath(stateDirectory(env));
  return report;
}

function doctor({ root = packageRoot(), env = process.env } = {}) {
  const version = packageVersion(root);
  const stored = readState(stateDirectory(env));
  const report = { command: 'doctor', version, statePath: statePath(stateDirectory(env)), agents: [], errors: [], warnings: [] };
  if (!stored) {
    report.errors.push(`No installation state found at ${report.statePath}`);
    return report;
  }
  if (stored.schemaVersion !== STATE_SCHEMA_VERSION || stored.packageName !== PACKAGE_NAME) {
    report.errors.push(`Unsupported installation state at ${report.statePath}`);
    return report;
  }
  if (stored.packageVersion !== version) report.warnings.push(`Installed package version is ${stored.packageVersion}; current package is ${version}. Run update.`);
  for (const [name, agentState] of Object.entries(stored.agents || {})) {
    const adapter = getAdapter(name);
    const result = { name, components: {} };
    const skillsPath = agentState.skills?.path || absoluteUserPath(adapter.skillsPath, env);
    let manifest;
    try { manifest = installedManifest(skillsPath); } catch (error) { report.errors.push(`${name}: ${error.message}`); manifest = { names: [] }; }
    const missingSkills = (agentState.skills?.names || []).filter(skill => !pathExists(path.join(skillsPath, skill, 'SKILL.md')) || !manifest.names.includes(skill));
    result.components.skills = { path: skillsPath, ok: missingSkills.length === 0, missing: missingSkills };
    if (missingSkills.length) report.errors.push(`${name}: missing managed skills: ${missingSkills.join(', ')}`);
    if (agentState.command?.managed) {
      const ok = pathExists(agentState.command.path) && fileContainsMarker(agentState.command.path);
      result.components.command = { path: agentState.command.path, ok };
      if (!ok) report.errors.push(`${name}: missing or invalid command adapter: ${agentState.command.path}`);
    }
    if (agentState.globalInstructions?.managed) {
      let ok = false;
      try {
        ok = pathExists(agentState.globalInstructions.path) && hasManagedBlock(fs.readFileSync(agentState.globalInstructions.path, 'utf8'));
      } catch (error) {
        report.errors.push(`${name}: invalid managed instructions: ${error.message}`);
      }
      result.components.globalInstructions = { path: agentState.globalInstructions.path, ok };
      if (!ok) report.errors.push(`${name}: missing or invalid managed instructions: ${agentState.globalInstructions.path}`);
    }
    report.agents.push(result);
  }
  return report;
}

function uninstall({ env = process.env } = {}) {
  const stored = readState(stateDirectory(env));
  const report = { command: 'uninstall', agents: [], errors: [], warnings: [], statePath: statePath(stateDirectory(env)) };
  if (!stored) {
    report.warnings.push(`No installation state found at ${report.statePath}`);
    return report;
  }
  for (const [name, agentState] of Object.entries(stored.agents || {})) {
    const adapter = getAdapter(name);
    const agentReport = { name, components: {} };
    try {
      agentReport.components.skills = removeManagedSkills({ skillsPath: agentState.skills.path, names: agentState.skills.names || [] });
      const command = removeCommand({ adapter, env, previouslyManaged: agentState.command?.managed === true });
      agentReport.components.command = command;
      if (command.warning) report.warnings.push(`${name}: ${command.warning}`);
      const global = removeGlobalInstructions({
        adapter,
        env,
        previouslyManaged: agentState.globalInstructions?.managed === true,
        created: agentState.globalInstructions?.created === true,
      });
      agentReport.components.globalInstructions = global;
      if (global.error) report.errors.push(`${name}: ${global.error}`);
    } catch (error) {
      report.errors.push(`${name}: ${error.message}`);
    }
    report.agents.push(agentReport);
  }
  if (!report.errors.length) safeRemove(statePath(stateDirectory(env)), stateDirectory(env));
  return report;
}

module.exports = {
  ADAPTERS,
  PACKAGE_NAME,
  packageRoot,
  packageVersion,
  stateDirectory,
  install,
  doctor,
  uninstall,
  selectAgents,
  detectAgents,
  parseAgents,
};
