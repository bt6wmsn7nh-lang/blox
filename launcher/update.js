// Pure update logic for the Blox Launcher — no Electron imports, so it
// can be tested in plain Node. Versions look like "2026-11-30.84":
// a date, then a build number.
const fs = require('fs');

function parseVersion(html) {
  if (!html || typeof html !== 'string') return null;
  let m = html.match(/BLOX_VERSION\s*=\s*"([^"]+)"/);
  if (m) return m[1];
  m = html.match(/v(2026-\d\d-\d\d\.\d+)/);
  if (m) return m[1];
  return null;
}

// Human-readable bytes. Returns null for null/NaN — the caller says
// "unknown" honestly instead of inventing a number.
function formatBytes(n) {
  if (n === null || n === undefined || typeof n !== 'number' || isNaN(n) || n < 0) return null;
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / (1024 * 1024)).toFixed(1) + ' MB';
}

// The REAL download size: a HEAD request's Content-Length. Returns
// null (never throws, never guesses) when the size can't be read.
// Accept-Encoding: identity is REQUIRED: fetch auto-decompresses gzip
// responses, so without it Content-Length is the COMPRESSED length
// (981,919) while the real page is 3,716,800 bytes.
async function fetchDownloadSize(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', headers: { 'Accept-Encoding': 'identity' } });
    if (!res.ok) return null;
    const len = parseInt(res.headers.get('content-length') || '0', 10);
    return len > 0 ? len : null;
  } catch (e) {
    return null;
  }
}

function fileSizeBytes(p) {
  try { return fs.statSync(p).size; } catch (e) { return null; }
}

// Removes the downloaded Blox page at pagePath (plus its .tmp
// sibling, if one is lying around). Deletes ONLY that path — never
// anything outside it. Returns { ok: true, freedBytes } on success,
// or { ok: false, reason } when there is nothing to remove
// ('not-installed') or the delete itself fails ('delete-failed'); the
// caller reports honestly either way and leaves the installed state
// as-is on failure.
function uninstallDownloadedPage(pagePath) {
  if (!pagePath || typeof pagePath !== 'string') return { ok: false, reason: 'no-path' };
  const freedBytes = fileSizeBytes(pagePath);
  if (freedBytes === null) return { ok: false, reason: 'not-installed' };
  try {
    fs.unlinkSync(pagePath);
  } catch (e) {
    return { ok: false, reason: 'delete-failed' };
  }
  try { fs.unlinkSync(pagePath + '.tmp'); } catch (ignored) { /* no partial file */ }
  return { ok: true, freedBytes: freedBytes };
}

// Compare the date first, then the build number NUMERICALLY
// ("2026-11-30.9" is older than "2026-11-30.84" — a plain string
// compare would get that backwards).
function compareVersions(a, b) {
  if (a === b) return 0;
  if (!a) return -1;
  if (!b) return 1;
  const partsA = a.split('.');
  const partsB = b.split('.');
  const dateA = partsA[0] || '';
  const dateB = partsB[0] || '';
  if (dateA < dateB) return -1;
  if (dateA > dateB) return 1;
  const buildA = parseInt(partsA[1] || '0', 10);
  const buildB = parseInt(partsB[1] || '0', 10);
  return buildA < buildB ? -1 : buildA > buildB ? 1 : 0;
}

async function fetchLiveVersion(url) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return parseVersion(await res.text());
}

// Streams the page to destPath and reports progress when the server
// sends a Content-Length: onProgress(percent, receivedBytes, totalBytes).
// Throws on any HTTP/network failure; the caller decides the honest
// fallback message. Resolves to { received, total } — total is null
// when the server sent no Content-Length.
async function downloadPage(url, destPath, onProgress) {
  const res = await fetch(url, { redirect: 'follow', headers: { 'Accept-Encoding': 'identity' } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const total = parseInt(res.headers.get('content-length') || '0', 10) || null;
  const out = fs.createWriteStream(destPath);
  let received = 0;
  try {
    for await (const chunk of res.body) {
      received += chunk.length;
      out.write(chunk);
      if (total && onProgress) onProgress(Math.min(100, Math.round((received / total) * 100)), received, total);
    }
  } finally {
    out.end();
  }
  await new Promise((resolve, reject) => {
    out.on('finish', resolve);
    out.on('error', reject);
  });
  if (onProgress) onProgress(100, received, total);
  return { received: received, total: total };
}

module.exports = { parseVersion, compareVersions, fetchLiveVersion, downloadPage, fetchDownloadSize, formatBytes, fileSizeBytes, uninstallDownloadedPage };
