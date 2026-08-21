'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathExists } = require('../core/filesystem');

function home(env) { return env.HOME || env.USERPROFILE || require('node:os').homedir(); }

function hasExecutable(command, env) {
  const extensions = process.platform === 'win32' ? (env.PATHEXT || '.EXE;.CMD;.BAT').split(';') : [''];
  for (const directory of (env.PATH || '').split(path.delimiter).filter(Boolean)) {
    for (const extension of extensions) {
      const candidate = path.join(directory, process.platform === 'win32' && !path.extname(command) ? `${command}${extension}` : command);
      try { if (fs.statSync(candidate).isFile()) return true; } catch (_) { /* continue */ }
    }
  }
  return false;
}

function createAdapter({ name, skillsPath, globalInstructionsPath, commandPath, commandFormat, skillsRelativePath, projectSkillsPath, projectInstructionsPath, projectCommandPath, evidence, executable }) {
  return {
    name,
    skillsPath,
    globalInstructionsPath,
    commandPath,
    commandFormat,
    skillsRelativePath,
    projectSkillsPath,
    projectInstructionsPath,
    projectCommandPath,
    detect(env) {
      const userHome = home(env);
      return evidence.some(relative => pathExists(path.join(userHome, relative))) || (executable ? hasExecutable(executable, env) : false);
    },
  };
}

const ADAPTERS = {
  opencode: createAdapter({ name: 'opencode', skillsPath: '.agents/skills', globalInstructionsPath: '.config/opencode/AGENTS.md', commandPath: '.config/opencode/commands/agents-init.md', skillsRelativePath: '~/.agents/skills', projectSkillsPath: '.agents/skills', projectInstructionsPath: 'AGENTS.md', projectCommandPath: '.opencode/commands/agents-init.md', evidence: ['.agents', '.config/opencode'], executable: 'opencode' }),
  codex: createAdapter({ name: 'codex', skillsPath: '.codex/skills', globalInstructionsPath: '.codex/AGENTS.md', commandPath: null, commandFormat: null, skillsRelativePath: '~/.codex/skills', projectSkillsPath: '.agents/skills', projectInstructionsPath: 'AGENTS.md', projectCommandPath: null, evidence: ['.codex'], executable: 'codex' }),
  claude: createAdapter({ name: 'claude', skillsPath: '.claude/skills', globalInstructionsPath: '.claude/CLAUDE.md', commandPath: '.claude/commands/agents-init.md', skillsRelativePath: '~/.claude/skills', projectSkillsPath: '.claude/skills', projectInstructionsPath: 'CLAUDE.md', projectCommandPath: '.claude/commands/agents-init.md', evidence: ['.claude'], executable: 'claude' }),
  cursor: createAdapter({ name: 'cursor', skillsPath: '.cursor/skills', globalInstructionsPath: null, commandPath: null, commandFormat: null, skillsRelativePath: '~/.cursor/skills', projectSkillsPath: '.cursor/skills', projectInstructionsPath: null, projectCommandPath: null, evidence: ['.cursor'], executable: 'cursor' }),
  gemini: createAdapter({ name: 'gemini', skillsPath: '.gemini/skills', globalInstructionsPath: '.gemini/GEMINI.md', commandPath: '.gemini/commands/agents-init.toml', commandFormat: 'toml', skillsRelativePath: '~/.gemini/skills', projectSkillsPath: '.gemini/skills', projectInstructionsPath: 'GEMINI.md', projectCommandPath: '.gemini/commands/agents-init.toml', evidence: ['.gemini'], executable: 'gemini' }),
};

function getAdapter(name) {
  if (!ADAPTERS[name]) throw new Error(`Unsupported agent: ${name}`);
  return ADAPTERS[name];
}

module.exports = { ADAPTERS, getAdapter };
