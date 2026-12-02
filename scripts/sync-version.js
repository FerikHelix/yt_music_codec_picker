'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const packagePath = path.join(root, 'package.json');
const manifestPath = path.join(root, 'extension', 'manifest.json');

const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

if (manifest.version === pkg.version) {
  console.log(`extension/manifest.json already at ${pkg.version}`);
  process.exit(0);
}

const previous = manifest.version;
manifest.version = pkg.version;
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

console.log(`extension/manifest.json ${previous} -> ${pkg.version}`);
