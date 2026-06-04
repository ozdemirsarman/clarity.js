/**
 * Scaffolder — turns a resolved options object into a project on disk.
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { buildFiles } = require('./templates');

/**
 * Write a generated project to `targetDir`.
 * @returns {{ written: string[], dir: string }}
 */
function scaffold(targetDir, options) {
  const files = buildFiles(options);
  const written = [];

  fs.mkdirSync(targetDir, { recursive: true });

  for (const [rel, contents] of Object.entries(files)) {
    const dest = path.join(targetDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, contents, 'utf8');
    written.push(rel);
  }

  return { written: written.sort(), dir: targetDir };
}

/** True if a directory exists and contains entries. */
function isNonEmptyDir(dir) {
  try {
    return fs.statSync(dir).isDirectory() && fs.readdirSync(dir).length > 0;
  } catch {
    return false;
  }
}

module.exports = { scaffold, isNonEmptyDir };
