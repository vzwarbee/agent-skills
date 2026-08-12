'use strict';

const START = '<!-- vzwarbee-agent-skills:start -->';
const END = '<!-- vzwarbee-agent-skills:end -->';

class ManagedBlockError extends Error {}

function markerIndexes(lines, marker) {
  return lines.reduce((indexes, line, index) => {
    if (line.trim() === marker) indexes.push(index);
    return indexes;
  }, []);
}

function locate(content) {
  const lines = content.split(/\r?\n/);
  const starts = markerIndexes(lines, START);
  const ends = markerIndexes(lines, END);
  if (!starts.length && !ends.length) return { lines, start: -1, end: -1 };
  if (starts.length !== 1 || ends.length !== 1 || starts[0] >= ends[0]) {
    throw new ManagedBlockError('Managed instruction markers are missing, duplicated, or out of order; file was not changed.');
  }
  return { lines, start: starts[0], end: ends[0] };
}

function render(payload) {
  return [START, payload.trimEnd(), END].join('\n');
}

function preserveEnding(original, lines) {
  // Splitting with `String#split` retains a trailing empty line, so joining
  // the lines already preserves whether the original content ended in a
  // newline. Avoid appending a second newline during block removal.
  return lines.join('\n');
}

function mergeManagedBlock(content, payload) {
  const located = locate(content);
  const block = render(payload).split('\n');
  if (located.start === -1) {
    const prefix = content.length && !content.endsWith('\n') ? `${content}\n` : content;
    return `${prefix}${block.join('\n')}\n`;
  }
  const next = [...located.lines.slice(0, located.start), ...block, ...located.lines.slice(located.end + 1)];
  return preserveEnding(content, next);
}

function removeManagedBlock(content) {
  const located = locate(content);
  if (located.start === -1) return content;
  const next = [...located.lines.slice(0, located.start), ...located.lines.slice(located.end + 1)];
  return preserveEnding(content, next).replace(/\n{3,}/g, '\n\n');
}

function hasManagedBlock(content) {
  const located = locate(content);
  return located.start !== -1;
}

module.exports = { START, END, ManagedBlockError, mergeManagedBlock, removeManagedBlock, hasManagedBlock };
