// Self-update logic for the Blox Launcher (v2.4) — pure Node, NO
// Electron imports, so it can be tested in plain Node (same pattern
// as update.js). The launcher's own code lives in resources/app/;
// the 136 MB Electron runtime never changes between launcher
// versions, so an update is a small patch zip of just the changed
// app files, verified (sha256 + size) BEFORE anything is touched,
// applied over a backup, and only taking effect on restart.
//
// Patch safety rules (applyPatch enforces all of them):
// - the zip is validated FIRST, before any file is written;
// - every file the patch will replace (plus package.json) is backed
//   up into backupDir (under userData) before extraction;
// - after extraction the new package.json version MUST equal the
//   version the patch itself declares, or everything rolls back;
// - on ANY failure the backup is restored byte-for-byte, files the
//   patch added are deleted, and { ok: false, reason } is returned
//   — never a half-applied update;
// - only safe entries are allowed: relative paths, no "..", no
//   absolute paths, no symlinks, only .js/.html/.json/.css plus
//   bundled images (.jpg/.jpeg/.png/.ico) under the app root
//   (never node_modules/ or dist/). Images were added in 2.5.1:
//   the 2.5.0 updater rejected .jpg entries, so the 2.5.1 patch
//   could not deliver login-hero.jpg as a file (the hero is
//   embedded as a data URI in launcher.html instead). From
//   2.5.1 on, patches may carry image files directly.
// The updater NEVER writes outside appDir (+ temp + backup under
// userData): the downloaded Blox copy and blox-token.json in
// userData are never touched by this module at all.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const ALLOWED_EXTS = ['.js', '.html', '.json', '.css', '.jpg', '.jpeg', '.png', '.ico'];
const VERSION_RE = /^\d+(\.\d+){0,2}$/;

// Compare dotted numeric versions ("2.4" == "2.4.0", "2.4.1" >
// "2.4.0"). Returns -1, 0 or 1. Throws on a non-string or a
// non-numeric segment — a version that can't be parsed is a bug in
// the VERSION file, not something to guess at.
function compareSemver(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') throw new Error('compareSemver needs two version strings');
  const parse = (v) => v.split('.').map((seg) => {
    if (seg === '' || !/^\d+$/.test(seg)) throw new Error('invalid semver: ' + v);
    return parseInt(seg, 10);
  });
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x < y) return -1;
    if (x > y) return 1;
  }
  return 0;
}

// Parse + strictly validate a launcher/VERSION file. Returns
// { version, patchUrl, sha256, runtime }. Throws an honest error on
// bad JSON or a bad shape — the caller reports "couldn't check for
// updates", never a guessed version.
function parseVersionFile(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch (e) {
    throw new Error('VERSION file is not valid JSON: ' + e.message);
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    throw new Error('VERSION file must be a JSON object');
  }
  if (typeof obj.version !== 'string' || !VERSION_RE.test(obj.version)) {
    throw new Error('VERSION file has no valid "version" (e.g. "2.4.0")');
  }
  if (typeof obj.patchUrl !== 'string' || !obj.patchUrl) {
    throw new Error('VERSION file has no "patchUrl"');
  }
  if (typeof obj.sha256 !== 'string' || !/^[0-9a-fA-F]{64}$/.test(obj.sha256)) {
    throw new Error('VERSION file has no valid 64-hex "sha256"');
  }
  if (typeof obj.runtime !== 'string' || !obj.runtime) {
    throw new Error('VERSION file has no "runtime" (Electron version)');
  }
  return { version: obj.version, patchUrl: obj.patchUrl, sha256: obj.sha256.toLowerCase(), runtime: obj.runtime };
}

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256File(filePath) {
  return sha256Buffer(fs.readFileSync(filePath));
}

// Verify a downloaded patch BEFORE it is applied: sha256 must match
// the VERSION file, and the size must match when a size is known
// (expectedSize null means "size unknown — sha256 alone is the
// check"). Returns { ok: true, size } or { ok: false, reason }.
// Never throws for a missing/unreadable file — that is a plain
// verification failure, not a crash.
function verifyPatch(patchPath, expectedSha256, expectedSize) {
  let buf;
  try {
    buf = fs.readFileSync(patchPath);
  } catch (e) {
    return { ok: false, reason: 'patch file could not be read' };
  }
  if (typeof expectedSha256 === 'string' && expectedSha256) {
    const actual = sha256Buffer(buf);
    if (actual !== expectedSha256.toLowerCase()) {
      return { ok: false, reason: 'sha256 mismatch (downloaded patch does not match the VERSION file)' };
    }
  }
  if (typeof expectedSize === 'number' && expectedSize !== null) {
    if (buf.length !== expectedSize) {
      return { ok: false, reason: 'size mismatch (got ' + buf.length + ' bytes, expected ' + expectedSize + ')' };
    }
  }
  return { ok: true, size: buf.length };
}

// ---- Minimal zip reader (stored + deflate only, no dependencies) ----
// Standard `zip` output uses only these two methods, so that is all
// a patch zip can contain. Reads the central directory, then each
// local header for the data offset; sizes and CRC come from the
// central directory (local headers may carry zeroes when a data
// descriptor follows). Throws on a malformed zip, an unsupported
// method, or a CRC mismatch — all before anything is written.
const ZIP_SIG_EOCD = 0x06054b50;
const ZIP_SIG_CENTRAL = 0x02014b50;
const ZIP_SIG_LOCAL = 0x04034b50;

// CRC-32 (IEEE) — table built once, lazily.
let crcTable = null;
function crc32(buf) {
  if (!crcTable) {
    crcTable = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      crcTable[n] = c;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function readZipEntries(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) throw new Error('not a zip file (too small)');
  // Find the end-of-central-directory record: scan the last 64 KiB
  // + 22 bytes backwards for its signature.
  let eocd = -1;
  const scanStart = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= scanStart; i--) {
    if (buf.readUInt32LE(i) === ZIP_SIG_EOCD) { eocd = i; break; }
  }
  if (eocd === -1) throw new Error('not a zip file (no end-of-central-directory record)');
  const totalEntries = buf.readUInt16LE(eocd + 10);
  const cdSize = buf.readUInt32LE(eocd + 12);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  if (totalEntries === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    throw new Error('ZIP64 archives are not supported');
  }
  if (cdOffset + cdSize > buf.length) throw new Error('zip central directory is truncated');

  const entries = [];
  let p = cdOffset;
  for (let n = 0; n < totalEntries; n++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== ZIP_SIG_CENTRAL) {
      throw new Error('zip central directory is corrupt at entry ' + n);
    }
    const flags = buf.readUInt16LE(p + 8);
    const method = buf.readUInt16LE(p + 10);
    const crc = buf.readUInt32LE(p + 16);
    const compSize = buf.readUInt32LE(p + 20);
    const uncompSize = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const extAttrs = buf.readUInt32LE(p + 38);
    const localOffset = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    p += 46 + nameLen + extraLen + commentLen;

    if (flags & 0x1) throw new Error('encrypted zip entry not supported: ' + name);
    if (localOffset + 30 > buf.length || buf.readUInt32LE(localOffset) !== ZIP_SIG_LOCAL) {
      throw new Error('zip local header missing for entry: ' + name);
    }
    const localNameLen = buf.readUInt16LE(localOffset + 26);
    const localExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    if (dataStart + compSize > buf.length) throw new Error('zip entry data is truncated: ' + name);
    const comp = buf.subarray(dataStart, dataStart + compSize);

    let data;
    if (method === 0) {
      data = Buffer.from(comp);
    } else if (method === 8) {
      try {
        data = zlib.inflateRawSync(comp);
      } catch (e) {
        throw new Error('deflate decompress failed for entry: ' + name + ' (' + e.message + ')');
      }
    } else {
      throw new Error('unsupported zip compression method ' + method + ' for entry: ' + name);
    }
    if (data.length !== uncompSize) throw new Error('zip entry size mismatch: ' + name);
    if (crc32(data) !== crc) throw new Error('zip entry CRC mismatch: ' + name);

    entries.push({
      name: name,
      method: method,
      crc: crc,
      compressedSize: compSize,
      uncompressedSize: uncompSize,
      externalAttrs: extAttrs,
      isDirectory: name.endsWith('/'),
      data: data
    });
  }
  return entries;
}

// Convenience wrapper: just the files ({ name, data }) of a zip
// buffer. Directories are skipped.
function extractZipEntries(buf) {
  return readZipEntries(buf)
    .filter((e) => !e.isDirectory)
    .map((e) => ({ name: e.name, data: e.data }));
}

// One entry's safety verdict: null means "safe to apply", otherwise
// the honest reason it is rejected. Directories are not entries to
// apply — the caller skips them before calling this.
function validatePatchEntry(entry) {
  const name = entry.name;
  if (!name || typeof name !== 'string') return 'empty entry name';
  if (name.indexOf('\\') !== -1) return 'backslashes are not allowed in patch paths: ' + name;
  if (name.startsWith('/') || /^[A-Za-z]:/.test(name)) return 'absolute paths are not allowed: ' + name;
  const segs = name.split('/');
  if (segs.some((s) => s === '..')) return 'parent-directory (..) paths are not allowed: ' + name;
  if (segs.some((s) => s === '')) return 'empty path segment in: ' + name;
  if (segs[0] === 'node_modules' || segs[0] === 'dist') return 'patch must not touch ' + segs[0] + '/: ' + name;
  const ext = path.extname(name).toLowerCase();
  if (ALLOWED_EXTS.indexOf(ext) === -1) return 'only .js/.html/.json/.css/.jpg/.jpeg/.png/.ico files are allowed in a patch: ' + name;
  // Unix symlink: file-type bits 0120000 in the high half of the
  // external attributes. A symlink in a patch could point anywhere.
  if (((entry.externalAttrs >>> 16) & 0o170000) === 0o120000) return 'symlinks are not allowed in a patch: ' + name;
  if (entry.method !== 0 && entry.method !== 8) return 'unsupported compression method for: ' + name;
  return null;
}

// Apply a verified patch zip over appDir, with backup + rollback.
// Steps: (a) read + validate the whole zip FIRST, writing nothing;
// (b) back up every file the patch will replace (plus package.json)
// into backupDir; (c) extract over appDir; (d) the resulting
// package.json version MUST equal the version the patch's own
// package.json declares, or roll back; (e) on ANY failure restore
// the backup byte-for-byte, delete patch-added files, and return
// { ok: false, reason }. Never leaves a half-applied update.
// Returns { ok: true, version, replaced, added } on success.
function applyPatch(appDir, patchPath, backupDir) {
  let buf;
  try {
    buf = fs.readFileSync(patchPath);
  } catch (e) {
    return { ok: false, reason: 'patch file could not be read' };
  }
  let entries;
  try {
    entries = readZipEntries(buf);
  } catch (e) {
    return { ok: false, reason: 'bad patch zip: ' + e.message };
  }
  const files = entries.filter((e) => !e.isDirectory);
  if (files.length === 0) return { ok: false, reason: 'patch zip contains no files' };
  for (const entry of files) {
    const bad = validatePatchEntry(entry);
    if (bad) return { ok: false, reason: bad };
  }
  const patchPkg = files.find((e) => e.name === 'package.json');
  if (!patchPkg) return { ok: false, reason: 'patch zip has no package.json' };
  let targetVersion;
  try {
    const parsed = JSON.parse(patchPkg.data.toString('utf8'));
    targetVersion = parsed && parsed.version;
  } catch (e) {
    return { ok: false, reason: 'patch package.json is not valid JSON' };
  }
  if (typeof targetVersion !== 'string' || !targetVersion) {
    return { ok: false, reason: 'patch package.json has no version' };
  }

  const replaced = [];
  const added = [];
  try {
    fs.mkdirSync(backupDir, { recursive: true });
    // (b) Back up everything the patch will replace, first.
    for (const entry of files) {
      const dest = path.join(appDir, entry.name);
      const backup = path.join(backupDir, entry.name);
      let exists = false;
      try { exists = fs.statSync(dest).isFile(); } catch (ignored) { exists = false; }
      if (exists) {
        fs.mkdirSync(path.dirname(backup), { recursive: true });
        fs.copyFileSync(dest, backup);
        replaced.push(entry.name);
      } else {
        added.push(entry.name);
      }
    }
    // (c) Extract over appDir.
    for (const entry of files) {
      const dest = path.join(appDir, entry.name);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, entry.data);
    }
    // (d) The new code must report the target version.
    let after;
    try {
      after = JSON.parse(fs.readFileSync(path.join(appDir, 'package.json'), 'utf8'));
    } catch (e) {
      throw new Error('could not read the new package.json after applying the patch');
    }
    if (!after || after.version !== targetVersion) {
      throw new Error('version mismatch after applying the patch (got ' +
        (after && after.version) + ', expected ' + targetVersion + ')');
    }
  } catch (e) {
    // (e) Roll back: restore every backed-up file byte-for-byte,
    // delete every file the patch added. Best-effort per file, so
    // one failed restore never stops the rest.
    const rollbackProblems = [];
    for (const name of replaced) {
      try {
        fs.copyFileSync(path.join(backupDir, name), path.join(appDir, name));
      } catch (rb) {
        rollbackProblems.push('could not restore ' + name);
      }
    }
    for (const name of added) {
      try { fs.unlinkSync(path.join(appDir, name)); } catch (ignored) { /* already gone */ }
    }
    let reason = 'apply failed: ' + e.message;
    if (rollbackProblems.length) reason += ' (rollback incomplete: ' + rollbackProblems.join('; ') + ')';
    return { ok: false, reason: reason };
  }
  return { ok: true, version: targetVersion, replaced: replaced, added: added };
}

module.exports = {
  compareSemver: compareSemver,
  parseVersionFile: parseVersionFile,
  sha256File: sha256File,
  sha256Buffer: sha256Buffer,
  verifyPatch: verifyPatch,
  readZipEntries: readZipEntries,
  extractZipEntries: extractZipEntries,
  validatePatchEntry: validatePatchEntry,
  applyPatch: applyPatch
};
