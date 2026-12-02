'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const root = path.join(__dirname, '..');
const extensionDir = path.join(root, 'extension');
const distDir = path.join(root, 'dist');
const stageDir = path.join(distDir, 'stage');

const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = packageJson.version;

const ROOT_FILES = new Set(['manifest.json']);
const RUNTIME_DIRS = new Set(['icons']);
const RUNTIME_EXTENSIONS = new Set(['.js', '.html', '.css']);
const JUNK = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini']);

function isRuntimeFile(name) {
  return ROOT_FILES.has(name) || RUNTIME_EXTENSIONS.has(path.extname(name).toLowerCase());
}

function collectRuntimeFiles(dir, prefix = '') {
  const files = [];
  for (const name of fs.readdirSync(dir).sort()) {
    if (JUNK.has(name)) continue;
    const full = path.join(dir, name);
    const relative = prefix ? `${prefix}/${name}` : name;
    if (fs.statSync(full).isDirectory()) {
      if (prefix === '' && !RUNTIME_DIRS.has(name)) continue;
      files.push(...collectRuntimeFiles(full, relative));
    } else if (prefix !== '' || isRuntimeFile(name)) {
      files.push({ relative, full });
    }
  }
  return files;
}

function collectStagedFiles(dir, prefix = '') {
  const files = [];
  for (const name of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    const relative = prefix ? `${prefix}/${name}` : name;
    if (fs.statSync(full).isDirectory()) {
      files.push(...collectStagedFiles(full, relative));
    } else {
      files.push({ relative, full });
    }
  }
  return files;
}

function stage(files) {
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(stageDir, { recursive: true });
  for (const file of files) {
    const target = path.join(stageDir, file.relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(file.full, target);
  }
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let value = n;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[n] = value >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosTimestamp(date) {
  const time =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((date.getSeconds() >> 1) & 0x1f);
  const day =
    (((date.getFullYear() - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);
  return { time, day };
}

function writeZip(entries, destination) {
  const { time, day } = dosTimestamp(new Date());
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.relative, 'utf8');
    const data = fs.readFileSync(entry.full);
    const compressed = zlib.deflateRawSync(data, { level: 9 });
    const checksum = crc32(data);
    const flags = 0x0800;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, name, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(flags, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(day, 14);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, name);

    offset += local.length + name.length + compressed.length;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);

  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  fs.writeFileSync(destination, Buffer.concat([...localParts, ...centralParts, end]));
}

const runtimeFiles = collectRuntimeFiles(extensionDir);

if (runtimeFiles.length === 0) {
  console.error('build failed: no runtime files found in extension/');
  process.exit(1);
}

stage(runtimeFiles);

const archiveName = `yt-music-codec-picker-${version}.zip`;
const archivePath = path.join(distDir, archiveName);
writeZip(collectStagedFiles(stageDir), archivePath);

const checksum = crypto.createHash('sha256').update(fs.readFileSync(archivePath)).digest('hex');
fs.writeFileSync(`${archivePath}.sha256`, `${checksum}  ${archiveName}\n`);

console.log(`${path.relative(root, archivePath)} (${runtimeFiles.length} files)`);
console.log(`${path.relative(root, archivePath)}.sha256`);
