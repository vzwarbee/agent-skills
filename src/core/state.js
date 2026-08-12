'use strict';

const path = require('node:path');
const { pathExists, readJson, writeTextAtomic, ensureDirectory } = require('./filesystem');

function statePath(directory) { return path.join(directory, 'state.json'); }

function readState(directory) {
  const filePath = statePath(directory);
  return pathExists(filePath) ? readJson(filePath) : null;
}

function writeState(directory, state) {
  ensureDirectory(directory);
  writeTextAtomic(statePath(directory), JSON.stringify(state, null, 2) + '\n');
}

module.exports = { statePath, readState, writeState };
