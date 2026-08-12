'use strict';

const fs = require('node:fs');
const path = require('node:path');

function pathExists(target) {
  try { fs.lstatSync(target); return true; } catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

function ensureDirectory(target) {
  fs.mkdirSync(target, { recursive: true });
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeTextAtomic(target, content) {
  ensureDirectory(path.dirname(target));
  const temporary = `${target}.tmp-${process.pid}-${Date.now()}`;
  try {
    fs.writeFileSync(temporary, content, { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(temporary, target);
  } finally {
    if (pathExists(temporary)) fs.rmSync(temporary, { force: true });
  }
}

function copyDirectory(source, destination) {
  const stat = fs.lstatSync(source);
  if (!stat.isDirectory()) throw new Error(`Expected directory: ${source}`);
  if (pathExists(destination)) fs.rmSync(destination, { recursive: true, force: true });
  ensureDirectory(destination);
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Refusing to copy symlink: ${from}`);
    if (entry.isDirectory()) copyDirectory(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
    else throw new Error(`Unsupported package resource: ${from}`);
  }
}

function safeRemove(target, allowedRoot) {
  const resolvedTarget = path.resolve(target);
  const resolvedRoot = path.resolve(allowedRoot);
  if (resolvedTarget !== resolvedRoot && !resolvedTarget.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Refusing to remove path outside managed root: ${target}`);
  }
  if (pathExists(resolvedTarget)) fs.rmSync(resolvedTarget, { recursive: true, force: true });
}

module.exports = { pathExists, ensureDirectory, readJson, writeTextAtomic, copyDirectory, safeRemove };
