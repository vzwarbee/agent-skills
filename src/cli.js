#!/usr/bin/env node
'use strict';

const { install, doctor, uninstall, parseAgents } = require('./index');

function usage() {
  return `Agent Skills distribution CLI\n\nUsage: agent-skills [install|update|doctor|uninstall] [--agent <name,...>] [--scope <project|global>] [--project-dir <path>] [--json]\n\nQuick project install:\n  npx @vzwarbee/agent-skills@latest\n  npx @vzwarbee/agent-skills@latest --agent codex,gemini\n\nPublic commands:\n  npx @vzwarbee/agent-skills@latest install\n  npx @vzwarbee/agent-skills@latest update --scope project\n  npx @vzwarbee/agent-skills@latest doctor --scope project\n  npx @vzwarbee/agent-skills@latest uninstall --scope project\n\nCompatibility: explicit install without --scope remains global in v1.\nSupported agents: opencode, codex, claude, cursor, gemini\n`;
}

function parseArgs(argv) {
  const hasExplicitCommand = argv.some(value => ['install', 'update', 'doctor', 'uninstall', 'help'].includes(value));
  const options = { json: false, agent: null, command: null, scope: null, projectDir: null };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (!options.command && !value.startsWith('-')) { options.command = value; continue; }
    if (value === '--json') { options.json = true; continue; }
    if (value === '--scope') {
      options.scope = argv[++index];
      if (!['project', 'global'].includes(options.scope)) throw new Error('--scope requires project or global.');
      continue;
    }
    if (value === '--project-dir') {
      options.projectDir = argv[++index];
      if (!options.projectDir) throw new Error('--project-dir requires a path.');
      continue;
    }
    if (value === '--agent' || value === '--agents') {
      options.agent = argv[++index];
      if (!options.agent) throw new Error(`${value} requires a value.`);
      continue;
    }
    if (value === '--help' || value === '-h') { options.command = 'help'; continue; }
    throw new Error(`Unknown option: ${value}`);
  }
  if (!options.command) options.command = 'install';
  if (!options.scope) options.scope = hasExplicitCommand ? 'global' : 'project';
  if (options.projectDir && options.scope !== 'project') throw new Error('--project-dir requires --scope project.');
  return options;
}

function formatReport(report) {
  const lines = [`Agent Skills ${report.command}`];
  if (report.version) lines.push(`Version: ${report.version}`);
  for (const agent of report.agents || []) {
    lines.push(`\n${agent.name}`);
    for (const [component, result] of Object.entries(agent.components || {})) {
      const ok = result.ok === true
        || result.managed === true
        || Array.isArray(result.managed) && !result.errors?.length
        || result.removed === true
        || Array.isArray(result.removed) && !result.error
        || result.removed === false && !result.error;
      const skipped = result.skipped === true || result.managed === false && !result.path && !result.error;
      lines.push(`  ${ok ? '✓' : skipped ? '-' : '✗'} ${component}${result.path ? ` (${result.path})` : ''}`);
      if (result.missing?.length) lines.push(`    missing: ${result.missing.join(', ')}`);
    }
  }
  for (const warning of report.warnings || []) lines.push(`! ${warning}`);
  for (const error of report.errors || []) lines.push(`✗ ${error}`);
  const status = report.errors?.length ? 'FAIL' : report.warnings?.length ? 'PASS WITH WARNINGS' : 'PASS';
  lines.push(`\nOverall: ${status}`);
  return lines.join('\n');
}

function run(argv = process.argv.slice(2), io = console) {
  try {
    const options = parseArgs(argv);
    if (!options.command || options.command === 'help') { io.log(usage()); return 0; }
    const selected = parseAgents(options.agent);
    const args = { selected, scope: options.scope, projectDir: options.projectDir };
    const report = options.command === 'install' ? install(args)
      : options.command === 'update' ? install({ ...args, mode: 'update' })
      : options.command === 'doctor' ? doctor(args)
      : options.command === 'uninstall' ? uninstall(args)
      : null;
    if (!report) throw new Error(`Unknown command: ${options.command}`);
    io.log(options.json ? JSON.stringify(report, null, 2) : formatReport(report));
    return report.errors?.length ? 1 : 0;
  } catch (error) {
    io.error(`✗ ${error.message}`);
    return 1;
  }
}

if (require.main === module) process.exitCode = run();

module.exports = { run, parseArgs, formatReport, usage };
