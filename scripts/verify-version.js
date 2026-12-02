'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

function fail(message) {
  console.error(`version check failed: ${message}`);
  process.exit(1);
}

function readVersion(file) {
  const relative = path.relative(root, file);
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    fail(`cannot read ${relative}: ${err.message}`);
  }
  if (typeof parsed.version !== 'string' || parsed.version === '') {
    fail(`${relative} has no version field`);
  }
  return parsed.version;
}

const packageVersion = readVersion(path.join(root, 'package.json'));
const manifestVersion = readVersion(path.join(root, 'extension', 'manifest.json'));

if (packageVersion !== manifestVersion) {
  fail(`package.json is ${packageVersion} but extension/manifest.json is ${manifestVersion}`);
}

const tag = process.argv[2];

if (tag !== undefined) {
  if (!/^v\d+\.\d+\.\d+$/.test(tag)) {
    fail(`tag "${tag}" must look like v<major>.<minor>.<patch>`);
  }
  const tagVersion = tag.slice(1);
  if (tagVersion !== packageVersion) {
    fail(`tag ${tag} does not match version ${packageVersion} (manifest is ${manifestVersion})`);
  }
}

console.log(`version check passed at ${packageVersion}${tag === undefined ? '' : ` for tag ${tag}`}`);
