// Lumiblox — v2.5.80 (Epic-style, login-gated, single sign-on, self-updating, TWO games)
// Blox is NOT bundled: on first open it shows as not installed and the
// user downloads it (real size from the live Content-Length). After the
// download, PLAY opens the game (live site first, the downloaded copy
// as the offline fallback). On every launch the launcher checks the
// live version and offers an UPDATE when there is a newer one.
// UNINSTALL (v2.1, reworked v2.5, per-game since v2.5.12): when a
// game is installed there is an Uninstall button; it asks first,
// closes that game's window if it is open, then deletes ONLY that
// game's downloaded copy in userData and frees the space — the Blox
// account is saved online, so uninstalling never deletes the account
// or its online progress. Uninstalling Blox removes Blox only (the
// old v2.5 "uninstall all Blox apps" is gone: Blox and Bloxnite are
// separate Library games now, each with its own Uninstall, exactly
// like launcher games). What survives, always: the Blox account
// (cloud — and you stay signed in), Bloxnite's localStorage
// progress (app storage, not the downloaded files), every other
// game's download, and the Library entry itself — after uninstall
// the card shows Download again, ready to re-download free.
// CREATE ACCOUNT (v2.5): the launcher's create-account flow is its
// OWN page — a full screen with email, username, password, confirm
// password and a Create button, plus a link back to Sign in. It is
// not a modal, not a toggle on the login card. The account itself is
// created against the real blox-b273c backend (Firebase Auth REST
// sign-up + a minimal Firestore profile doc — see auth.js); Google
// stays on the sign-in page via the live-site window path.
// LOGIN GATE (v2.2): the launcher opens on a login screen and the
// library stays hidden until the user signs in with their real Blox
// account. Email/password signs in against the same Firebase project
// as the Blox page (blox-b273c, via the Firebase REST APIs in
// auth.js). "Sign in with Google" opens the live Blox site in its own
// window — github.io is an authorized Firebase domain, so the site's
// own Google sign-in works there — and the launcher signs in when the
// site's session appears. The owner's account is Google-only (no Blox
// password), so Google sign-in is not optional: it is the way he gets
// in. The top bar shows the Blox username (profiles/{uid}.username,
// falling back to the Firebase displayName — never a separate
// "launcher username"). The session (uid + username + email) persists
// in userData until Sign out.
// SINGLE SIGN-ON (v2.3): the launcher ALSO saves the Firebase refresh
// token from both sign-in paths (email/password REST reply; the Google
// auth window's stored session) in userData next to the session. At
// Play it exchanges that token for a fresh ID token and hands the
// Firebase localStorage user JSON to the game window's preload, which
// writes it before the page's scripts run — so Blox opens already
// logged in as the launcher account, including for Google-only
// accounts. The token is never logged, never sent to the renderer,
// never written into the packaged app. Sign-out deletes it with the
// session. If there is no token (a session saved by v2.2) or the
// exchange fails, Play still works exactly as in v2.2 — the game
// opens signed out and the status line says so honestly.
// The game window keeps its own sign-in session once it is open: SSO
// applies at window creation only — pressing Play while the game
// window is already open just focuses it, and that window keeps
// whatever sign-in it already has (the status line says so).
// SELF-UPDATE (v2.4): the launcher updates ITSELF in place, patch
// based — it fetches launcher/VERSION from the blox repo, and when a
// newer version exists it downloads only the small patch zip of the
// changed app files (KBs, not the 136 MB full download), verifies
// sha256 + size BEFORE touching anything, backs the current code up
// under userData, applies the patch over resources/app/, checks the
// new package.json version, and takes effect on restart only (never
// by hot-swapping running code). If the VERSION file's runtime
// (Electron version) differs from the bundled Electron, the patch
// CANNOT apply and the launcher says so honestly and offers the
// full download instead. The updater never touches userData/blox
// (the downloaded Blox copy) or userData/blox-token.json. The check
// runs on launch INDEPENDENT of sign-in — checking the launcher's
// own update needs no Blox account — and on demand. Offline or a
// missing VERSION file is a quiet honest status, never an error
// dialog and never a fake "up to date". Test path (not in the
// shipped launcher): --test-update <local VERSION file> or
// BLOX_TEST_UPDATE=<same> reads the VERSION file from disk and
// lets patchUrl be a file:// URL or a local path, so a fake update
// can be watched applying on a real PC.
// TWO GAMES (v2.5): the library is Blox + Bloxnite. Bloxnite is the
// same shape as Blox — one downloaded HTML file in userData
// (userData/bloxnite/bloxnite.html), served through the same local
// HTTP server pattern at Play, no bundled seed — but it needs NO
// login and NO single sign-on: its progress is a localStorage
// profile on the machine, so Play opens it directly and its card is
// visible even while signed out. Its version comes from a tiny repo
// file, bloxnite-version.json (the page itself carries no version
// marker and the hosted file must stay byte-identical to the
// verified build — see update.js). The launcher writes a sidecar
// version file next to the download; without one it falls back to
// comparing the installed file's sha256 with the version file's.
// Uninstalling Bloxnite deletes ONLY its downloaded file + sidecar
// — the localStorage profile lives in the app's storage, not the
// downloaded file, so it survives an uninstall. Bloxnite updates
// are per-game: they never touch the Blox copy or blox-token.json.
// ACCOUNT SETTINGS (v2.5): the launcher shows the LINKED account —
// username, email, avatar (photoURL when the sign-in has one) — and
// an Account screen to edit the username and the email against the
// real blox-b273c backend (see auth.js for the uniqueness rules and
// the recent-login requirement). Edits change the real account, not
// just local text; the top bar refreshes from the new values.
// Downloaded copies live in userData (never resources/app) and are
// written via .tmp + rename, so a failed download can't corrupt the
// good copy. The launcher window stays open behind the game window,
// so closing the game returns to the launcher.
// STORE + FRIENDS + NEWS (v2.5.5) + LAUNCHER GAMES (v2.5.9):
// games made in the launcher are SEPARATE from Blox (their own
// launcherGames collection + local drafts, never Blox places),
// creators design the character players play as, and EVERYTHING IS
// FREE — no prices, no Coins, no cart, no checkout; Blox and
// Bloxnite are always free too. The Store lists published launcher
// games with Play directly; Create edits my own games (character
// designer + code editor, 9 templates) and publishing is free.
// Play runs the downloaded Blox page as the engine in a hidden
// window, injects the game in test mode with the creator's
// character, and shows it only after a probe proves isolation.
// Friends/DMs/News are unchanged. See social.js.
// STANDALONE GAMES + IMAGE/LOGO (v2.5.10): a launcher game no
// longer looks like it launches from Blox — splash window with the
// game's own image/logo, title locked to the game name, per-window
// icon, in-game Blox branding suppressed, close the game window to
// go back to the launcher (focus returns, launcher recreated if it
// was closed). Every game has an IMAGE (required to publish,
// auto-generated by taking a picture of the game — visible Retake
// capture or hidden publish capture — with a generated character
// cover fallback that never blocks publish) and an optional LOGO
// (uploaded image, else the styled game name). Image/logo are
// capped base64 fields on the game doc; the rules draft folds them
// into the still-unpublished combined draft Jeffery publishes.
// STORE -> LIBRARY -> DOWNLOAD (v2.5.11, Blox/Bloxnite join v2.5.12):
// ALL games are in the Store (Blox, Bloxnite, every published
// launcher game), free as always, and every one of them — Blox and
// Bloxnite included, no longer permanent Library residents — is
// added to the Library from the Store with the same "＋ Add to
// Library" button, then downloaded to this computer in the Library
// (userData/launcher-library.json + launcher-game-packages/<id>.json,
// local state only — no cloud/rules change), and only a downloaded
// game plays. Uninstall removes the download and keeps the Library
// entry; Remove from Library (not-downloaded only) drops the entry.
// Migration is one-time and safe: a Blox/Bloxnite already downloaded
// when 2.5.12 first runs stays in the Library downloaded (Play
// untouched); one never downloaded starts out of the Library like a
// fresh player's. Membership is the `builtin` field of the library
// file (reserved ids, never in `games`); "downloaded" is always the
// real file on disk — for Blox that file is also the launcher-game
// engine, so the engine auto-fetch for a launcher game makes an
// added Blox show downloaded/Play (same file, honestly), but never
// adds Blox to the Library by itself. Removing Blox from the Library
// touches nothing else: login, SSO, Friends and Create never depend
// on Blox membership. Create playtest / retake of your own drafts is
// unchanged and needs no download.
// BLOX_SITE_URL / BLOX_RAW_URL / BLOX_IDENTITY_URL / BLOX_FIRESTORE_URL
// are only overrides for local testing — they are never set in the
// shipped launcher.
const { app, BrowserWindow, ipcMain, shell, nativeImage, dialog, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const { fileURLToPath } = require('url');
const update = require('./update');
const auth = require('./auth');
const selfupdate = require('./selfupdate');
const updatePopup31 = require('./update-popup'); // v2.5.31 update popups
const social = require('./social');
const builtinGames = require('./builtin-games'); // v2.5.19 built-in launcher games

const SITE_URL = process.env.BLOX_SITE_URL || 'https://bt6wmsn7nh-lang.github.io/blox/';
const RAW_URL = process.env.BLOX_RAW_URL || 'https://raw.githubusercontent.com/bt6wmsn7nh-lang/blox/main/index.html';
// v2.5 — Bloxnite: the hosted v2 page + its tiny version file (see
// update.js parseBloxniteVersion). Env overrides exist only for
// local testing — never set in the shipped launcher.
const BLOXNITE_SITE_URL = process.env.BLOXNITE_SITE_URL || 'https://bt6wmsn7nh-lang.github.io/blox/bloxnite.html';
const BLOXNITE_RAW_URL = process.env.BLOXNITE_RAW_URL || 'https://raw.githubusercontent.com/bt6wmsn7nh-lang/blox/main/bloxnite.html';
const BLOXNITE_VERSION_URL = process.env.BLOXNITE_VERSION_URL || 'https://raw.githubusercontent.com/bt6wmsn7nh-lang/blox/main/bloxnite-version.json';
// v2.4 self-update: the VERSION file in the blox repo. Env override
// exists only for local testing — never set in the shipped launcher.
const VERSION_URL = process.env.BLOX_LAUNCHER_VERSION_URL || 'https://raw.githubusercontent.com/bt6wmsn7nh-lang/blox/main/launcher/VERSION';
// Full download, offered honestly when a patch cannot apply (a new
// Electron runtime) — the repo's releases page, where the full zip
// lives. The launcher never pretends a patch can cover that case.
const FULL_DOWNLOAD_URL = 'https://github.com/bt6wmsn7nh-lang/blox/releases';
const LAUNCHER_VERSION = require('./package.json').version;
// v2.5.5 — News feed: launcher/news.json in the blox repo, fetched
// live at launch (bundled copy in resources/app is the fallback).
// Env override exists only for local testing — never set in the
// shipped launcher.
const NEWS_URL = process.env.BLOX_LAUNCHER_NEWS_URL || 'https://raw.githubusercontent.com/bt6wmsn7nh-lang/blox/main/launcher/news.json';
// v2.5.21 mirrors: the same Blox/Bloxnite pages live on GitHub
// Pages (primary), Vercel and Neocities (redirects to Pages).
// Play and downloads try them in order with a load timeout, so
// one busy/slow host never blocks loading; the downloaded copy
// is always the final fallback. Env overrides (tests only)
// still pin the primary and disable mirrors.
const BLOX_MIRROR_URLS = process.env.BLOX_SITE_URL ? [SITE_URL] : [
  SITE_URL,
  'https://blox-topaz.vercel.app/',
  'https://bt6wmsn7nh-lang.neocities.org/'
];
const BLOXNITE_MIRROR_URLS = process.env.BLOXNITE_SITE_URL ? [BLOXNITE_SITE_URL] : [
  BLOXNITE_SITE_URL,
  'https://blox-topaz.vercel.app/bloxnite.html'
];
const BLOX_DOWNLOAD_URLS = process.env.BLOX_RAW_URL ? [RAW_URL] : [
  RAW_URL,
  'https://blox-topaz.vercel.app/',
  'https://bt6wmsn7nh-lang.neocities.org/'
];
const BLOXNITE_DOWNLOAD_URLS = process.env.BLOXNITE_RAW_URL ? [BLOXNITE_RAW_URL] : [
  BLOXNITE_RAW_URL,
  'https://blox-topaz.vercel.app/bloxnite.html',
  BLOXNITE_SITE_URL
];
const GAME_LOAD_TIMEOUT_MS = (function () {
  const n = parseInt(process.env.BLOX_GAME_LOAD_TIMEOUT_MS || '15000', 10);
  return (typeof n === 'number' && !isNaN(n) && n > 0) ? n : 15000;
})();
// v2.5.21 request discipline: identical concurrent reads share
// ONE in-flight promise, and a successful result is reused for
// a few seconds — Store + Library refreshing together used to
// run the same published-games query twice, and opening a chat
// re-read the whole friends list. Failures are never cached.
const sharedReads21 = {};
function sharedRead21(key, ttlMs, fn) {
  const now = Date.now();
  const hit = sharedReads21[key];
  if (hit && hit.promise) return hit.promise;
  if (hit && hit.ok && ttlMs > 0 && now - hit.at < ttlMs) {
    return Promise.resolve(hit.value);
  }
  const entry = { at: now, ok: false, value: null, promise: null };
  entry.promise = Promise.resolve().then(fn).then((value) => {
    entry.promise = null;
    entry.at = Date.now();
    entry.value = value;
    entry.ok = !!(value && (value.ok === true ||
      (value.result && value.result.ok === true)));
    return value;
  }, (err) => { entry.promise = null; entry.ok = false; throw err; });
  sharedReads21[key] = entry;
  return entry.promise;
}
function sharedPublishedGames21() {
  return sharedRead21('published-games', 5000, () =>
    callWithTokenRetry((token) => social.listPublishedLauncherGames(token),
      isAuthFailureResult));
}
function sharedFriendsList21(uid, ttlMs) {
  return sharedRead21('friends-list:' + uid, ttlMs || 5000, () =>
    callWithTokenRetry((token) => social.listFriendsResult(uid, token),
      isAuthFailureResult));
}
// Download from the first mirror that answers with a valid
// file. validate(tmpPath) returns truthy to accept; a mirror
// that fails, stalls or serves junk falls through to the next.
// Cancel (AbortSignal) stops everything at once.
async function downloadFromMirrors21(urls, tmpPath, onProgress, signal, validate, onMirror) {
  let lastErr = null;
  for (let i = 0; i < urls.length; i++) {
    if (signal && signal.aborted) {
      const e = new Error('cancelled'); e.code = 'BLOX_DOWNLOAD_CANCELLED'; throw e;
    }
    if (i > 0 && onMirror) { try { onMirror(urls[i], i); } catch (e) { /* status only */ } }
    try {
      const stats = await update.downloadPage(urls[i], tmpPath, onProgress, { signal: signal });
      if (validate && !validate(tmpPath)) {
        lastErr = new Error('download from ' + urls[i] + ' failed its check');
        try { fs.unlinkSync(tmpPath); } catch (e) { /* no partial */ }
        continue;
      }
      return Object.assign({}, stats, { sourceUrl: urls[i], mirrorIndex: i });
    } catch (e) {
      if (e && e.code === 'BLOX_DOWNLOAD_CANCELLED') throw e;
      lastErr = e;
      try { fs.unlinkSync(tmpPath); } catch (ignored) { /* no partial */ }
    }
  }
  throw lastErr || new Error('download failed');
}
function mirrorHost21(url) {
  try { return new URL(url).hostname; } catch (e) { return 'a mirror'; }
}
// Load a game window through the mirror chain: each host gets
// GAME_LOAD_TIMEOUT_MS to finish loading; a failure OR a slow
// host moves to the next mirror, and the downloaded copy is
// last. onStatus(text) narrates honestly in the launcher.
function loadGameWithMirrors21(win, urls, copyPath, onStatus, gameName) {
  let idx = 0;
  let settled = false;
  let timer = null;
  const clearTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };
  const tryNext = (why) => {
    if (settled || !win || win.isDestroyed()) return;
    clearTimer();
    if (idx < urls.length) {
      const url = urls[idx++];
      if (idx > 1 && onStatus) {
        onStatus(gameName + ' was slow on the last host — trying ' + mirrorHost21(url) + '…');
      }
      timer = setTimeout(() => tryNext('timeout'), GAME_LOAD_TIMEOUT_MS);
      try { win.loadURL(url); } catch (e) { tryNext('error'); }
      return;
    }
    settled = true;
    if (copyPath) {
      if (onStatus) onStatus('Couldn\'t reach ' + gameName + ' online — playing the downloaded copy.');
      try { win.loadFile(copyPath); } catch (e) { /* window gone */ }
    } else if (onStatus) {
      onStatus('Couldn\'t load ' + gameName + ' — check your connection and press Play again.');
    }
  };
  win.webContents.on('did-finish-load', () => {
    // Only a mirror load settles the chain; the downloaded-copy
    // load finishing must not re-arm anything.
    if (!settled && idx > 0) { settled = true; clearTimer(); }
  });
  win.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (settled || !isMainFrame) return;
    if (validatedURL && urls.some((u) => validatedURL.startsWith(u))) tryNext('fail');
  });
  win.on('closed', clearTimer);
  tryNext('start');
}
// v2.5.5 — Bloxnite presence heartbeat interval. Test-only override
// (never set in the shipped launcher): the page heartbeats every
// 60 s; the launcher does the same while a Bloxnite window is open.
const PRESENCE_HEARTBEAT_MS = (function () {
  const n = parseInt(process.env.BLOX_PRESENCE_HEARTBEAT_MS || '60000', 10);
  return (typeof n === 'number' && !isNaN(n) && n > 0) ? n : 60000;
})();

// v2.4 test path: --test-update <local VERSION file> or
// BLOX_TEST_UPDATE=<same>. In test mode the VERSION file is read
// from disk (not fetched) and its patchUrl may be a file:// URL or
// a local path. This is how a fake update is proven on a real PC
// before any real update is trusted.
const TEST_UPDATE_PATH = (() => {
  const i = process.argv.indexOf('--test-update');
  if (i !== -1 && process.argv[i + 1]) return process.argv[i + 1];
  return process.env.BLOX_TEST_UPDATE || null;
})();

let launcherWindow = null;
let gameWindow = null;
let authWindow = null;
let checking = false;
let downloading = false;
let lgDownloadingIds = new Set(); // v2.5.11: launcher games downloading right now
let knownLive = null;   // last live version seen (string or null)
let knownSize = null;   // last live download size in bytes (number or null)
let authState = null;   // { uid, username, email, signedInAt } or null — the launcher session

// v2.3 single sign-on: the one-time Firebase localStorage user JSON
// for the NEXT game window, in main-process memory only. Set by
// prepareGameSSO() just before the game window loads, read once by
// the game preload (synchronous IPC 'blox-sso:get') at document
// start, cleared on the window's first did-finish-load / close, or
// after 60 s — whichever comes first. Never a file, never logged,
// never sent to the launcher renderer. Null means "no SSO for this
// Play" (signed-out Play, no-token session, failed exchange).
let ssoPayload = null;
let ssoPayloadTimer = null;
function clearSsoPayload() {
  ssoPayload = null;
  if (ssoPayloadTimer) { clearTimeout(ssoPayloadTimer); ssoPayloadTimer = null; }
}

// v2: the ONLY Blox copy is the downloaded one in userData. There is
// no bundled seed any more — null means "not installed".
function userPageDir() {
  return path.join(app.getPath('userData'), 'blox');
}
function userPagePath() {
  return path.join(userPageDir(), 'index.html');
}
function installedPagePath() {
  try {
    if (fs.existsSync(userPagePath())) return userPagePath();
  } catch (e) { /* no downloaded copy */ }
  return null;
}
function installedVersion() {
  const p = installedPagePath();
  if (!p) return null;
  try {
    return update.parseVersion(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    return null;
  }
}
function installedSize() {
  const p = installedPagePath();
  return p ? update.fileSizeBytes(p) : null;
}

// v2.5.37: Blox is multi-file since V1.29 — downloading only
// index.html left the offline copy without its js/css/games, so
// it could not run. Fetch the asset tree beside it (best effort
// per file; the live site remains Play's primary source).
const BLOX_ASSET_FILES37 = ['css/blox.css','css/v129.css','js/boot.js',
  'js/blox-core.js','js/crossplay.js','js/creator-fix129.js','js/protect.js',
  'games/deadbound-rails.js','games/turbo-rocket-cars.js','wasm/blox-native.wasm'];
async function downloadBloxAssets37(onProgress) {
  const bases = ['https://raw.githubusercontent.com/bt6wmsn7nh-lang/blox/main/',
    'https://bt6wmsn7nh-lang.github.io/blox/', 'https://blox-topaz.vercel.app/'];
  let ok = 0;
  for (let i = 0; i < BLOX_ASSET_FILES37.length; i++) {
    const rel = BLOX_ASSET_FILES37[i];
    for (const base of bases) {
      try {
        const ctl = new AbortController();
        const to = setTimeout(() => ctl.abort(), 20000);
        const r = await fetch(base + rel, { signal: ctl.signal });
        clearTimeout(to);
        if (!r.ok) continue;
        const buf = Buffer.from(await r.arrayBuffer());
        if (!buf.length) continue;
        const dest = path.join(userPageDir(), rel);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest + '.tmp', buf);
        fs.renameSync(dest + '.tmp', dest);
        ok++; break;
      } catch (e) { /* try next mirror */ }
    }
    if (onProgress) onProgress(i + 1, BLOX_ASSET_FILES37.length);
  }
  return ok;
}

// ---- Bloxnite (v2.5) — the second game, same shape as Blox, no login ----
// Its own folder in userData, its own file, its own version sidecar.
// Bloxnite's window is separate from the Blox game window, so both
// games can be open at once and closing one never touches the other.
let bloxniteWindow = null;
let bloxniteChecking = false;
let bloxniteDownloading = false;
let knownBloxniteLive = null;   // last parsed bloxnite-version.json, or null
let knownBloxniteSize = null;   // last live download size in bytes, or null
let knownBloxniteSha = null;    // last live sha256 from the version file, or null

// v2.5.5 — Bloxnite presence the launcher writes itself. The
// Bloxnite page writes bloxnite_presence/{uid} when it is open, but
// the launcher writes it too from the moment the window opens, so
// friends see "Playing Bloxnite" even before the page loads. One
// write on launch, a heartbeat while the window is open, and a
// clear on close. The uid used is captured at launch (the user
// could sign out mid-game — the clear must still name the right
// account). A failed write never breaks Play: it is best-effort
// and silent. NEVER written into profiles.playing.
let bloxnitePresenceTimer = null;
let bloxnitePresenceUid = null;
let bloxnitePresenceUsername = null;

async function writeBloxnitePresenceNow(inBloxnite) {
  // Capture the uid/username FIRST: stopBloxnitePresence() nulls
  // them synchronously right after calling this, and the write
  // itself only happens after the token exchange awaits — reading
  // the module variables then would see null and the clear-on-close
  // write would silently never happen.
  const uid = bloxnitePresenceUid;
  const username = bloxnitePresenceUsername;
  if (!uid) return false;
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return false;
  return social.writeBloxnitePresence(uid, username, inBloxnite, fresh.idToken);
}

function startBloxnitePresence() {
  stopBloxnitePresence(false);
  if (!authState) return;
  bloxnitePresenceUid = authState.uid;
  bloxnitePresenceUsername = authState.username;
  fire(() => writeBloxnitePresenceNow(true));
  // v2.5.21: heartbeat every 60s while the Bloxnite window is
  // focused; while it sits unfocused/minimized, write only
  // every 4th tick (4 min — still inside the 5-minute presence
  // freshness window, so friends never see a false "offline"),
  // and write at once when focus returns. Up to 4x fewer
  // presence writes for a background game.
  let tick21 = 0;
  bloxnitePresenceTimer = setInterval(() => {
    tick21++;
    const w = bloxniteWindow;
    const focused = !w || w.isDestroyed() ||
      (typeof w.isFocused === 'function' && w.isFocused());
    if (focused || tick21 % 4 === 0) fire(() => writeBloxnitePresenceNow(true));
  }, PRESENCE_HEARTBEAT_MS);
}

function stopBloxnitePresence(clear) {
  if (bloxnitePresenceTimer) { clearInterval(bloxnitePresenceTimer); bloxnitePresenceTimer = null; }
  if (clear && bloxnitePresenceUid) fire(() => writeBloxnitePresenceNow(false));
  bloxnitePresenceUid = null;
  bloxnitePresenceUsername = null;
}

// v2.5.5 — my own lastSeen, so friends see me as "Online in Blox"
// while the Blox game window is open. Only the lastSeen field is
// written (the page owns `playing` while it is open, and a stale
// playing expires on its own after 5 minutes). Best-effort, silent.
async function writeMyLastSeenNow() {
  // Capture the uid first (same race as the Bloxnite writer: the
  // caller may clear authState while the token exchange awaits).
  const uid = authState ? authState.uid : null;
  if (!uid) return false;
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return false;
  return social.writeLastSeen(uid, fresh.idToken);
}

function userBloxniteDir() {
  return path.join(app.getPath('userData'), 'bloxnite');
}
function userBloxnitePath() {
  return path.join(userBloxniteDir(), 'bloxnite.html');
}
function userBloxniteVersionPath() {
  return path.join(userBloxniteDir(), 'bloxnite-version.json');
}
function installedBloxnitePath() {
  try {
    if (fs.existsSync(userBloxnitePath())) return userBloxnitePath();
  } catch (e) { /* no downloaded copy */ }
  return null;
}
// The installed Bloxnite version: the sidecar JSON written at
// download time. Null when there is no sidecar — the caller then
// falls back to the sha256 comparison (see bloxniteVersionStatus).
function installedBloxniteVersion() {
  try {
    const raw = fs.readFileSync(userBloxniteVersionPath(), 'utf8');
    const parsed = update.parseBloxniteVersion(raw);
    return parsed ? parsed.version : null;
  } catch (e) {
    return null;
  }
}
function installedBloxniteSize() {
  const p = installedBloxnitePath();
  return p ? update.fileSizeBytes(p) : null;
}
function installedBloxniteSha() {
  const p = installedBloxnitePath();
  if (!p) return null;
  try { return update.sha256File(p); } catch (e) { return null; }
}

// How the installed Bloxnite compares with the live version file:
// 'up-to-date' | 'update-available' | 'unknown' (no sidecar AND no
// usable sha to compare — the installed copy still plays, the
// launcher just can't prove which version it is). 'unknown' is
// never silently treated as up-to-date or as an update.
function bloxniteVersionStatus(remote) {
  if (!remote) return 'unknown';
  const installed = installedBloxniteVersion();
  if (installed) {
    return update.compareVersions(remote.version, installed) > 0 ? 'update-available' : 'up-to-date';
  }
  if (remote.sha256) {
    const localSha = installedBloxniteSha();
    if (!localSha) return 'unknown';
    return localSha === remote.sha256 ? 'up-to-date' : 'update-available';
  }
  return 'unknown';
}

// ---- Blox/Bloxnite Library membership (v2.5.12) ----
// Membership (added from the Store or carried over by the one-time
// migration) lives in the `builtin` field of launcher-library.json;
// downloaded is always the file on disk. lgLoadLibrary() below runs
// the migration on first load and persists it, so every reader here
// sees post-migration membership. These helpers are defined before
// lgLoadLibrary in the file but only CALLED at runtime, after the
// whole module has loaded (function declarations hoist).
function builtinInstalled(id) {
  return id === 'blox' ? !!installedPagePath() : !!installedBloxnitePath();
}
function builtinInLibrary(id) {
  return social.builtinInLibrary(lgLoadLibrary(), id);
}
function builtinName(id) { return id === 'blox' ? 'Blox' : 'Bloxnite'; }
// Push the game's status feed after a membership change so the
// Store card (Add vs Go to Library) and the Library card
// (shown/hidden) flip immediately, with an honest message + the
// action the Library card should offer next.
function sendBuiltinStatus(id, message) {
  if (id === 'blox') {
    const installed = !!installedPagePath();
    sendStatus(Object.assign(baseStatus(), {
      type: installed ? 'done' : 'notinstalled',
      message: message,
      action: installed ? 'play' : 'download',
      canPlay: installed
    }));
  } else {
    const installed = !!installedBloxnitePath();
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: installed ? 'done' : 'notinstalled',
      message: message,
      action: installed ? 'play' : 'download',
      canPlay: installed
    }));
  }
}

function baseBloxniteStatus() {
  return {
    game: 'bloxnite',
    inLibrary: builtinInLibrary('bloxnite'),
    installed: !!installedBloxnitePath(),
    installedVersion: installedBloxniteVersion(),
    installedSize: installedBloxniteSize(),
    liveVersion: knownBloxniteLive ? knownBloxniteLive.version : null,
    downloadSize: knownBloxniteSize,
    percent: null,
    received: null,
    canPlay: !!installedBloxnitePath()
  };
}

function sendBloxniteStatus(status) {
  if (launcherWindow && !launcherWindow.isDestroyed()) {
    launcherWindow.webContents.send('launcher:bloxnite-status', status);
  }
}

function sendStatus(status) {
  if (launcherWindow && !launcherWindow.isDestroyed()) {
    launcherWindow.webContents.send('launcher:status', status);
  }
}

// The launcher's auth state, to the renderer: which view it shows
// (login screen vs library) and the username in the top bar.
let pendingAuthWarning23 = null; // one-shot sign-in warning (v2.5.23)
function sendAuth() {
  if (launcherWindow && !launcherWindow.isDestroyed()) {
    const warning = pendingAuthWarning23;
    pendingAuthWarning23 = null;
    launcherWindow.webContents.send('launcher:auth', authState
      ? { signedIn: true, username: authState.username, email: authState.email, warning: warning }
      : { signedIn: false, username: null, email: null });
  }
}

// Login gate (v2.2): PLAY / DOWNLOAD / Check for updates / Uninstall
// all refuse while signed out — the whole launcher is behind the
// login, not just the library view. The sign-in and Google paths
// below are the only handlers that work while signed out.
function requireSignedIn() {
  if (authState) return true;
  sendStatus(Object.assign(baseStatus(), {
    type: 'error',
    message: 'Sign in to Blox first.',
    action: 'none',
    canPlay: false
  }));
  return false;
}

function baseStatus() {
  return {
    game: 'blox',
    inLibrary: builtinInLibrary('blox'),
    installed: !!installedPagePath(),
    installedVersion: installedVersion(),
    installedSize: installedSize(),
    liveVersion: knownLive,
    downloadSize: knownSize,
    percent: null,
    received: null,
    canPlay: !!installedPagePath()
  };
}

// ---- v2.5.15 load-path hardening: last-good cache + isolation ----
// userData/launcher-cache.json holds the last GOOD Store list,
// News, Friends, chat threads and Create cloud list (social.js
// sanitizes on read/write; corrupt = empty, never a crash).
// Handlers serve it instantly on reopen (cachedOnly) while the
// renderer refreshes in the background, and fall back to it —
// labelled stale — when a refresh fails after bounded retries,
// instead of an error screen. Store rows are always recomputed
// from the CURRENT library file, so uninstall/remove can never
// be resurrected by the cache; Add/Download revalidate against
// the cloud, so a deleted game in a stale list cannot download.
// Friends/chat/create are account-scoped (uid-keyed, cleared on
// sign-out and on any new sign-in); store/news are public.
// Rules-pending with a cache shows the saved list plus the calm
// rules note — never a red error, never fake cloud success.
function cachePath() {
  return path.join(app.getPath('userData'), 'launcher-cache.json');
}
function loadCache() {
  try { return social.loadLauncherCache(cachePath()); }
  catch (e) { return social.emptyLauncherCache(); }
}
function updateCache(mutator) {
  try {
    const cache = loadCache();
    mutator(cache);
    social.saveLauncherCache(cachePath(), cache);
    return cache;
  } catch (e) { return loadCache(); }
}
function clearAccountCache() {
  updateCache((cache) => { cache.friends = null; cache.chat = null; cache.create = null; });
}
function purgeCachedGame(id) {
  if (!id) return;
  updateCache((cache) => {
    if (cache.store) cache.store.games = cache.store.games.filter((g) => g.id !== id);
    if (cache.create) cache.create.games = cache.create.games.filter((g) => g.id !== id);
  });
}
function isCachedOnly(opts) { return !!(opts && opts.cachedOnly === true); }
// Keep the cache truthful after MY OWN mutation succeeds, so a
// later offline stale list never shows the pre-edit version, an
// unpublished game, or a deleted one. row is a renderer row
// (ownerUid stripped); my uid fills it back in for the cache.
function upsertCachedOwnGame(row) {
  if (!row || !row.id || !authState) return;
  if (typeof row.id === 'string' && row.id.indexOf('local-') === 0) return;
  const game = Object.assign({}, row, { ownerUid: authState.uid });
  updateCache((cache) => {
    if (cache.create && cache.create.uid === authState.uid) {
      cache.create.games = social.sanitizeCachedGames(
        [game].concat(cache.create.games.filter((g) => g.id !== row.id)), true);
      cache.create.savedAtMs = Date.now();
    }
    if (cache.store) {
      cache.store.games = row.published === true
        ? social.sanitizeCachedGames(
            [game].concat(cache.store.games.filter((g) => g.id !== row.id)), false)
        : cache.store.games.filter((g) => g.id !== row.id);
      cache.store.savedAtMs = Date.now();
    }
  });
}
// Store rows from the cache, library state recomputed fresh.
function cachedStoreResult(extra) {
  const cache = loadCache();
  const state = lgLoadLibrary();
  const cachedRows = cache.store ? cache.store.games.map((g) => lgLibraryRow(g, state.games[g.id] || null,
    !!(authState && g.ownerUid === authState.uid))) : [];
  return Object.assign({
    ok: true, rulesPending: false, fromCache: !!cache.store, stale: !!cache.store,
    savedAtMs: cache.store ? cache.store.savedAtMs : null,
    games: mergeBuiltinRows(cachedRows, state)
  }, extra || {});
}
function cachedFriendsResult(extra) {
  if (!authState) return null;
  const cache = loadCache();
  if (!cache.friends || cache.friends.uid !== authState.uid) return null;
  const now = Date.now();
  return Object.assign({
    ok: true, fromCache: true, stale: true, savedAtMs: cache.friends.savedAtMs,
    friends: cache.friends.friends.map((f) => ({
      uid: f.uid, username: f.username, bot: f.bot,
      // Saved presence is never replayed as live: bot label, or
      // an honest last-seen/unknown from the saved timestamp.
      presence: f.bot ? { label: 'Bot — plays in Blox only', kind: 'bot' }
        : social.presenceLabel(f.lastSeen ? { lastSeen: f.lastSeen } : null, null, now),
      lastSeen: f.lastSeen
    }))
  }, extra || {});
}
function cachedChatResult(friendUid, extra) {
  if (!authState || !friendUid) return null;
  const cache = loadCache();
  if (!cache.chat || cache.chat.uid !== authState.uid) return null;
  const thread = cache.chat.threads[friendUid];
  if (!thread) return null;
  return Object.assign({
    ok: true, fromCache: true, stale: true, savedAtMs: thread.savedAtMs,
    chatId: social.chatIdFor(authState.uid, friendUid), messages: thread.messages
  }, extra || {});
}
// ---- v2.5.18: settings, play history, real download tracking ----
// Local-only, per-computer state in userData, atomic .tmp+rename
// writes, corrupt/missing files read as defaults/empty — never a
// crash, never invented data. Settings: launcher-settings.json.
// Play history: launcher-play-history.json (a game is recorded only
// when its window actually opens — never on a button press that was
// refused). Downloads: in-memory entries fed by the real byte
// progress of Blox/Bloxnite and the real start/finish of launcher
// game packages (one small JSON fetch, so no byte progress exists
// for those and none is pretended). There is no queue: Blox,
// Bloxnite and launcher games can download at the same time, and
// the Downloads view lists whatever is really running. Cancel is
// real for Blox/Bloxnite (AbortController into update.downloadPage,
// .tmp deleted, prior copy untouched); launcher-game packages and
// the internal engine fetch are not cancellable and show no button.
const SETTINGS18_ACCENTS = ['blue', 'purple', 'green', 'orange', 'pink', 'red'];
const SETTINGS18_DEFAULTS = {
  accent: 'blue', density: 'comfortable',
  reduceMotion: false, autoRestartMode: 'silent',
  // v2.5.23: last-open Settings sidebar section.
  settingsSection: 'account',
  // v2.5.26: Christmas snow on the Library home (December only).
  christmasSnow26: true,
  // v2.5.33: games auto-fullscreen on play (default ON). Applies to
  // in-launcher games and the Blox/Lumilox/launcher-game windows;
  // tools (Lumicode, Crosshair Studio) are never forced fullscreen.
  autoFullscreenGames: true,
  // v2.5.56: realistic-graphics quality for launcher games.
  graphicsQuality56: 'high',
  // Added-to-Library game/app ids (Store -> Library persistence).
  addedLibrary45: []
};
const SETTINGS23_SECTIONS = ['account', 'transactions', 'plus', 'security', 'recovery', 'appearance', 'downloads', 'about'];
function settingsPath18() {
  return path.join(app.getPath('userData'), 'launcher-settings.json');
}
function playHistoryPath18() {
  return path.join(app.getPath('userData'), 'launcher-play-history.json');
}
function sanitizeSettings18(raw) {
  const o = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  return {
    accent: SETTINGS18_ACCENTS.indexOf(o.accent) !== -1 ? o.accent : SETTINGS18_DEFAULTS.accent,
    density: (o.density === 'compact' || o.density === 'comfortable') ? o.density : SETTINGS18_DEFAULTS.density,
    reduceMotion: o.reduceMotion === true,
    // 'silent' is the v2.5.4 behaviour and stays the default; 'ask'
    // only stops the automatic restart countdown — the update is
    // still sha256/size verified, backed up and rollback-safe, and
    // the Restart button finishes it whenever the player wants.
    autoRestartMode: o.autoRestartMode === 'ask' ? 'ask' : 'silent',
    settingsSection: SETTINGS23_SECTIONS.indexOf(o.settingsSection) !== -1 ? o.settingsSection : 'account',
    christmasSnow26: o.christmasSnow26 !== false,
    autoFullscreenGames: o.autoFullscreenGames !== false,
    graphicsQuality56: ['low','medium','high','ultra'].indexOf(o.graphicsQuality56) !== -1 ? o.graphicsQuality56 : 'high',
    addedLibrary45: Array.isArray(o.addedLibrary45) ? o.addedLibrary45.filter(function (x) { return typeof x === 'string' && x.length <= 80; }).slice(0, 500) : []
  };
}
function readJsonFile18(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; }
}
function writeJsonFile18(file, value) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
    fs.renameSync(tmp, file);
    return true;
  } catch (e) {
    try { fs.unlinkSync(file + '.tmp'); } catch (ignored) { /* no partial */ }
    return false;
  }
}
function loadSettings18() { return sanitizeSettings18(readJsonFile18(settingsPath18())); }
// ---- v2.5.33 auto-fullscreen games ----
function autoFullscreen33() {
  try { return loadSettings18().autoFullscreenGames !== false; } catch (e) { return true; }
}
// F11 toggles fullscreen in a game window; Esc exits fullscreen
// (the game keeps running windowed, a second Esc reaches the game).
function wireGameWindowFs33(win) {
  try {
    win.webContents.on('before-input-event', (e, input) => {
      try {
        if (!input || input.type !== 'keyDown' || win.isDestroyed()) return;
        const key = String(input.key || '').toLowerCase();
        if (key === 'f11') { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); }
        else if (key === 'escape' && win.isFullScreen()) { e.preventDefault(); win.setFullScreen(false); }
      } catch (err) { /* fullscreen keys must never crash a game */ }
    });
  } catch (e) {}
}
function maybeFullscreen33(win) {
  if (!win || win.isDestroyed()) return;
  wireGameWindowFs33(win);
  if (autoFullscreen33()) { try { win.setFullScreen(true); } catch (e) {} }
}
// A settings patch from the renderer: known keys only, and a known
// key with an invalid value refuses the whole patch (nothing is
// half-saved). Unknown keys are ignored, never stored.
function applySettingsPatch18(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: 'Those settings could not be read.' };
  }
  const next = loadSettings18();
  if ('accent' in patch) {
    if (SETTINGS18_ACCENTS.indexOf(patch.accent) === -1) return { ok: false, error: 'Pick one of the accent colours shown.' };
    next.accent = patch.accent;
  }
  if ('density' in patch) {
    if (patch.density !== 'compact' && patch.density !== 'comfortable') return { ok: false, error: 'Density is Comfortable or Compact.' };
    next.density = patch.density;
  }
  if ('reduceMotion' in patch) {
    if (typeof patch.reduceMotion !== 'boolean') return { ok: false, error: 'Reduce motion is on or off.' };
    next.reduceMotion = patch.reduceMotion;
  }
  if ('autoRestartMode' in patch) {
    if (patch.autoRestartMode !== 'silent' && patch.autoRestartMode !== 'ask') return { ok: false, error: 'Launcher updates restart automatically or wait for you.' };
    next.autoRestartMode = patch.autoRestartMode;
  }
  if ('settingsSection' in patch) {
    if (SETTINGS23_SECTIONS.indexOf(patch.settingsSection) === -1) return { ok: false, error: 'Pick a Settings section shown.' };
    next.settingsSection = patch.settingsSection;
  }
  if ('christmasSnow26' in patch) {
    if (typeof patch.christmasSnow26 !== 'boolean') return { ok: false, error: 'Christmas snow is on or off.' };
    next.christmasSnow26 = patch.christmasSnow26;
  }
  if ('autoFullscreenGames' in patch) {
    if (typeof patch.autoFullscreenGames !== 'boolean') return { ok: false, error: 'Auto-fullscreen games is on or off.' };
    next.autoFullscreenGames = patch.autoFullscreenGames;
  }
  if ('graphicsQuality56' in patch) {
    if (['low','medium','high','ultra'].indexOf(patch.graphicsQuality56) === -1) return { ok: false, error: 'Graphics quality is Low, Medium, High or Ultra.' };
    next.graphicsQuality56 = patch.graphicsQuality56;
  }
  if ('addedLibrary45' in patch) {
    if (!Array.isArray(patch.addedLibrary45) || patch.addedLibrary45.some(function (x) { return typeof x !== 'string' || x.length > 80; })) return { ok: false, error: 'Library list could not be read.' };
    next.addedLibrary45 = Array.from(new Set(patch.addedLibrary45)).slice(0, 500);
  }
  if (!writeJsonFile18(settingsPath18(), next)) {
    return { ok: false, error: 'Could not save settings on this computer — try again.' };
  }
  // Switching to "ask" also drops a deferred automatic restart that
  // was already waiting for a game window to close.
  if (next.autoRestartMode === 'ask') pendingAutoRestart = false;
  return { ok: true, settings: next };
}
function validPlayId18(id) {
  return (typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id)) ? id : null;
}
function sanitizePlayHistory18(raw) {
  const games = (raw && typeof raw === 'object' && raw.games && typeof raw.games === 'object')
    ? raw.games : {};
  const out = {};
  Object.keys(games).forEach((id) => {
    const clean = validPlayId18(id);
    const g = games[id];
    if (!clean || !g || typeof g !== 'object') return;
    const at = (typeof g.lastPlayedAtMs === 'number' && isFinite(g.lastPlayedAtMs) && g.lastPlayedAtMs > 0)
      ? Math.floor(g.lastPlayedAtMs) : null;
    if (!at) return;
    out[clean] = {
      lastPlayedAtMs: at,
      playCount: (typeof g.playCount === 'number' && g.playCount > 0) ? Math.floor(g.playCount) : 1,
      name: (typeof g.name === 'string' && g.name.trim()) ? g.name.trim().slice(0, 80) : clean
    };
  });
  return { games: out };
}
function loadPlayHistory18() { return sanitizePlayHistory18(readJsonFile18(playHistoryPath18())); }
function playHistoryList18(history) {
  const h = history || loadPlayHistory18();
  return Object.keys(h.games).map((id) => Object.assign({ id: id }, h.games[id]))
    .sort((a, b) => b.lastPlayedAtMs - a.lastPlayedAtMs);
}
function recordPlay18(id, name, nowMs) {
  const clean = validPlayId18(id);
  if (!clean) return null;
  const now = (typeof nowMs === 'number' && nowMs > 0) ? nowMs : Date.now();
  const h = loadPlayHistory18();
  const prev = h.games[clean];
  h.games[clean] = {
    lastPlayedAtMs: now,
    playCount: (prev ? prev.playCount : 0) + 1,
    name: (typeof name === 'string' && name.trim()) ? name.trim().slice(0, 80)
      : (prev ? prev.name : clean)
  };
  // Keep the newest 200 so the file can never grow without bound.
  const ids = Object.keys(h.games);
  if (ids.length > 200) {
    ids.sort((a, b) => h.games[b].lastPlayedAtMs - h.games[a].lastPlayedAtMs);
    ids.slice(200).forEach((old) => { delete h.games[old]; });
  }
  writeJsonFile18(playHistoryPath18(), h);
  try {
    if (launcherWindow && !launcherWindow.isDestroyed()) {
      launcherWindow.webContents.send('launcher:play-history', { games: playHistoryList18(h) });
    }
  } catch (e) { /* history must never break Play */ }
  return h.games[clean];
}
// ---- Downloads (this session; finished ones stay listed until the
// launcher closes, labelled with when they finished) ----
let downloads18 = {};           // id -> entry (renderer-safe shape)
let downloadControllers18 = {}; // id -> AbortController (Blox/Bloxnite)
let downloadsSentAt18 = 0;
function downloadsList18() {
  return Object.keys(downloads18).map((id) => downloads18[id]).sort((a, b) => {
    const aa = a.state === 'downloading' ? 0 : 1;
    const bb = b.state === 'downloading' ? 0 : 1;
    return aa !== bb ? aa - bb : (b.startedAtMs || 0) - (a.startedAtMs || 0);
  });
}
function sendDownloads18(force) {
  const now = Date.now();
  if (!force && now - downloadsSentAt18 < 500) return; // chunk feeds are chatty; 2/s keeps Cancel clickable
  downloadsSentAt18 = now;
  try {
    if (launcherWindow && !launcherWindow.isDestroyed()) {
      launcherWindow.webContents.send('launcher:downloads', { downloads: downloadsList18() });
    }
  } catch (e) { /* the feed must never break a download */ }
}
function startDownloadEntry18(id, name, opts) {
  const o = opts || {};
  downloads18[id] = {
    id: id, name: name || id, kind: o.kind || 'game',
    state: 'downloading', cancellable: o.cancellable === true,
    percent: (o.kind === 'launcher-game') ? null : 0,
    received: 0, total: (typeof o.total === 'number' && o.total > 0) ? o.total : null,
    speedBps: null, etaSeconds: null,
    startedAtMs: Date.now(), finishedAtMs: null,
    message: o.message || 'Downloading…'
  };
  sendDownloads18(true);
  return downloads18[id];
}
function progressDownload18(id, received, total) {
  const e = downloads18[id];
  if (!e || e.state !== 'downloading') return;
  const now = Date.now();
  const r = (typeof received === 'number' && received >= 0) ? received : 0;
  if (r < e.received) e.startedAtMs = now; // a retry restarts from byte 0 — so does the speed clock
  e.received = r;
  if (typeof total === 'number' && total > 0) e.total = total;
  const st = update.downloadStats(e.received, e.total, e.startedAtMs, now);
  e.percent = st.percent; e.speedBps = st.speedBps; e.etaSeconds = st.etaSeconds;
  sendDownloads18(st.percent === 100);
}
function finishDownload18(id, state, message) {
  const e = downloads18[id];
  delete downloadControllers18[id];
  if (!e) return;
  e.state = state; // 'done' | 'error' | 'cancelled'
  e.cancellable = false;
  e.finishedAtMs = Date.now();
  e.speedBps = null; e.etaSeconds = state === 'done' ? 0 : null;
  if (state === 'done' && e.total) { e.received = e.total; e.percent = 100; }
  if (message) e.message = message;
  // This session only, bounded: active downloads always stay.
  const done = downloadsList18().filter((d) => d.state !== 'downloading');
  done.slice(12).forEach((d) => { delete downloads18[d.id]; });
  sendDownloads18(true);
}
function handleGetSettings18() {
  let cacheBytes = null;
  try { cacheBytes = fs.statSync(cachePath()).size; } catch (e) { cacheBytes = null; }
  return {
    ok: true, settings: loadSettings18(), launcherVersion: LAUNCHER_VERSION,
    accents: SETTINGS18_ACCENTS.slice(),
    paths: {
      userData: app.getPath('userData'),
      blox: userPageDir(), bloxnite: userBloxniteDir(),
      launcherGames: lgPackagesDir(), cacheFile: cachePath()
    },
    cacheBytes: cacheBytes
  };
}
function handleClearCache18() {
  // ONLY the last-good list cache (launcher-cache.json). Never the
  // session, the saved sign-in token, downloads, the Library, local
  // drafts, settings or play history.
  try { fs.unlinkSync(cachePath()); } catch (e) {
    try { if (fs.existsSync(cachePath())) return { ok: false, error: 'Could not clear the saved lists — try again.' }; }
    catch (ignored) { /* gone enough */ }
  }
  return { ok: true, message: 'Saved lists cleared. Your sign-in, downloads, Library and drafts were not touched — lists will load fresh next time.' };
}
function handleCancelDownload18(payload) {
  const id = payload && payload.id;
  if (id !== 'blox' && id !== 'bloxnite') {
    return { ok: false, error: 'Only a Blox or Bloxnite download can be cancelled — launcher games are one small package.' };
  }
  const entry = downloads18[id];
  const controller = downloadControllers18[id];
  if (!entry || entry.state !== 'downloading' || !controller) {
    return { ok: false, error: 'That download is not running any more.' };
  }
  if (!entry.cancellable) {
    return { ok: false, error: 'That download is finishing something a game needs, so it cannot be cancelled.' };
  }
  try { controller.abort(); } catch (e) { /* already aborted */ }
  return { ok: true, message: 'Cancelling the ' + entry.name + ' download…' };
}

// One section failing must never reject IPC or blank the page:
// every handle() is wrapped, a throw becomes that section's
// calm { ok:false } result. fire() does the same for .on()
// async work so main never emits an unhandled rejection.
function safeHandle(channel, fn, fallback) {
  ipcMain.handle(channel, async (event, payload) => {
    try { return await fn(event, payload); }
    catch (e) {
      return fallback ? fallback()
        : { ok: false, kind: 'server', error: "That didn't work right now — try again in a bit." };
    }
  });
}
function fire(fn) {
  try {
    const r = fn();
    if (r && typeof r.catch === 'function') r.catch(() => {});
  } catch (e) { /* a background check must never crash the launcher */ }
}

// ---- Self-update (v2.4) ----
// The launcher's OWN update, on its own channel
// ('launcher:update-status', { launcherVersion, remoteVersion,
// state, patchSize, percent, message }) — deliberately separate
// from the Blox page check/download above, with its own guard flag
// (launcherUpdating), so the two never interfere. States:
// 'checking' | 'up-to-date' | 'available' | 'downloading' |
// 'ready' | 'failed' | 'runtime-mismatch' | 'unchecked'.
// 'ready' means the patch is applied and a restart finishes it;
// the running process keeps the old code in memory until then.
let launcherUpdating = false;
let launcherRemote = null; // last parsed VERSION file, or null
let launcherUpdateState = {
  launcherVersion: LAUNCHER_VERSION,
  remoteVersion: null,
  state: 'unknown',
  patchSize: null,
  percent: null,
  autoRestart: false,
  notes: [],
  popupShow: false,
  message: ''
};
// v2.5.31: update popups. Snoozes persist per version/pack in
// userData so Later/Remind never nag again until they expire;
// a manual Check always shows the popup. Works signed out.
function updateSnoozePath31(){ return path.join(app.getPath('userData'),'update-popup.json'); }
function loadSnoozes31(){ try{return updatePopup31.sanitizeSnoozes(JSON.parse(fs.readFileSync(updateSnoozePath31(),'utf8')))}catch(e){return{}} }
function saveSnooze31(key,choice){ const s=loadSnoozes31(); s[key]=updatePopup31.snoozeUntil(choice,Date.now());
  try{fs.mkdirSync(path.dirname(updateSnoozePath31()),{recursive:true});fs.writeFileSync(updateSnoozePath31(),JSON.stringify(s,null,1))}catch(e){} return s[key]; }
function popupAllowed31(key,force){ return updatePopup31.shouldShowPopup(loadSnoozes31(),key,Date.now(),!!force); }
function sendPackPopup31(pack,force){ if(!popupAllowed31('pack:'+pack.id+':'+pack.toVersion,force)) return false;
  try{ if(launcherWindow&&!launcherWindow.isDestroyed()) launcherWindow.webContents.send('launcher:update-popup',
    {kind:'pack',id:pack.id,fromVersion:pack.fromVersion,toVersion:pack.toVersion,size:pack.size||null}); }catch(e){} return true; }

// v2.5.4 — automatic updates ("Don't ask me to update just do it"):
// the launch check downloads + applies a newer patch by itself, and
// the renderer restarts after a 5-second countdown the user can
// cancel with any click or keypress. The countdown only ever starts
// from the AUTOMATIC path (a manual Download tap still ends at
// 'ready' + the Restart button, no countdown). Guards, all
// main-process side:
//  - a game window open (Blox or Bloxnite) or a game download in
//    progress DEFERS the restart: pendingAutoRestart is set and the
//    countdown starts when the window closes / the download finishes;
//  - a sign-in / create-account / username-or-email change in
//    progress, or the Google popup (authWindow) open, leaves the
//    restart to the button entirely — no deferred restart. (The game
//    guards say "start the countdown when it clears"; the auth guard
//    says "leave the restart to the button" — different wording,
//    different behavior, on purpose.)
//  - a runtime mismatch never auto-downloads at all (as before).
// autoRestart rides on the update state ('ready' + autoRestart:
// true) and the renderer owns the visible countdown; the main
// process only ever flips the flag, and the renderer cancels it with
// 'launcher:cancel-auto-restart'.
let pendingAutoRestart = false;
let authFlowInProgress = false;

// v2.5.4 — is anything running that an automatic restart must not
// interrupt? A game window open (Blox or Bloxnite) or a game
// download in progress. (Sign-in flows are NOT here: they are
// checked once, at ready-time, in decideAutoRestart — they leave
// the restart to the button instead of deferring it.)
function isGameBusy() {
  return (gameWindow && !gameWindow.isDestroyed())
    || (bloxniteWindow && !bloxniteWindow.isDestroyed())
    || (typeof lgPlayWindow !== 'undefined' && lgPlayWindow && !lgPlayWindow.isDestroyed())
    || (typeof lgSplashWindow !== 'undefined' && lgSplashWindow && !lgSplashWindow.isDestroyed())
    || (typeof lgLaunch !== 'undefined' && !!lgLaunch)
    || downloading || bloxniteDownloading || lgDownloadingIds.size > 0;
}

// v2.5.4 — the update is applied; decide whether the automatic
// restart countdown may start. Only the automatic path ever starts
// one (a manual Download tap ends at 'ready' + the Restart button,
// exactly as before). An auth flow in progress (or the Google popup
// open) leaves the restart to the button entirely; a game window
// open or a game download running defers it until the game window
// closes / the download finishes.
function decideAutoRestart(fromAutoPath, newVersion) {
  pendingAutoRestart = false;
  let autoRestart = false;
  // v2.5.18 Settings: "ask" leaves the restart to the Restart
  // button (like a manual download). Default 'silent' keeps the
  // exact v2.5.4 behaviour; verification/backup/rollback and every
  // busy guard are untouched either way.
  fromAutoPath = false; // v2.5.31: restart is a popup prompt, never silent
  if (fromAutoPath && !authFlowInProgress && !(authWindow && !authWindow.isDestroyed())) {
    if (isGameBusy()) {
      pendingAutoRestart = true;
    } else {
      autoRestart = true;
    }
  }
  sendLauncherUpdate({
    state: 'ready',
    percent: 100,
    popupShow: true,
    autoRestart: autoRestart,
    message: 'Launcher v' + newVersion + ' is ready — restart to finish updating.'
  });
}

// v2.5.4 — a guard just cleared: if a deferred automatic restart is
// waiting and nothing is busy any more (and no auth flow started
// since), start the countdown now by flipping autoRestart on the
// ready state. Called from the game-window 'closed' handlers and
// from the game-download finally blocks.
function maybeStartAutoRestart() {
  if (!pendingAutoRestart) return;
  if (loadSettings18().autoRestartMode === 'ask') { pendingAutoRestart = false; return; }
  if (launcherUpdateState.state !== 'ready') { pendingAutoRestart = false; return; }
  if (isGameBusy()) return;
  if (authFlowInProgress || (authWindow && !authWindow.isDestroyed())) {
    // An auth flow started while the restart was deferred: the
    // restart is left to the button now, not deferred again.
    pendingAutoRestart = false;
    return;
  }
  pendingAutoRestart = false;
  sendLauncherUpdate({ autoRestart: true });
}

// v2.5.4 — run an auth handler with the auth-flow flag held: while
// it is set, an automatic restart never starts (see
// decideAutoRestart). The flag clears when the handler resolves,
// whatever it returns.
async function withAuthFlow(fn) {
  authFlowInProgress = true;
  try { return await fn(); } finally { authFlowInProgress = false; }
}

function sendLauncherUpdate(patch) {
  launcherUpdateState = Object.assign({}, launcherUpdateState, patch);
  try {
    if (launcherWindow && !launcherWindow.isDestroyed()) {
      launcherWindow.webContents.send('launcher:update-status', launcherUpdateState);
    }
  } catch (e) { /* the update feed must never break the window */ }
}

function stillOnMessage() {
  return "You're still on v" + LAUNCHER_VERSION + ' — nothing changed.';
}

// Read the VERSION file: from disk in test mode, fetched (10 s
// timeout) otherwise. Throws on any failure — the caller turns it
// into the quiet honest "couldn't check" status, never a crash and
// never a fake "up to date".
async function fetchLauncherVersionFile() {
  if (TEST_UPDATE_PATH) {
    const text = fs.readFileSync(TEST_UPDATE_PATH, 'utf8');
    return selfupdate.parseVersionFile(text);
  }
  const res = await social.fetchWithRetry(VERSION_URL, { redirect: 'follow' }, 6000, true);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return selfupdate.parseVersionFile(await res.text());
}

// Where a patch comes from: an http(s) URL normally; in test mode
// a file:// URL or a local path (bare relative paths resolve
// against the VERSION file's folder, so a test VERSION + patch can
// sit side by side).
function resolvePatchSource(patchUrl) {
  if (typeof patchUrl === 'string' && patchUrl.startsWith('file://')) {
    return { kind: 'file', path: fileURLToPath(patchUrl) };
  }
  if (typeof patchUrl === 'string' && (patchUrl.startsWith('/') || /^[A-Za-z]:[\\/]/.test(patchUrl))) {
    return { kind: 'file', path: patchUrl };
  }
  if (TEST_UPDATE_PATH && typeof patchUrl === 'string' && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(patchUrl)) {
    return { kind: 'file', path: path.resolve(path.dirname(TEST_UPDATE_PATH), patchUrl) };
  }
  return { kind: 'http', url: patchUrl };
}

// Check the launcher's own update. Runs on launch INDEPENDENT of
// sign-in (no Blox account is needed to check the launcher) and on
// demand. Offline / missing VERSION / bad VERSION file → quiet
// honest 'unchecked', NOT an error dialog, NOT "up to date".
// autoDownload (v2.5.4): only the LAUNCH check passes true — when it
// finds a newer version it downloads the patch by itself, no button
// press. A manual check only ever reports 'available' and leaves the
// Download button to the user.
async function checkLauncherUpdate(autoDownload, forcePopup) {
  if (launcherUpdating) return; // a patch download is running — don't re-check under it
  pendingAutoRestart = false; // a fresh check supersedes any deferred restart
  sendLauncherUpdate({ state: 'checking', percent: null, autoRestart: false, message: 'Checking for launcher updates…' });
  let remote;
  try {
    remote = await fetchLauncherVersionFile();
  } catch (e) {
    const detail = TEST_UPDATE_PATH && e && e.message ? ' Test VERSION file problem: ' + e.message : '';
    // A previously-found update stays honestly available when a
    // re-check fails — the failure does not erase known state.
    if (launcherRemote && selfupdate.compareSemver(launcherRemote.version, LAUNCHER_VERSION) > 0
        && launcherRemote.runtime === process.versions.electron) {
      sendLauncherUpdate({
        state: 'available',
        remoteVersion: launcherRemote.version,
        message: "Couldn't re-check for updates — launcher v" + launcherRemote.version +
          ' was available last check. You can still download it.'
      });
      return;
    }
    sendLauncherUpdate({
      state: 'unchecked',
      remoteVersion: launcherRemote ? launcherRemote.version : null,
      patchSize: null,
      message: "Couldn't check for updates (you're on v" + LAUNCHER_VERSION + ').' + detail
    });
    return;
  }
  launcherRemote = remote;
  if (selfupdate.compareSemver(remote.version, LAUNCHER_VERSION) <= 0) {
    sendLauncherUpdate({
      state: 'up-to-date',
      remoteVersion: remote.version,
      patchSize: null,
      message: 'Launcher is up to date (v' + LAUNCHER_VERSION + ').'
    });
    return;
  }
  // A patch only ever covers the same Electron runtime. A runtime
  // change needs the full download this once — say so plainly and
  // never attempt a partial update across it.
  if (remote.runtime !== process.versions.electron) {
    sendLauncherUpdate({
      state: 'runtime-mismatch',
      remoteVersion: remote.version,
      patchSize: null,
      notes: remote.notes || [],
      popupShow: popupAllowed31('launcher:' + remote.version, forcePopup),
      message: 'Launcher v' + remote.version + ' needs a new Electron, so it needs the full download this once — a patch can\'t cover that.'
    });
    return;
  }
  // The patch size, so Jeffery sees it is KBs, not MBs. A HEAD
  // Content-Length for a real URL; the local file's size in test
  // mode. Unknown size is honestly unknown — never guessed.
  let patchSize = null;
  const src = resolvePatchSource(remote.patchUrl);
  if (src.kind === 'file') {
    try { patchSize = fs.statSync(src.path).size; } catch (e) { patchSize = null; }
  } else {
    patchSize = await update.fetchDownloadSize(remote.patchUrl);
  }
  sendLauncherUpdate({
    state: 'available',
    remoteVersion: remote.version,
    patchSize: patchSize,
    notes: remote.notes || [],
    popupShow: popupAllowed31('launcher:' + remote.version, forcePopup),
    autoRestart: false,
    message: 'Launcher v' + remote.version + ' is available — a small patch' +
      (patchSize ? ' (' + update.formatBytes(patchSize) + ')' : '') + ', not the full download.'
  });
  // v2.5.31: any update pops up (launch + periodic + manual).
  // Update Now in the popup starts the download; Later/Remind
  // snooze this version. Nothing downloads silently any more.
}

// Download + verify + apply the launcher patch. The patch goes to a
// userData temp file, is verified (sha256 + size) BEFORE anything
// is touched, then applyPatch backs the current code up and applies
// it. The update takes effect on restart only — the running
// process keeps the old code in memory. On ANY failure the old
// version stays in place and the status says so honestly.
// isAuto (v2.5.4): true only when the launch check started this
// download by itself — only then may the ready state start the
// automatic-restart countdown (see decideAutoRestart). A manual
// Download tap passes nothing and ends at 'ready' + the Restart
// button, exactly as before.
async function downloadLauncherUpdate(isAuto) {
  if (launcherUpdating) return;
  if (!launcherRemote) {
    await checkLauncherUpdate();
    if (!launcherRemote) return; // check already reported honestly
  }
  const remote = launcherRemote;
  if (selfupdate.compareSemver(remote.version, LAUNCHER_VERSION) <= 0) {
    sendLauncherUpdate({ state: 'up-to-date', remoteVersion: remote.version, message: 'Launcher is up to date (v' + LAUNCHER_VERSION + ').' });
    return;
  }
  if (remote.runtime !== process.versions.electron) {
    sendLauncherUpdate({
      state: 'runtime-mismatch',
      remoteVersion: remote.version,
      message: 'Launcher v' + remote.version + ' needs a new Electron, so it needs the full download this once — a patch can\'t cover that.'
    });
    return;
  }
  launcherUpdating = true;
  const tmpPath = path.join(app.getPath('userData'), 'launcher-update.tmp');
  try {
    sendLauncherUpdate({
      state: 'downloading',
      popupShow: true,
      percent: 0,
      message: 'Downloading launcher v' + remote.version + ' patch…'
    });
    const src = resolvePatchSource(remote.patchUrl);
    let received = 0;
    let total = null;
    if (src.kind === 'file') {
      fs.copyFileSync(src.path, tmpPath);
      received = fs.statSync(tmpPath).size;
      total = received;
      sendLauncherUpdate({
        state: 'downloading',
        percent: 100,
        message: 'Downloading launcher v' + remote.version + ' patch — 100% (' + update.formatBytes(received) + ')'
      });
    } else {
      const stats = await update.downloadPage(remote.patchUrl, tmpPath, (percent, rec, tot) => {
        const sizeTxt = tot ? ' · ' + update.formatBytes(rec) + ' of ' + update.formatBytes(tot) : '';
        sendLauncherUpdate({
          state: 'downloading',
          percent: percent,
          message: 'Downloading launcher v' + remote.version + ' patch' +
            (typeof percent === 'number' ? ' — ' + percent + '%' + sizeTxt : '…')
        });
      });
      received = stats.received;
      total = stats.total;
    }
    // Verify BEFORE touching appDir: sha256 must match the VERSION
    // file, and the size must match when a size is known (HEAD size
    // if we have it, else the Content-Length the download reported).
    const expectedSize = (typeof launcherUpdateState.patchSize === 'number')
      ? launcherUpdateState.patchSize : total;
    const verified = selfupdate.verifyPatch(tmpPath, remote.sha256, expectedSize);
    if (!verified.ok) {
      sendLauncherUpdate({
        state: 'failed',
        popupShow: true,
        percent: null,
        message: 'Launcher update failed: ' + verified.reason + '. ' + stillOnMessage()
      });
      return;
    }
    const backupDir = path.join(app.getPath('userData'), 'launcher-backup-v' + LAUNCHER_VERSION);
    const applied = selfupdate.applyPatch(__dirname, tmpPath, backupDir);
    if (!applied.ok) {
      sendLauncherUpdate({
        state: 'failed',
        popupShow: true,
        percent: null,
        message: 'Launcher update failed: ' + applied.reason + '. ' + stillOnMessage()
      });
      return;
    }
    // v2.5.4: the ready state is sent exactly once, by
    // decideAutoRestart — only the automatic path may start the
    // restart countdown; a manual Download tap stays at 'ready' +
    // the Restart button, exactly as before.
    decideAutoRestart(isAuto === true, applied.version);
  } catch (e) {
    sendLauncherUpdate({
      state: 'failed',
      popupShow: true,
      percent: null,
      message: 'Launcher update failed: ' + ((e && e.message) || 'download error') + '. ' + stillOnMessage()
    });
  } finally {
    try { fs.unlinkSync(tmpPath); } catch (ignored) { /* temp already gone */ }
    launcherUpdating = false;
  }
}

// Restart so the applied patch takes effect. relaunch() + exit()
// is the only way the new code loads — never hot-swap.
function restartLauncher() {
  try { app.relaunch(); } catch (e) { /* fall through to exit */ }
  app.exit();
}

// ---- Sign-in (v2.2) ----
// Email/password against the real Blox Firebase project. Wrong
// password errors immediately and honestly (the REST call answers at
// once) — no silent hang. On success the username comes from the
// user's Blox profile, the session is saved, and the library is
// populated by the update check.
async function handleSignIn(event, creds) {
  const email = (creds && typeof creds.email === 'string') ? creds.email.trim() : '';
  const password = (creds && typeof creds.password === 'string') ? creds.password : '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Enter a valid email address.' };
  if (password.length < 6) return { ok: false, error: 'Password needs at least 6 characters.' };
  try {
    const user = await auth.signInWithEmail(email, password);
    const profileName = await auth.fetchProfileUsername(user.uid, user.idToken);
    // v2.5.23: profile read is best-effort (quota/network -> null);
    // fall back to the last session's username for this account so
    // entry never blocks on a degraded read.
    let cachedName23 = null;
    if (!profileName) {
      try {
        const prev = auth.loadSession(app.getPath('userData'));
        if (prev && prev.uid === user.uid && prev.username) cachedName23 = prev.username;
      } catch (e) { /* no cached session */ }
    }
    const username = auth.resolveUsername(profileName || cachedName23, user.displayName, user.email);
    // v2.5.22: 2FA gate before the session exists. v2.3 single
    // sign-on: keep the refresh token so a later Play can open
    // Blox already signed in. The password is NOT kept.
    return await gateSignIn22({
      uid: user.uid, username: username, email: user.email,
      tokenRecord: user.refreshToken ? {
        refreshToken: user.refreshToken, uid: user.uid, email: user.email,
        displayName: user.displayName, photoURL: null, emailVerified: false,
        providerId: 'password', providerData: null, createdAt: null, lastLoginAt: null,
        savedAt: Date.now()
      } : null
    }, user.idToken);
  } catch (e) {
    return { ok: false, error: (e && e.message) || "Couldn't sign in — check your connection and try again." };
  }
}

// Create a Blox account from the launcher's own Create Account page
// (v2.5): email + username + password + confirm password. The account
// is created against the REAL blox-b273c backend, not local text:
//   1. the username is validated the same way Blox does, and its
//      availability is checked with the page's own profiles query —
//      taken refuses with a free suggestion; an uncheckable name
//      refuses rather than guessing (two simultaneous claims can
//      still collide, same as on the website);
//   2. Firebase Auth REST sign-up, with the username as displayName;
//   3. a minimal Firestore profile doc (username + email only — see
//      auth.createProfileDoc for why nothing else is fabricated).
// On success the new account is signed straight in (session +
// refresh token saved, same as sign-in) and the library opens. If
// the profile step fails AFTER the Auth account exists, the error
// says so and carries accountCreated: true — the account IS real and
// signing in with the same email/password finishes the setup on the
// Blox site; nothing is pretended away.
async function handleCreateAccount(event, fields) {
  if (authState) return { ok: false, error: "You're already signed in." };
  const email = (fields && typeof fields.email === 'string') ? fields.email.trim() : '';
  const usernameRaw = (fields && typeof fields.username === 'string') ? fields.username : '';
  const password = (fields && typeof fields.password === 'string') ? fields.password : '';
  const confirm = (fields && typeof fields.confirmPassword === 'string') ? fields.confirmPassword : '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Enter a valid email address.' };
  const valid = auth.validateUsername(usernameRaw);
  if (!valid.ok) return { ok: false, error: valid.error };
  const username = valid.name;
  if (password.length < 6) return { ok: false, error: 'Password needs at least 6 characters.' };
  if (password !== confirm) return { ok: false, error: "Passwords don't match." };
  try {
    const taken = await auth.isUsernameTaken(username, null);
    if (taken === null) return { ok: false, error: "Couldn't check whether that username is free right now — try again in a bit." };
    if (taken === true) {
      const suggestion = await auth.suggestUsername(username, null);
      return { ok: false, error: 'That username is already taken.', suggestion: suggestion || undefined };
    }
    const user = await auth.signUpWithEmail(email, password, username);
    try {
      await auth.createProfileDoc(user.uid, user.idToken, username, user.email);
    } catch (e) {
      return { ok: false, accountCreated: true, error: 'Your account was created, but the profile didn\'t save — sign in with the same email and password and Blox will finish setting it up.' };
    }
    return completeSignIn22({
      uid: user.uid, username: username, email: user.email,
      tokenRecord: user.refreshToken ? {
        refreshToken: user.refreshToken, uid: user.uid, email: user.email,
        displayName: user.displayName, photoURL: null, emailVerified: false,
        providerId: 'password', providerData: null, createdAt: null, lastLoginAt: null,
        savedAt: Date.now()
      } : null
    });
  } catch (e) {
    return { ok: false, error: (e && e.message) || "Couldn't create the account — check your connection and try again." };
  }
}

// The Google sign-in window: it loads the live Blox site itself, so
// the site's own "Sign in with Google" runs on an authorized Firebase
// domain exactly as on the web. The window's preload watches the
// site's Firebase session and reports back the moment it appears.
// Closing the window without signing in is a no-op — the launcher
// stays on its login screen.
function openGoogleSignIn() {
  if (authState) return; // already in — nothing to do
  if (authWindow && !authWindow.isDestroyed()) {
    authWindow.focus();
    return;
  }
  const win = new BrowserWindow({
    width: 1000,
    height: 720,
    minWidth: 800,
    minHeight: 560,
    resizable: true,
    title: 'Sign in to Blox',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, 'auth-preload.js')
    }
  });
  authWindow = win;
  // v2.5.4: the Google popup is an auth flow in progress — an
  // automatic restart never starts while it is open (see
  // decideAutoRestart). The flag clears when the window closes.
  authFlowInProgress = true;
  // The site's Google sign-in opens a popup (the Firebase auth
  // handler) — allow it, same as the game window. The popup is the
  // Google/OAuth flow itself, not a new Blox window.
  win.webContents.setWindowOpenHandler(() => ({ action: 'allow' }));
  win.loadURL(SITE_URL);
  win.on('closed', () => { authWindow = null; authFlowInProgress = false; });
}

// The site's session appeared in the auth window: finish the launcher
// sign-in from it. The ID token is used once, here, to read the Blox
// username — it is never stored. If the profile read fails, the
// displayName fallback still signs the user in.
// v2.3: the payload also carries the refresh token + the profile
// facts single sign-on needs (providerData, createdAt, lastLoginAt,
// photoURL, emailVerified) — saved in userData next to the session so
// a later Play can open Blox already signed in as this Google
// account. A payload without a refresh token still signs the launcher
// in; Play just falls back to signed-out, honestly.
async function handleGoogleDone(payload) {
  if (authState) {
    if (authWindow && !authWindow.isDestroyed()) authWindow.close();
    return;
  }
  const parsed = payload && typeof payload.uid === 'string' && payload.uid
    && typeof payload.idToken === 'string' && payload.idToken
    ? {
      uid: payload.uid, email: payload.email || null, displayName: payload.displayName || null, idToken: payload.idToken,
      refreshToken: (typeof payload.refreshToken === 'string' && payload.refreshToken) ? payload.refreshToken : null,
      photoURL: (typeof payload.photoURL === 'string') ? payload.photoURL : null,
      emailVerified: payload.emailVerified === true,
      providerData: Array.isArray(payload.providerData) ? payload.providerData : null,
      createdAt: (typeof payload.createdAt === 'string') ? payload.createdAt : null,
      lastLoginAt: (typeof payload.lastLoginAt === 'string') ? payload.lastLoginAt : null
    }
    : null;
  if (!parsed) return; // not a usable sign-in — keep waiting
  const profileName = await auth.fetchProfileUsername(parsed.uid, parsed.idToken);
  const username = auth.resolveUsername(profileName, parsed.displayName, parsed.email);
  if (authWindow && !authWindow.isDestroyed()) authWindow.close();
  // v2.5.22: Google sign-in goes through the same 2FA gate; the
  // login screen shows the code box when it is required.
  await gateSignIn22({
    uid: parsed.uid, username: username, email: parsed.email || '',
    tokenRecord: parsed.refreshToken ? {
      refreshToken: parsed.refreshToken, uid: parsed.uid, email: parsed.email || '',
      displayName: parsed.displayName || '', photoURL: parsed.photoURL,
      emailVerified: parsed.emailVerified, providerId: 'google.com',
      providerData: parsed.providerData, createdAt: parsed.createdAt,
      lastLoginAt: parsed.lastLoginAt, savedAt: Date.now()
    } : null
  }, parsed.idToken);
  if (pendingTwoFactor22) {
    try {
      if (launcherWindow && !launcherWindow.isDestroyed()) {
        launcherWindow.webContents.send('launcher:two-factor-required', { username: username });
        launcherWindow.focus();
      }
    } catch (e) { /* renderer also checks on auth feed */ }
  }
}

// ---- Single sign-on at Play (v2.3) ----
// Exchange the saved refresh token for a fresh ID token and build
// the Firebase localStorage user JSON for the next game window.
// Returns { outcome, username } where outcome is:
//   'signed-in' — payload set; the game opens as the launcher account.
//   'no-token' — no refresh token on file (a session saved by v2.2,
//     or a sign-in that carried no token): Play works as in v2.2,
//     the game opens signed out.
//   'exchange-failed' — offline / timeout / anything transient:
//     Play still opens (the downloaded copy works offline), signed out.
//   'revoked' — the saved sign-in is dead (token expired, revoked,
//     account disabled): the token file is cleared and the user is
//     asked to sign in again. The game still opens, signed out.
// A failed exchange NEVER blocks Play and NEVER crashes the launcher.
async function prepareGameSSO() {
  const displayName = authState ? authState.username : null;
  const rec = auth.loadRefreshToken(app.getPath('userData'));
  if (!rec) return { outcome: 'no-token', username: displayName };
  try {
    const ex = await auth.exchangeRefreshToken(rec.refreshToken);
    ssoPayload = auth.buildAuthUserJSON({
      uid: rec.uid, email: rec.email, displayName: rec.displayName,
      photoURL: rec.photoURL, emailVerified: rec.emailVerified,
      providerId: rec.providerId, providerData: rec.providerData,
      createdAt: rec.createdAt, lastLoginAt: rec.lastLoginAt,
      accessToken: ex.idToken, refreshToken: ex.refreshToken, expiresInSec: ex.expiresIn
    });
    // The exchange may ROTATE the refresh token — persist the new
    // one, or the next Play would use a dead token.
    if (ex.refreshToken && ex.refreshToken !== rec.refreshToken) {
      auth.saveRefreshToken(app.getPath('userData'),
        Object.assign({}, rec, { refreshToken: ex.refreshToken, savedAt: Date.now() }));
    }
    // Safety: never let a one-time payload linger in memory.
    if (ssoPayloadTimer) clearTimeout(ssoPayloadTimer);
    ssoPayloadTimer = setTimeout(clearSsoPayload, 60000);
    return { outcome: 'signed-in', username: displayName };
  } catch (e) {
    if (e && e.code === 'revoked') {
      auth.clearRefreshToken(app.getPath('userData'));
      return { outcome: 'revoked', username: displayName };
    }
    return { outcome: 'exchange-failed', username: displayName };
  }
}

function ssoStatusMessage(sso) {
  if (!sso) return 'Blox opened.';
  if (sso.outcome === 'signed-in') {
    return 'Signed in as ' + (sso.username || 'your Blox account') + ' — Blox opened as your launcher account.';
  }
  if (sso.outcome === 'no-token') {
    return 'Blox opened signed out — this launcher sign-in has no saved sign-in to pass on. Sign out of the launcher and sign in again, then Play will sign Blox in automatically.';
  }
  if (sso.outcome === 'revoked') {
    return 'Your saved sign-in was revoked — sign out of the launcher and sign in again to restore it. Blox opened signed out.';
  }
  return "Couldn't refresh your sign-in — Blox opened signed out. Sign in inside Blox to play as yourself.";
}

// Download Blox (fresh install or update). Shared by the Library
// DOWNLOAD button, the auto-update path and the launcher-game
// engine auto-fetch. Returns true on success. Since v2.5.12 the
// player-facing download requires Blox to be in the Library (added
// from the Store first — no shortcut, same as launcher games);
// internal callers pass { internal: true }: the update check
// refreshing an already-downloaded copy, and the engine fetch that
// lets launcher games play. An internal fetch never adds Blox to
// the Library — but if Blox IS added, the fetched file is the same
// file Play uses, so its card then honestly shows downloaded/Play.
async function startDownload(opts) {
  if (downloading) return false;
  if (!(opts && opts.internal) && !builtinInLibrary('blox')) {
    sendStatus(Object.assign(baseStatus(), {
      type: 'error',
      message: 'Add Blox to your Library from the Store first, then download it in your Library. It\'s free.',
      action: 'none',
      canPlay: false
    }));
    return false;
  }
  downloading = true;
  const hadCopy = !!installedPagePath();
  try {
    // Make sure we know what we're downloading.
    if (!knownLive) {
      try { knownLive = await update.fetchLiveVersion(SITE_URL); } catch (e) { knownLive = null; }
    }
    if (knownSize === null) {
      knownSize = await update.fetchDownloadSize(RAW_URL);
    }
    if (!knownLive) {
      sendStatus(Object.assign(baseStatus(), {
        type: 'error',
        message: hadCopy
          ? "Couldn't reach Blox to check for the download — playing the downloaded version."
          : "Couldn't reach Blox — check your connection and try again.",
        action: hadCopy ? 'play' : 'none',
        canPlay: hadCopy
      }));
      return false;
    }

    const verb = hadCopy ? 'Updating Blox ' : 'Downloading Blox ';
    sendStatus(Object.assign(baseStatus(), {
      type: 'downloading',
      message: verb + knownLive + (knownSize ? ' (' + update.formatBytes(knownSize) + ')' : '') + '…',
      action: 'none',
      percent: 0,
      canPlay: false
    }));

    fs.mkdirSync(userPageDir(), { recursive: true });
    const tmpPath = userPagePath() + '.tmp';
    // v2.5.18: real Downloads entry + real cancel. The internal
    // engine fetch a launcher game is waiting on is not cancellable.
    const dlController = new AbortController();
    downloadControllers18.blox = dlController;
    startDownloadEntry18('blox', 'Blox', {
      kind: 'builtin', cancellable: !(opts && opts.engine), total: knownSize,
      message: (opts && opts.engine) ? 'Downloading the free game engine…' : verb.trim() + '…'
    });
    const stats = await downloadFromMirrors21(BLOX_DOWNLOAD_URLS, tmpPath, (percent, received, total) => {
      progressDownload18('blox', received, total);
      const sizeTxt = total ? ' · ' + update.formatBytes(received) + ' of ' + update.formatBytes(total) : '';
      sendStatus(Object.assign(baseStatus(), {
        type: 'downloading',
        message: verb + knownLive + (typeof percent === 'number' ? ' — ' + percent + '%' + sizeTxt : '…'),
        action: 'none',
        percent: percent,
        received: received,
        total: total || null,
        canPlay: false
      }));
    }, dlController.signal,
    // Accept only a real Blox page (version marker present) —
    // a mirror serving an error page falls through to the next.
    (p) => { try { return !!update.parseVersion(fs.readFileSync(p, 'utf8')); } catch (e) { return false; } },
    (url) => sendStatus(Object.assign(baseStatus(), {
      type: 'downloading',
      message: 'That host was busy — downloading Blox from ' + mirrorHost21(url) + ' instead…',
      action: 'none', percent: 0, canPlay: false
    })));
    fs.renameSync(tmpPath, userPagePath());
    const assets37 = await downloadBloxAssets37((done, total) => {
      sendStatus(Object.assign(baseStatus(), {
        type: 'downloading',
        message: verb + knownLive + ' — game files ' + done + '/' + total + '…',
        action: 'none', percent: 90 + Math.round(done / total * 9),
        canPlay: false
      }));
    });

    const after = installedVersion();
    const afterSize = installedSize();
    const sizeNote = stats.received === stats.total && stats.total
      ? ' (' + update.formatBytes(stats.received) + ' downloaded)'
      : '';
    sendStatus(Object.assign(baseStatus(), {
      type: 'done',
      message: 'Blox ' + (after || knownLive) + ' downloaded' + sizeNote + ' (' + assets37 + ' game files) — ready to play.',
      action: 'play',
      percent: 100,
      canPlay: true,
      installedVersion: after,
      installedSize: afterSize
    }));
    finishDownload18('blox', 'done', 'Blox ' + (after || knownLive) + ' downloaded — ready to play.');
    return true;
  } catch (e) {
    try { fs.unlinkSync(userPagePath() + '.tmp'); } catch (ignored) { /* no partial file */ }
    const cancelled = !!(e && e.code === 'BLOX_DOWNLOAD_CANCELLED');
    finishDownload18('blox', cancelled ? 'cancelled' : 'error',
      cancelled ? 'Download cancelled — the partial file was deleted.' : 'Download failed.');
    sendStatus(Object.assign(baseStatus(), {
      type: 'error',
      message: cancelled
        ? (hadCopy
          ? 'Download cancelled — your downloaded Blox is untouched and ready to play.'
          : 'Download cancelled — nothing was installed. Download it any time, free.')
        : hadCopy
          ? 'Download failed — playing the downloaded version.'
          : 'Download failed and Blox still isn\'t installed. Check your connection and try again.',
      action: hadCopy ? 'play' : 'download',
      canPlay: hadCopy
    }));
    return false;
  } finally {
    delete downloadControllers18.blox;
    downloading = false;
    maybeStartAutoRestart(); // v2.5.4: a deferred automatic restart may start now
  }
}

// Close the game window, if it is open, and wait until it is actually
// closed (or 2s, whichever comes first) so the uninstall never deletes
// a file out from under a running game window.
function closeGameWindow() {
  if (!gameWindow || gameWindow.isDestroyed()) return Promise.resolve();
  const win = gameWindow;
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    try { win.once('closed', finish); } catch (e) { /* no once */ }
    try { win.close(); } catch (e) { finish(); }
    setTimeout(finish, 2000);
  });
}

// Uninstall Blox (v2.1, per-game since v2.5.12): deletes ONLY the
// downloaded Blox copy in userData — never Bloxnite, never a
// launcher-game package, never anything outside the launcher's own
// userData folder. (The v2.5 "uninstall all Blox apps" behaviour is
// gone: Blox and Bloxnite are separate Library games now.) The
// Library entry is KEPT, so the card shows Download again; the
// account is saved online, so this never touches the account, its
// online progress, or the sign-in. If a launcher game needs the
// engine afterwards, it re-downloads it on its next play — that
// internal fetch does not change Blox's Library membership, and if
// Blox is in the Library its card then shows downloaded again,
// because the engine file IS the Blox download.
async function uninstallBlox() {
  if (!authState) return { ok: false, error: 'Sign in to Blox first.' };
  if (downloading) {
    sendStatus(Object.assign(baseStatus(), {
      type: 'error',
      message: 'Wait for the download to finish before uninstalling Blox.',
      action: 'play',
      canPlay: !!installedPagePath()
    }));
    return { ok: false, error: 'Wait for the download to finish before uninstalling Blox.' };
  }
  const p = installedPagePath();
  if (!p) return { ok: false, error: 'Blox isn\'t downloaded on this computer.' };
  // Load (and, on first 2.5.12 run, migrate + persist) membership
  // BEFORE deleting the file, so a downloaded Blox being uninstalled
  // is recorded as in-the-Library first and stays there afterwards.
  const state = lgLoadLibrary();
  await closeGameWindow();
  const res = update.uninstallDownloadedPage(p);
  if (res.ok) { try { fs.rmSync(userPageDir(), { recursive: true, force: true }); } catch (e) {} }
  if (!res.ok) {
    // Delete failed: say so honestly and leave the installed state as-is.
    sendStatus(Object.assign(baseStatus(), {
      type: 'error',
      message: "Couldn't uninstall Blox — the downloaded file is still there. Try again.",
      action: 'play',
      canPlay: true
    }));
    return { ok: false, error: "Couldn't uninstall Blox — the downloaded file is still there. Try again." };
  }
  // Persist membership with the entry kept (added, not downloaded).
  // If this save fails the file is still gone; say so honestly —
  // the next successful Library save records the same membership.
  const saved = lgSaveLibrary(state);
  const freed = (res.freedBytes !== null && res.freedBytes !== undefined)
    ? update.formatBytes(res.freedBytes) : null;
  const message = 'Blox uninstalled' + (freed ? ' — ' + freed + ' freed.' : '.') +
    (social.builtinInLibrary(state, 'blox')
      ? ' It stays in your Library and the Store — download it again any time, free.'
      : ' It is still in the Store, free, if you want it in your Library.') +
    (saved ? '' : ' (Your Library file couldn\'t be saved just now.)');
  sendStatus(Object.assign(baseStatus(), {
    type: 'uninstalled',
    message: message,
    action: 'download',
    canPlay: false,
    installed: false,
    installedVersion: null,
    installedSize: null
  }));
  return { ok: true, freedBytes: res.freedBytes, message: message };
}

async function checkForUpdates() {
  if (checking) return;
  checking = true;
  const hadCopy = !!installedPagePath();
  sendStatus(Object.assign(baseStatus(), {
    type: 'checking',
    message: 'Checking for updates…',
    action: 'none',
    canPlay: hadCopy
  }));

  // Version + real download size, in parallel. Either may fail alone.
  const results = await Promise.allSettled([
    // v2.5.21: Pages first, Vercel mirror if Pages is busy/down.
    update.fetchLiveVersion(SITE_URL).then((v) =>
      v || update.fetchLiveVersion(BLOX_MIRROR_URLS[1] || SITE_URL)),
    update.fetchDownloadSize(RAW_URL)
  ]);
  // Last-good values survive a failed refresh: one bad check
  // must not erase a version/size we already know.
  if (results[0].status === 'fulfilled' && results[0].value) knownLive = results[0].value;
  if (results[1].status === 'fulfilled' && results[1].value) knownSize = results[1].value;
  const checkFailed = results[0].status !== 'fulfilled' || !results[0].value;

  if (!knownLive || checkFailed) {
    // Offline or the site is down: play the downloaded copy, honestly.
    // With a known version but no copy, Download still works.
    sendStatus(Object.assign(baseStatus(), {
      type: 'offline',
      message: hadCopy
        ? "Couldn't check for updates — playing the downloaded version."
        : knownLive
          ? "Couldn't check for updates right now — you can still download Blox " + knownLive + '.'
          : "Couldn't reach Blox and it isn't downloaded yet. Check your connection and try again.",
      action: hadCopy ? 'play' : (knownLive ? 'download' : 'none'),
      canPlay: hadCopy
    }));
    checking = false;
    return;
  }

  const installed = installedVersion();
  if (!hadCopy) {
    // v2: Blox must be downloaded first. Show the real size and wait
    // for the user to hit DOWNLOAD — do not auto-download.
    const sizeTxt = knownSize ? ' — ' + update.formatBytes(knownSize) : ' (size unknown — will show when downloading)';
    sendStatus(Object.assign(baseStatus(), {
      type: 'notinstalled',
      message: 'Blox isn\'t downloaded yet' + sizeTxt + '.',
      action: 'download',
      canPlay: false
    }));
    checking = false;
    return;
  }

  if (update.compareVersions(knownLive, installed) <= 0) {
    sendStatus(Object.assign(baseStatus(), {
      type: 'uptodate',
      message: 'You have the latest version.',
      action: 'play',
      canPlay: true
    }));
    checking = false;
    return;
  }

  // Newer live build: download it (UPDATE with progress). Internal:
  // this only runs when a copy is already downloaded (the engine /
  // an installed Blox), so it refreshes that copy whether or not
  // Blox is currently in the Library — membership is untouched.
  checking = false;
  await startDownload({ internal: true });
}

// ---- Bloxnite (v2.5) — per-game download / check / uninstall / play ----
// No login gate here at all: Bloxnite needs no Blox account, so
// these run whether the launcher is signed in or not. The Blox
// copy and blox-token.json are never touched by any of them.

// Fetch + strictly parse bloxnite-version.json (10 s timeout).
// Returns the parsed { version, file, size, sha256 } or null on ANY
// failure — the caller turns null into the honest "couldn't check"
// status, never a guessed version.
async function fetchBloxniteVersionFile() {
  const urls = process.env.BLOXNITE_VERSION_URL ? [BLOXNITE_VERSION_URL] : [
    BLOXNITE_VERSION_URL,
    'https://blox-topaz.vercel.app/bloxnite-version.json',
    'https://bt6wmsn7nh-lang.github.io/blox/bloxnite-version.json'
  ];
  for (const url of urls) {
    try {
      const res = await social.fetchWithRetry(url, { redirect: 'follow' }, 6000, true);
      if (!res.ok) continue;
      const parsed = update.parseBloxniteVersion(await res.text());
      if (parsed) return parsed;
    } catch (e) { /* try the next mirror */ }
  }
  return null;
}

// Download Bloxnite (fresh install or update). Shared by the
// DOWNLOAD button and the auto-update path. Returns true on success.
// After the rename the sidecar version file is written, and when the
// version file carries a sha256 the downloaded bytes are verified
// against it BEFORE the sidecar is written — a mismatch deletes the
// download and reports failure honestly, so a bad download can never
// pose as the new version.
async function startBloxniteDownload(opts) {
  if (bloxniteDownloading) return false;
  // v2.5.12: the player-facing download requires Bloxnite to be in
  // the Library (added from the Store first, like every game). The
  // update check refreshing an already-downloaded copy is internal
  // and never changes membership.
  if (!(opts && opts.internal) && !builtinInLibrary('bloxnite')) {
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'error',
      message: 'Add Bloxnite to your Library from the Store first, then download it in your Library. It\'s free.',
      action: 'none',
      canPlay: false
    }));
    return false;
  }
  bloxniteDownloading = true;
  const hadCopy = !!installedBloxnitePath();
  try {
    if (!knownBloxniteLive) {
      knownBloxniteLive = await fetchBloxniteVersionFile();
      if (knownBloxniteLive) {
        knownBloxniteSize = knownBloxniteLive.size;
        knownBloxniteSha = knownBloxniteLive.sha256;
      }
    }
    if (knownBloxniteSize === null) {
      knownBloxniteSize = await update.fetchDownloadSize(BLOXNITE_RAW_URL);
    }
    if (!knownBloxniteLive) {
      sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
        type: 'error',
        message: hadCopy
          ? "Couldn't reach Bloxnite to check for the download — playing the downloaded version."
          : "Couldn't reach Bloxnite — check your connection and try again.",
        action: hadCopy ? 'play' : 'none',
        canPlay: hadCopy
      }));
      return false;
    }

    const verb = hadCopy ? 'Updating Bloxnite ' : 'Downloading Bloxnite ';
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'downloading',
      message: verb + knownBloxniteLive.version + (knownBloxniteSize ? ' (' + update.formatBytes(knownBloxniteSize) + ')' : '') + '…',
      action: 'none',
      percent: 0,
      canPlay: false
    }));

    fs.mkdirSync(userBloxniteDir(), { recursive: true });
    const tmpPath = userBloxnitePath() + '.tmp';
    const dlController = new AbortController();
    downloadControllers18.bloxnite = dlController;
    startDownloadEntry18('bloxnite', 'Bloxnite', {
      kind: 'builtin', cancellable: true, total: knownBloxniteSize,
      message: verb.trim() + '…'
    });
    const stats = await downloadFromMirrors21(BLOXNITE_DOWNLOAD_URLS, tmpPath, (percent, received, total) => {
      progressDownload18('bloxnite', received, total);
      const sizeTxt = total ? ' · ' + update.formatBytes(received) + ' of ' + update.formatBytes(total) : '';
      sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
        type: 'downloading',
        message: verb + knownBloxniteLive.version + (typeof percent === 'number' ? ' — ' + percent + '%' + sizeTxt : '…'),
        action: 'none',
        percent: percent,
        received: received,
        total: total || null,
        canPlay: false
      }));
    }, dlController.signal,
    // sha256 check per mirror: a bad/stale copy falls through
    // to the next host instead of failing the whole download.
    (p) => {
      if (!knownBloxniteSha) return true;
      try { return update.sha256File(p) === knownBloxniteSha; } catch (e) { return false; }
    },
    (url) => sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'downloading',
      message: 'That host was busy — downloading Bloxnite from ' + mirrorHost21(url) + ' instead…',
      action: 'none', percent: 0, canPlay: false
    })));
    // Verify the bytes against the version file's sha256 when we
    // have one — a mismatch is a failed download, not an install.
    if (knownBloxniteSha) {
      let actual = null;
      try { actual = update.sha256File(tmpPath); } catch (e) { actual = null; }
      if (actual !== knownBloxniteSha) {
        try { fs.unlinkSync(tmpPath); } catch (ignored) { /* no partial file */ }
        sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
          type: 'error',
          message: hadCopy
            ? 'Bloxnite download failed its check — playing the downloaded version.'
            : "Bloxnite download failed its check and isn't installed yet. Try again.",
          action: hadCopy ? 'play' : 'download',
          canPlay: hadCopy
        }));
        finishDownload18('bloxnite', 'error', 'Download failed its check — nothing was installed.');
        return false;
      }
    }
    fs.renameSync(tmpPath, userBloxnitePath());
    try {
      fs.writeFileSync(userBloxniteVersionPath(), JSON.stringify({
        version: knownBloxniteLive.version,
        file: 'bloxnite.html',
        size: stats.received,
        sha256: knownBloxniteSha
      }), 'utf8');
    } catch (e) { /* a missing sidecar only costs the fast version check */ }

    const afterSize = installedBloxniteSize();
    const sizeNote = stats.received === stats.total && stats.total
      ? ' (' + update.formatBytes(stats.received) + ' downloaded)'
      : '';
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'done',
      message: 'Bloxnite ' + knownBloxniteLive.version + ' downloaded' + sizeNote + ' — ready to play.',
      action: 'play',
      percent: 100,
      canPlay: true,
      installedVersion: knownBloxniteLive.version,
      installedSize: afterSize
    }));
    finishDownload18('bloxnite', 'done', 'Bloxnite ' + knownBloxniteLive.version + ' downloaded — ready to play.');
    return true;
  } catch (e) {
    try { fs.unlinkSync(userBloxnitePath() + '.tmp'); } catch (ignored) { /* no partial file */ }
    const cancelled = !!(e && e.code === 'BLOX_DOWNLOAD_CANCELLED');
    finishDownload18('bloxnite', cancelled ? 'cancelled' : 'error',
      cancelled ? 'Download cancelled — the partial file was deleted.' : 'Download failed.');
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'error',
      message: cancelled
        ? (hadCopy
          ? 'Download cancelled — your downloaded Bloxnite is untouched and ready to play.'
          : 'Download cancelled — nothing was installed. Download it any time, free.')
        : hadCopy
          ? 'Download failed — playing the downloaded version.'
          : "Download failed and Bloxnite still isn't installed. Check your connection and try again.",
      action: hadCopy ? 'play' : 'download',
      canPlay: hadCopy
    }));
    return false;
  } finally {
    delete downloadControllers18.bloxnite;
    bloxniteDownloading = false;
    maybeStartAutoRestart(); // v2.5.4: a deferred automatic restart may start now
  }
}

// Uninstall Bloxnite (v2.5): deletes ONLY its downloaded file, its
// version sidecar and any .tmp sibling — never anything outside the
// launcher's own userData/bloxnite folder, never the Blox copy, never
// the token. The Bloxnite profile is a localStorage profile: it lives
// in the app's storage, not in the downloaded file, so uninstalling
// does NOT delete progress — re-downloading brings the same profile
// back. (The Blox account is online, so its uninstall never touches
// progress either — same promise, different reason.)
async function uninstallBloxnite() {
  if (bloxniteDownloading) {
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'error',
      message: 'Wait for the download to finish before uninstalling Bloxnite.',
      action: 'play',
      canPlay: !!installedBloxnitePath()
    }));
    return { ok: false, error: 'Wait for the download to finish before uninstalling Bloxnite.' };
  }
  const p = installedBloxnitePath();
  if (!p) return { ok: false, error: 'Bloxnite isn\'t downloaded on this computer.' };
  // Membership first (see uninstallBlox): the entry is kept, so the
  // card shows Download again after the file is gone.
  const state = lgLoadLibrary();
  await closeBloxniteWindow();
  const res = update.uninstallDownloadedPage(p);
  update.deleteExtraFile(userBloxniteVersionPath()); // the version sidecar, best-effort
  if (!res.ok) {
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'error',
      message: "Couldn't uninstall Bloxnite — the downloaded file is still there. Try again.",
      action: 'play',
      canPlay: true
    }));
    return { ok: false, error: "Couldn't uninstall Bloxnite — the downloaded file is still there. Try again." };
  }
  const saved = lgSaveLibrary(state);
  const freed = (res.freedBytes !== null && res.freedBytes !== undefined)
    ? update.formatBytes(res.freedBytes) : null;
  const message = 'Bloxnite uninstalled' + (freed ? ' — ' + freed + ' freed.' : '.') +
    (social.builtinInLibrary(state, 'bloxnite')
      ? ' It stays in your Library and the Store — download it again any time, free.'
      : ' It is still in the Store, free, if you want it in your Library.') +
    ' Your Bloxnite progress is saved on this computer, so it will still be there when you download it again.' +
    (saved ? '' : ' (Your Library file couldn\'t be saved just now.)');
  sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
    type: 'uninstalled',
    message: message,
    action: 'download',
    canPlay: false,
    installed: false,
    installedVersion: null,
    installedSize: null
  }));
  return { ok: true, freedBytes: res.freedBytes, message: message };
}

function closeBloxniteWindow() {
  if (!bloxniteWindow || bloxniteWindow.isDestroyed()) return Promise.resolve();
  const win = bloxniteWindow;
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    try { win.once('closed', finish); } catch (e) { /* no once */ }
    try { win.close(); } catch (e) { finish(); }
    setTimeout(finish, 2000);
  });
}

// ---- Blox/Bloxnite Add to Library / Remove from Library (v2.5.12) ----
// Blox and Bloxnite are normal Store games: the Store's only action
// for them is the same "＋ Add to Library" as every launcher game
// (then "Go to Library"); Download / Play / Uninstall / Remove live
// on their Library cards, which only exist while they are added.
// Membership is local state in launcher-library.json (`builtin`
// field — see social.js); nothing here touches the cloud, the
// account, the sign-in, Friends or Create. Both handlers are behind
// the login gate like the rest of the Store/Library (the Store
// itself only exists signed in). Downloaded is the file on disk.
function handleBuiltinAddToLibrary(payload) {
  if (!authState) return { ok: false, error: 'Sign in to use your Library.' };
  const id = payload && payload.id;
  if (!social.isBuiltinLibraryId(id)) {
    return { ok: false, error: 'That game can\'t be added to your Library.' };
  }
  const state = lgLoadLibrary();
  if (social.builtinInLibrary(state, id)) {
    return { ok: true, id: id, alreadyInLibrary: true, inLibrary: true,
      downloaded: builtinInstalled(id) };
  }
  social.builtinLibraryAdd(state, id, Date.now());
  if (!lgSaveLibrary(state)) {
    return { ok: false, error: 'Couldn\'t save your Library on this computer — try again.' };
  }
  const installed = builtinInstalled(id);
  const message = builtinName(id) + ' added to your Library — free, like everything here.' +
    (installed ? ' It is already downloaded on this computer, ready to play.'
      : ' Download it here to play.');
  // Don't overwrite a live download feed (e.g. adding Blox while the
  // engine fetch is running): the download's own status updates carry
  // the new inLibrary flag, and the renderer updates locally too.
  const busy = id === 'blox' ? downloading : bloxniteDownloading;
  if (!busy) sendBuiltinStatus(id, message);
  return { ok: true, id: id, inLibrary: true, downloaded: installed, message: message };
}

// Remove from Library: membership goes entirely. A downloaded game
// must be uninstalled first (same rule as launcher games), so no
// download is ever orphaned and Play can never outlive membership.
// Removing Blox breaks nothing else: login/SSO/Friends/Create do
// not depend on Blox membership, and the launcher-game engine
// re-downloads itself internally if a launcher game needs it —
// without re-adding Blox to the Library.
function handleBuiltinRemoveFromLibrary(payload) {
  if (!authState) return { ok: false, error: 'Sign in to use your Library.' };
  const id = payload && payload.id;
  if (!social.isBuiltinLibraryId(id)) {
    return { ok: false, error: 'That game isn\'t in your Library.' };
  }
  if ((id === 'blox' && downloading) || (id === 'bloxnite' && bloxniteDownloading)) {
    return { ok: false, error: 'Wait for the download to finish first.' };
  }
  const state = lgLoadLibrary();
  if (!social.builtinInLibrary(state, id)) {
    return { ok: true, id: id, alreadyRemoved: true, inLibrary: false };
  }
  if (builtinInstalled(id)) {
    return { ok: false, error: 'Uninstall ' + builtinName(id) +
      ' first, then remove it from your Library.' };
  }
  social.builtinLibraryRemove(state, id);
  if (!lgSaveLibrary(state)) {
    return { ok: false, error: 'Couldn\'t save your Library on this computer — try again.' };
  }
  const message = builtinName(id) +
    ' removed from your Library. It is still in the Store, free, if you want it back.';
  sendBuiltinStatus(id, message);
  return { ok: true, id: id, inLibrary: false, downloaded: false, message: message };
}

async function checkBloxniteUpdates() {
  if (bloxniteChecking) return;
  bloxniteChecking = true;
  const hadCopy = !!installedBloxnitePath();
  sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
    type: 'checking',
    message: 'Checking for Bloxnite updates…',
    action: 'none',
    canPlay: hadCopy
  }));

  const remote = await fetchBloxniteVersionFile();
  if (!remote) {
    // Offline or the version file is missing: play the downloaded
    // copy, honestly. A version known from an earlier check is
    // retained, so Download stays available without a copy.
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'offline',
      message: hadCopy
        ? "Couldn't check for Bloxnite updates — playing the downloaded version."
        : knownBloxniteLive
          ? "Couldn't check for Bloxnite updates right now — you can still download Bloxnite " + knownBloxniteLive.version + '.'
          : "Couldn't reach Bloxnite and it isn't downloaded yet. Check your connection and try again.",
      action: hadCopy ? 'play' : (knownBloxniteLive ? 'download' : 'none'),
      canPlay: hadCopy
    }));
    bloxniteChecking = false;
    return;
  }
  knownBloxniteLive = remote;
  knownBloxniteSize = remote.size;
  knownBloxniteSha = remote.sha256;

  if (!hadCopy) {
    // Bloxnite must be downloaded first. Show the real size and wait
    // for the user to hit DOWNLOAD — do not auto-download.
    const sizeTxt = knownBloxniteSize ? ' — ' + update.formatBytes(knownBloxniteSize) : ' (size unknown — will show when downloading)';
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'notinstalled',
      message: 'Bloxnite isn\'t downloaded yet' + sizeTxt + '. No sign-in needed.',
      action: 'download',
      canPlay: false
    }));
    bloxniteChecking = false;
    return;
  }

  const status = bloxniteVersionStatus(remote);
  if (status === 'up-to-date') {
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'uptodate',
      message: 'You have the latest Bloxnite version.',
      action: 'play',
      canPlay: true
    }));
    bloxniteChecking = false;
    return;
  }
  if (status === 'unknown') {
    // Installed but the version can't be proven (no sidecar, no
    // usable hash): say so plainly, keep Play working, and offer a
    // re-download rather than guessing. Never claim up-to-date.
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'unknown',
      message: 'Bloxnite is installed, but its version could not be verified — press Check for updates again, or re-download it to be sure you have the latest.',
      action: 'play',
      canPlay: true
    }));
    bloxniteChecking = false;
    return;
  }

  // Newer live build: download it (UPDATE with progress). Internal:
  // only reached with a copy already downloaded.
  bloxniteChecking = false;
  await startBloxniteDownload({ internal: true });
}

// Open the Bloxnite window: NO login gate, NO single sign-on —
// Bloxnite's progress is a localStorage profile, so there is no
// account to sign in. Live site first, downloaded copy as the
// offline fallback (same pattern as Blox). Its own window, so Blox
// and Bloxnite can be open at the same time.
function openBloxniteWindow() {
  if (!builtinInLibrary('bloxnite')) {
    // v2.5.12: Play is a Library action — a downloaded copy that is
    // not in the Library (e.g. left by an old version) does not play
    // until it is added from the Store. No login gate, as before.
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'error',
      message: 'Add Bloxnite to your Library from the Store first, then play it from your Library. It\'s free.',
      action: 'none',
      canPlay: false
    }));
    return;
  }
  if (!installedBloxnitePath()) return; // PLAY stays disabled until downloaded
  if (bloxniteWindow && !bloxniteWindow.isDestroyed()) {
    bloxniteWindow.focus();
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'done',
      message: 'Bloxnite is already open.',
      action: 'play',
      canPlay: true
    }));
    return;
  }
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    resizable: true,
    title: 'Bloxnite',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      // Its own preload, NOT game-preload.js: the Blox preload reads
      // the one-time SSO payload and writes the Blox auth JSON into
      // the shared github.io origin — a Bloxnite window must never
      // touch a Blox sign-in. See bloxnite-preload.js.
      preload: path.join(__dirname, 'bloxnite-preload.js')
    }
  });
  bloxniteWindow = win;
  maybeFullscreen33(win); // v2.5.33 auto-fullscreen games
  startBloxnitePresence(); // v2.5.5: friends see "Playing Bloxnite" while this window is open
  win.webContents.setWindowOpenHandler(() => ({ action: 'allow' }));
  win.on('closed', () => { bloxniteWindow = null; stopBloxnitePresence(true); maybeStartAutoRestart(); });
  // v2.5.21: mirror chain with a load timeout — Pages, then
  // Vercel, then the downloaded copy. Never an infinite spinner.
  win.on('focus', () => { fire(() => writeBloxnitePresenceNow(true)); });
  loadGameWithMirrors21(win, BLOXNITE_MIRROR_URLS, installedBloxnitePath(),
    (text) => sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'done', message: text, action: 'play', canPlay: true
    })), 'Bloxnite');
  recordPlay18('bloxnite', 'Bloxnite'); // v2.5.18: real local play history
  sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
    type: 'done',
    message: 'Bloxnite opened — no sign-in needed, your progress is saved on this computer.',
    action: 'play',
    canPlay: true
  }));
}

// Create the game window (shared by Play and by "Create a Blox
// account"). Returns the new window, or null when one is already open
// (it is focused instead). The caller loads the URL.
function createGameWindow() {
  if (gameWindow && !gameWindow.isDestroyed()) {
    gameWindow.focus();
    return null;
  }
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    resizable: true,
    title: 'Blox',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, 'game-preload.js')
    }
  });
  gameWindow = win;
  maybeFullscreen33(win); // v2.5.33 auto-fullscreen games
  win.webContents.setWindowOpenHandler(() => ({ action: 'allow' }));
  win.on('closed', () => { gameWindow = null; clearSsoPayload(); fire(() => writeMyLastSeenNow()); maybeStartAutoRestart(); });
  return win;
}

async function openGameWindow() {
  if (!builtinInLibrary('blox')) {
    // v2.5.12: Play is a Library action. The engine copy a launcher
    // game fetched does not make Blox playable until Blox itself is
    // added from the Store. (Google sign-in does not come through
    // here — it has its own window — so sign-in is unaffected.)
    sendStatus(Object.assign(baseStatus(), {
      type: 'error',
      message: 'Add Blox to your Library from the Store first, then play it from your Library. It\'s free.',
      action: 'none',
      canPlay: false
    }));
    return;
  }
  if (!installedPagePath()) {
    // v2.5.37: Play with no copy installs first instead of doing
    // nothing (Jeffery: "won't let install or play Blox").
    sendStatus(Object.assign(baseStatus(), {
      type: 'downloading', message: 'Installing Blox first, then it will open…',
      action: 'none', percent: 0, canPlay: false
    }));
    const okInstall = await startDownload();
    if (!okInstall || !installedPagePath()) return; // startDownload already reported why
  }
  const win = createGameWindow();
  if (!win) {
    // Already open — focused instead. SSO applies at window creation
    // only, so this window keeps whatever sign-in it already has.
    // Say so honestly instead of pretending it re-signed-in.
    sendStatus(Object.assign(baseStatus(), {
      type: 'done',
      message: 'Blox is already open — it keeps its own sign-in. Close the game window and press Play again to open it as ' + (authState ? authState.username : 'your launcher account') + '.',
      action: 'play',
      canPlay: true
    }));
    return;
  }

  // Fresh window: the window is created synchronously (so PLAY feels
  // instant), then SSO runs BEFORE the site loads — the game preload
  // reads the one-time payload at document start, so it must be set
  // before loadURL. A failed exchange never blocks Play: the game
  // still opens, signed out, with an honest status line.
  try {
    sendStatus(Object.assign(baseStatus(), {
      type: 'checking',
      message: 'Signing you in to Blox…',
      action: 'none',
      canPlay: true
    }));
    var sso = await prepareGameSSO();
  } catch (e) {
    sso = { outcome: 'exchange-failed', username: authState ? authState.username : null };
  }

  // Same fallback as the PC app: live site first, downloaded page if
  // the site can't be reached (only when a copy exists). The payload
  // is cleared on the first finished load — if the live load FAILS,
  // it is deliberately NOT cleared, so the offline fallback load
  // (a second document start in the same window) still gets it.
  // v2.5.5: the window is open, so my lastSeen goes out now — my
  // friends see me as "Online in Blox" (the page owns `playing`).
  fire(() => writeMyLastSeenNow());
  win.webContents.on('did-finish-load', () => { clearSsoPayload(); });
  // v2.5.21: mirror chain with a load timeout — Pages, Vercel,
  // Neocities, then the downloaded copy. The SSO payload stays
  // set across mirror hops (cleared on first finished load),
  // so sign-in survives a fallback exactly as before.
  loadGameWithMirrors21(win, BLOX_MIRROR_URLS, installedPagePath(),
    (text) => sendStatus(Object.assign(baseStatus(), {
      type: 'done', message: text, action: 'play', canPlay: true
    })), 'Blox');
  recordPlay18('blox', 'Blox'); // v2.5.18: real local play history
  sendStatus(Object.assign(baseStatus(), {
    type: 'done',
    message: ssoStatusMessage(sso),
    action: 'play',
    canPlay: true
  }));
}

// "Create a Blox account" (v2.2): opens the live Blox site in a
// window — the site's own sign-up, with its username choice and its
// profile creation, so the launcher never duplicates that logic.
// No downloaded copy is needed for this (it is just the website).
// After creating the account there, the user signs in to the launcher
// with email/password or Google.
// ---- Account Settings (v2.5) ----
// The launcher shows the LINKED Blox account (username, email,
// avatar) and lets the owner edit the username and the email against
// the real blox-b273c backend — never just local text. Both edits
// need a FRESH ID token, so they exchange the saved refresh token
// first. A session with no refresh token (saved by v2.2) or a dead
// one cannot do these edits: the handler says so and asks for a
// fresh sign-in instead of failing silently.
let cachedIdToken = null; // { uid, idToken, expiresAtMs } — memory only, never a file
let idTokenExchangeInFlight = null; // v2.5.16: parallel loads share ONE exchange
async function getFreshIdToken(forceRefresh) {
  const rec = auth.loadRefreshToken(app.getPath('userData'));
  if (!rec) return { idToken: null, error: 'Sign in again to change this — this sign-in has no saved sign-in to refresh.' };
  // v2.5.16: never send another account's token. A saved token
  // record for a different uid than the signed-in session would
  // 403 every owner-only read (friends list) forever.
  if (authState && rec.uid && rec.uid !== authState.uid) {
    cachedIdToken = null;
    return { idToken: null, error: 'Sign in again — the saved sign-in on this PC belongs to a different account.' };
  }
  if (forceRefresh) cachedIdToken = null;
  // Reuse a still-valid ID token instead of exchanging on every
  // load: fewer network calls, fewer chances to fail. A token
  // for a different account, or within a minute of expiry, is
  // never reused. (A 401 from Firestore force-refreshes past this
  // cache — see callWithTokenRetry — so an invalidated token can
  // no longer poison every load until nominal expiry.)
  if (cachedIdToken && cachedIdToken.uid === rec.uid &&
      cachedIdToken.expiresAtMs - Date.now() > 60000) {
    return { idToken: cachedIdToken.idToken, error: null };
  }
  if (idTokenExchangeInFlight) return idTokenExchangeInFlight;
  idTokenExchangeInFlight = (async () => {
    try {
      const ex = await auth.exchangeRefreshToken(rec.refreshToken);
      if (ex.userId && rec.uid && ex.userId !== rec.uid) {
        cachedIdToken = null;
        return { idToken: null, error: 'Sign in again — the saved sign-in on this PC belongs to a different account.' };
      }
      cachedIdToken = { uid: rec.uid, idToken: ex.idToken,
        expiresAtMs: Date.now() + (ex.expiresIn || 3600) * 1000 };
      if (ex.refreshToken && ex.refreshToken !== rec.refreshToken) {
        auth.saveRefreshToken(app.getPath('userData'),
          Object.assign({}, rec, { refreshToken: ex.refreshToken, savedAt: Date.now() }));
      }
      return { idToken: ex.idToken, error: null };
    } catch (e) {
      if (e && e.code === 'revoked') {
        cachedIdToken = null;
        auth.clearRefreshToken(app.getPath('userData'));
        return { idToken: null, error: 'Your saved sign-in no longer works — sign out and sign in again, then try once more.' };
      }
      return { idToken: null, error: "Couldn't refresh your sign-in — check your connection and try again." };
    } finally {
      idTokenExchangeInFlight = null;
    }
  })();
  return idTokenExchangeInFlight;
}
// v2.5.16: run a read with a fresh token; on a 401/auth failure
// (expired or invalidated ID token) clear the cached token, force
// one exchange, and retry the read exactly once. fn(token) returns
// the read result; isAuthFailure(result) decides. Writes never go
// through here. Returns { result, idToken, tokenError }.
async function callWithTokenRetry(fn, isAuthFailure) {
  let fresh = await getFreshIdToken();
  let result = await fn(fresh.idToken);
  if (result && isAuthFailure(result)) {
    fresh = await getFreshIdToken(true);
    if (fresh.idToken) result = await fn(fresh.idToken);
  }
  return { result: result, idToken: fresh.idToken, tokenError: fresh.error };
}
function isAuthFailureResult(r) {
  // v2.5.17: social preserves status 401 even when the refusal
  // arrived as a streamed error row inside an HTTP 200 body, so
  // this still fires the force-refresh + one retry for those.
  return !!(r && (r.status === 401 || r.kind === 'auth'));
}

// The linked account for the Account screen: the live Auth record
// when it can be read (email, verified?, avatar), falling back to
// the saved session + token record when offline or token-less —
// still the linked account, just possibly stale, and the screen
// says so by leaving "verified" unknown instead of guessing.
async function handleGetAccountProfile() {
  if (!authState) return { signedIn: false };
  const rec = auth.loadRefreshToken(app.getPath('userData'));
  let live = null;
  const fresh = await getFreshIdToken();
  if (fresh.idToken) {
    live = await auth.lookupAccount(fresh.idToken);
  }
  return {
    signedIn: true,
    uid: authState.uid,
    username: authState.username,
    email: (live && live.email) || authState.email,
    emailVerified: live ? live.emailVerified : null,
    photoURL: (live && live.photoURL) || (rec && rec.photoURL) || null,
    createdAtMs: live ? live.createdAtMs : null,
    lastLoginAtMs: live ? live.lastLoginAtMs : null
  };
}

// Edit the Blox username. Follows the page's own rule exactly (see
// auth.js): clean the name, query whether it is taken, refuse with
// a numbered suggestion when it is, then PATCH the profile. The
// write goes to the real backend — on success the launcher session
// and top bar update to the new name.
async function handleUpdateUsername(event, newName) {
  if (!authState) return { ok: false, error: 'Sign in first.' };
  const v = auth.validateUsername(newName);
  if (!v.ok) return { ok: false, error: v.error };
  if (v.name === authState.username) return { ok: false, error: 'That is already your username.' };
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, needsReauth: true, error: fresh.error };
  let taken;
  try {
    taken = await auth.isUsernameTaken(v.name, fresh.idToken);
  } catch (e) {
    taken = null;
  }
  if (taken === null) {
    return { ok: false, error: "Couldn't check whether that name is taken right now — try again in a bit." };
  }
  if (taken === true) {
    let suggestion = null;
    try { suggestion = await auth.suggestUsername(v.name, fresh.idToken); } catch (e) { suggestion = null; }
    return {
      ok: false,
      error: 'That username is already taken.' + (suggestion ? ' ' + suggestion + ' is free.' : ''),
      suggestion: suggestion
    };
  }
  try {
    await auth.updateProfileUsername(authState.uid, fresh.idToken, v.name);
  } catch (e) {
    return { ok: false, error: (e && e.message) || "Couldn't change your username — try again." };
  }
  authState.username = v.name;
  auth.saveSession(app.getPath('userData'), authState);
  sendAuth();
  return { ok: true, username: v.name };
}

// Edit the account email. Firebase requires a RECENT login for this
// — when the session is too old the backend answers
// CREDENTIAL_TOO_OLD_LOGIN_AGAIN and the handler returns
// needsReauth: true, so the screen asks him to sign in again rather
// than failing silently. On success the new address is verified by
// email (a verification email is sent) and the launcher session +
// saved token record update to the new address; the rotated refresh
// token from the reply is persisted, or the next Play would use a
// dead token.
async function handleUpdateEmail(event, newEmail) {
  if (!authState) return { ok: false, error: 'Sign in first.' };
  const email = (typeof newEmail === 'string') ? newEmail.trim() : '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Enter a valid email address.' };
  if (email === authState.email) return { ok: false, error: 'That is already your email.' };
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, needsReauth: true, error: fresh.error };
  // v2.5.22: email changes are 3 months apart (first one free).
  const priv22 = await auth.getPrivateDoc22(authState.uid, fresh.idToken);
  const emailCd22 = auth.emailCooldown22(priv22.ok && priv22.doc ? priv22.doc.emailChangedAt : null);
  if (!emailCd22.allowed) {
    return { ok: false, nextAllowedAt: emailCd22.nextAllowedAt,
      error: 'Email can change once every 3 months. You can change yours again on ' +
        fmtDate22(emailCd22.nextAllowedAt) + '.' };
  }
  let upd;
  try {
    upd = await auth.updateEmail(fresh.idToken, email);
  } catch (e) {
    if (e && e.code === 'needs-reauth') return { ok: false, needsReauth: true, error: e.message };
    return { ok: false, error: (e && e.message) || "Couldn't change your email — try again." };
  }
  const verificationSent = await auth.sendEmailVerification(upd.idToken);
  const rec = auth.loadRefreshToken(app.getPath('userData'));
  if (rec) {
    auth.saveRefreshToken(app.getPath('userData'), Object.assign({}, rec, {
      email: upd.email,
      refreshToken: upd.refreshToken || rec.refreshToken,
      savedAt: Date.now()
    }));
  }
  authState.email = upd.email;
  auth.saveSession(app.getPath('userData'), authState);
  // v2.5.22: stamp the cooldown. If the rules are not published
  // yet the stamp is refused — say so honestly instead of
  // pretending the 3-month rule is being kept.
  const stamped22 = await auth.patchPrivateDoc22(authState.uid, upd.idToken, {
    emailChangedAt: Date.now(), email: upd.email, updatedAtMs: Date.now()
  });
  sendAuth();
  return {
    ok: true,
    email: upd.email,
    verificationSent: verificationSent,
    message: (verificationSent
      ? 'Email changed — check your inbox to verify the new address.'
      : 'Email changed, but the verification email could not be sent — you can ask for a new one from inside Blox.') +
      (stamped22.ok
        ? ' You can change it again in 3 months.'
        : ' The 3-month cooldown could not be saved yet — it starts working once the updated Blox rules are published.')
  };
}


// ---- Account security (v2.5.22): recovery details, TOTP 2FA,
// ---- cooldowns, recovery codes, password change ----
// Private data lives ONLY in accountPrivate98/{uid} (shared field
// contract with the Blox site). The renderer never receives the
// TOTP secret or the security-answer hash after enrollment —
// getSecurity returns set/not-set flags only. HONEST LIMIT: 2FA
// gates this launcher (and the Blox site, same flag); it is not
// Firebase-level MFA and cannot block direct Firebase API
// sign-in. The Account screen says so in plain words.
let pendingTwoFactor22 = null; // { info, idToken, expiresAt, attempts }
let pendingTotpEnroll22 = null; // { secret, expiresAt }
const TWO_FACTOR_TTL_MS22 = 5 * 60 * 1000;
const REMEMBER_2FA_FILE22 = 'blox-2fa-remember.json';
const REMEMBER_2FA_MS22 = 30 * 24 * 60 * 60 * 1000;

function fmtDate22(ms) {
  try {
    return new Date(ms).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' });
  } catch (e) { return ''; }
}
function remember2faPath22() {
  return path.join(app.getPath('userData'), REMEMBER_2FA_FILE22);
}
function isRemembered2fa22(uid) {
  try {
    const rec = JSON.parse(fs.readFileSync(remember2faPath22(), 'utf8'));
    return !!(rec && rec.uid === uid && typeof rec.until === 'number' && rec.until > Date.now());
  } catch (e) { return false; }
}
function saveRemember2fa22(uid) {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    const tmp = remember2faPath22() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ uid: uid, until: Date.now() + REMEMBER_2FA_MS22 }), 'utf8');
    fs.renameSync(tmp, remember2faPath22());
  } catch (e) { /* remembering is a convenience, never a blocker */ }
}
function clearRemember2fa22() {
  try { fs.unlinkSync(remember2faPath22()); } catch (e) { /* already gone */ }
}

// Finish a sign-in whose identity is fully verified (password /
// Google, plus 2FA when enabled): save session + refresh token,
// flip the view. info.tokenRecord may be null (no refresh token).
function completeSignIn22(info, warning23) {
  clearAccountCache(); cachedIdToken = null;
  authState = { uid: info.uid, username: info.username, email: info.email || '', signedInAt: Date.now() };
  auth.saveSession(app.getPath('userData'), authState);
  if (info.tokenRecord) auth.saveRefreshToken(app.getPath('userData'), info.tokenRecord);
  pendingTwoFactor22 = null;
  if (warning23) pendingAuthWarning23 = warning23;
  sendAuth();
  fire(() => checkForUpdates());
  return { ok: true, username: info.username, warning: warning23 || null };
}
// The 2FA gate: after password/Google sign-in, BEFORE the session
// is saved. If the account has 2FA on and this computer is not
// remembered, hold the verified identity in memory only (5 min,
// 5 attempts) and ask for a code. v2.5.23: a private-doc READ
// failure fails OPEN with a clear warning (matching the Blox
// site) — sign-in itself already succeeded, and a quota/rules/
// network read error must not lock the owner out entirely (that
// is exactly what happened live on 2.5.22: "Blox is busy… daily
// limit" with a correct password). Tradeoff, stated in the UI:
// if 2FA is on but the check could not run, that one sign-in is
// not code-gated. The gate only engages on a positively-read
// totpEnabled + secret.
async function gateSignIn22(info, idToken) {
  const priv = await auth.getPrivateDoc22(info.uid, idToken);
  if (!priv.ok) {
    const why = priv.kind === 'quota'
      ? 'Blox is busy right now and may have hit its daily limit'
      : priv.kind === 'rules'
        ? 'the account-security check was refused'
        : "your connection dropped during the check";
    return completeSignIn22(info,
      "You're signed in, but two-factor couldn't be checked this time (" + why +
      '). If you have 2FA on, it was not asked for on this sign-in — ' +
      'check Settings → Security when things calm down.');
  }
  const doc = priv.doc || {};
  if (doc.totpEnabled === true && typeof doc.totpSecret === 'string' && doc.totpSecret &&
      !isRemembered2fa22(info.uid)) {
    pendingTwoFactor22 = {
      info: info, idToken: idToken, secret: doc.totpSecret,
      expiresAt: Date.now() + TWO_FACTOR_TTL_MS22, attempts: 0
    };
    return { ok: false, twoFactorRequired: true, username: info.username,
      error: 'Enter the 6-digit code from your authenticator app to finish signing in.' };
  }
  return completeSignIn22(info);
}
async function handleVerifyTwoFactor22(payload) {
  const pending = pendingTwoFactor22;
  if (!pending || pending.expiresAt < Date.now()) {
    pendingTwoFactor22 = null;
    return { ok: false, twoFactorExpired: true,
      error: 'That sign-in expired — sign in again, then enter your code.' };
  }
  const code = (payload && typeof payload.code === 'string') ? payload.code.trim() : '';
  pending.attempts++;
  if (pending.attempts > 5) {
    pendingTwoFactor22 = null;
    return { ok: false, twoFactorExpired: true,
      error: 'Too many wrong codes — sign in again to retry.' };
  }
  let verified = auth.verifyTotp22(pending.secret, code);
  if (!verified && auth.normalizeRecoveryCode22(code).length === 10) {
    // Lost-phone path: a one-time recovery code, burned on use.
    const rec = await auth.getFirestoreDoc22('recovery90', pending.info.uid, pending.idToken);
    const idx = rec.ok ? auth.findRecoveryCode22(rec.doc, code, pending.info.uid) : -1;
    if (idx >= 0) {
      const hashes = rec.doc.hashes.map((h, i) =>
        i === idx ? Object.assign({}, h, { usedAt: Date.now() }) : h);
      const burned = await auth.patchFirestoreDoc22('recovery90', pending.info.uid,
        pending.idToken, { hashes: hashes });
      verified = burned.ok;
      if (!burned.ok) {
        return { ok: false, error: "That recovery code is right, but it couldn't be marked used — try again in a bit." };
      }
    }
  }
  if (!verified) {
    return { ok: false, twoFactorRequired: true,
      error: 'That code is not right — check your authenticator app and try again.' };
  }
  if (payload && payload.remember === true) saveRemember2fa22(pending.info.uid);
  return completeSignIn22(pending.info);
}
function handleCancelTwoFactor22() {
  pendingTwoFactor22 = null;
  return { ok: true };
}

// Everything the Account security sections need, with secrets
// reduced to flags. rulesPending = the new private fields are
// not switched on yet (2.5.22 rules draft unpublished).
async function handleGetSecurity22() {
  if (!authState) return { signedIn: false };
  const fresh = await getFreshIdToken();
  const out = { signedIn: true, rulesPending: false, loadError: null,
    firstName: '', lastName: '', recoveryEmail: '', securityQuestion: '',
    securityAnswerSet: false, totpEnabled: null, totpLoadKind24: null,
    emailNextAllowedAt: null, displayName: '',
    displayNameNextAllowedAt: null, recoveryCodesActive: null,
    createdAtMs: null, lastLoginAtMs: null, hasPassword: null };
  const rec = auth.loadRefreshToken(app.getPath('userData'));
  if (rec) out.hasPassword = rec.providerId !== 'google.com';
  if (!fresh.idToken) { out.loadError = fresh.error; out.totpLoadKind24 = 'reauth'; return out; }
  const priv = await auth.getPrivateDoc22(authState.uid, fresh.idToken);
  if (!priv.ok) {
    // v2.5.24: totpEnabled stays null (unknown). The old code
    // defaulted it to false, so a quota/rules/network read hid
    // the Turn off 2FA button and falsely showed 2FA as off.
    out.rulesPending = priv.kind === 'rules';
    out.totpLoadKind24 = priv.kind || 'server';
    out.loadError = priv.kind === 'rules'
      ? 'Account security is not switched on yet — it needs the updated Blox rules published first.'
      : priv.kind === 'quota'
        ? "Couldn't check your account security right now — Blox is busy and may have hit its daily limit. Press Check again in a bit."
        : "Couldn't load your account security right now — check your connection and press Check again.";
    return out;
  }
  const doc = priv.doc || {};
  out.firstName = typeof doc.firstName === 'string' ? doc.firstName : '';
  out.lastName = typeof doc.lastName === 'string' ? doc.lastName : '';
  out.recoveryEmail = typeof doc.recoveryEmail === 'string' && doc.recoveryEmail
    ? doc.recoveryEmail
    : (typeof doc.recoveryEmail88 === 'string' ? doc.recoveryEmail88 : '');
  out.securityQuestion = typeof doc.securityQuestion === 'string' ? doc.securityQuestion : '';
  out.securityAnswerSet = typeof doc.securityAnswerHash === 'string' && !!doc.securityAnswerHash;
  out.totpEnabled = doc.totpEnabled === true;
  const emailCd = auth.emailCooldown22(doc.emailChangedAt);
  out.emailNextAllowedAt = emailCd.allowed ? null : emailCd.nextAllowedAt;
  const nameCd = auth.displayNameCooldown22(doc.displayNameChangedAt);
  out.displayNameNextAllowedAt = nameCd.allowed ? null : nameCd.nextAllowedAt;
  const profile = await auth.getFirestoreDoc22('profiles', authState.uid, fresh.idToken);
  if (profile.ok && profile.doc && typeof profile.doc.displayName === 'string') {
    out.displayName = profile.doc.displayName;
  }
  const codes = await auth.getFirestoreDoc22('recovery90', authState.uid, fresh.idToken);
  if (codes.ok && codes.doc && Array.isArray(codes.doc.hashes)) {
    out.recoveryCodesActive = codes.doc.hashes.filter((h) => h && !h.usedAt).length;
  } else if (codes.ok) {
    out.recoveryCodesActive = 0;
  }
  const live = await auth.lookupAccount(fresh.idToken);
  if (live) { out.createdAtMs = live.createdAtMs; out.lastLoginAtMs = live.lastLoginAtMs; }
  return out;
}
function rulesPendingError22(what) {
  return { ok: false, rulesPending: true,
    error: what + ' is not switched on yet — it needs the updated Blox rules published first. Nothing was saved.' };
}
async function handleSaveRecoveryDetails22(fields) {
  if (!authState) return { ok: false, error: 'Sign in first.' };
  const f = fields || {};
  const firstName = typeof f.firstName === 'string' ? f.firstName.trim().slice(0, 50) : '';
  const lastName = typeof f.lastName === 'string' ? f.lastName.trim().slice(0, 50) : '';
  const recoveryEmail = typeof f.recoveryEmail === 'string' ? f.recoveryEmail.trim().slice(0, 254) : '';
  const securityQuestion = typeof f.securityQuestion === 'string' ? f.securityQuestion.trim().slice(0, 120) : '';
  const securityAnswer = typeof f.securityAnswer === 'string' ? f.securityAnswer : '';
  if (recoveryEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(recoveryEmail)) {
    return { ok: false, error: 'Enter a valid recovery email, or leave it empty.' };
  }
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, needsReauth: true, error: fresh.error };
  const priv = await auth.getPrivateDoc22(authState.uid, fresh.idToken);
  const existing = (priv.ok && priv.doc) || {};
  if (securityQuestion && !securityAnswer &&
      !(typeof existing.securityAnswerHash === 'string' && existing.securityAnswerHash)) {
    return { ok: false, error: 'Type the answer to your security question — that answer is what recovery will ask for.' };
  }
  const patch = {
    firstName: firstName, lastName: lastName,
    recoveryEmail: recoveryEmail, recoveryEmail88: recoveryEmail,
    securityQuestion: securityQuestion,
    username: authState.username, email: authState.email,
    updatedAtMs: Date.now()
  };
  if (securityAnswer) {
    patch.securityAnswerHash = auth.hashSecurityAnswer22(securityAnswer, authState.uid);
  } else if (!securityQuestion) {
    patch.securityAnswerHash = undefined; // clearing the question clears the answer
  }
  const res = await auth.patchPrivateDoc22(authState.uid, fresh.idToken, patch);
  if (!res.ok) {
    if (res.kind === 'rules') return rulesPendingError22('Saving recovery details');
    return { ok: false, error: "Couldn't save your recovery details — try again in a bit." };
  }
  return { ok: true, message: 'Recovery details saved. If you ever get locked out, recovery will ask for exactly this first and last name' +
    (securityQuestion ? ' and your security answer.' : '.') };
}
async function handleBeginTotp22() {
  if (!authState) return { ok: false, error: 'Sign in first.' };
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, needsReauth: true, error: fresh.error };
  const priv = await auth.getPrivateDoc22(authState.uid, fresh.idToken);
  if (priv.ok && priv.doc && priv.doc.totpEnabled === true) {
    return { ok: false, error: 'Two-factor is already on for this account. Turn it off first if you want a new key.' };
  }
  const secret = auth.generateTotpSecret22();
  pendingTotpEnroll22 = { secret: secret, expiresAt: Date.now() + TWO_FACTOR_TTL_MS22 };
  const url = auth.otpauthUrl22(authState.username, secret);
  const qr = auth.qrMatrix22(url);
  return { ok: true, secret: secret.replace(/(.{4})/g, '$1 ').trim(),
    otpauthUrl: url,
    qr: qr ? qr.modules.map((row) => row.join('')) : null };
}
async function handleConfirmTotp22(payload) {
  if (!authState) return { ok: false, error: 'Sign in first.' };
  const pending = pendingTotpEnroll22;
  if (!pending || pending.expiresAt < Date.now()) {
    pendingTotpEnroll22 = null;
    return { ok: false, error: 'That setup key expired — press Set up two-factor again for a fresh one.' };
  }
  const code = payload && typeof payload.code === 'string' ? payload.code : '';
  if (!auth.verifyTotp22(pending.secret, code)) {
    return { ok: false, error: 'That code is not right — scan the QR code (or type the key) in your authenticator app, then enter the 6-digit code it shows.' };
  }
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, needsReauth: true, error: fresh.error };
  const res = await auth.patchPrivateDoc22(authState.uid, fresh.idToken, {
    totpSecret: pending.secret, totpEnabled: true, updatedAtMs: Date.now()
  });
  if (!res.ok) {
    if (res.kind === 'rules') return rulesPendingError22('Two-factor');
    return { ok: false, error: "Couldn't turn two-factor on — try again in a bit." };
  }
  pendingTotpEnroll22 = null;
  return { ok: true, message: 'Two-factor is ON. Signing in to the launcher (and Blox) now asks for your authenticator code. Make recovery codes below too, in case you lose your phone.' };
}
// v2.5.24: turning 2FA off MUST work with ANY ONE strong proof —
// a current authenticator code, OR a one-time recovery code
// (burned), OR the account password re-entered. The old flow
// demanded password AND code together (Google accounts: code
// only, no recovery path), so losing the authenticator made
// turn-off impossible; and a failed private-doc read (quota)
// was misreported as "Two-factor is not on". Now: read/write
// failures name their real cause and say 2FA is still on, the
// write clears totpEnabled=false AND totpSecret="", and the
// result is verified by re-reading before success is claimed.
function disableFail24(kind, what) {
  const why = kind === 'quota'
    ? 'Blox is busy right now and may have hit its daily limit'
    : kind === 'rules'
      ? 'the account-security save was refused (the updated Blox rules may not be published yet)'
      : kind === 'offline'
        ? 'your connection dropped'
        : 'Blox could not finish that just now';
  return { ok: false, kind: kind || 'server', stillOn24: true,
    error: "Couldn't turn 2FA off — " + why + ' while ' + what +
      '. 2FA is still on. Wait a bit, then press Turn off 2FA again.' };
}
async function handleDisableTotp22(payload) {
  if (!authState) return { ok: false, error: 'Sign in first.' };
  const p = payload || {};
  const password = typeof p.password === 'string' ? p.password : '';
  const code = typeof p.code === 'string' ? p.code.trim() : '';
  const recoveryIn = typeof p.recoveryCode === 'string' && p.recoveryCode.trim()
    ? p.recoveryCode.trim()
    : (auth.normalizeRecoveryCode22(code).length === 10 && !/^\d{6}$/.test(code.replace(/\s+/g, ''))
      ? code : '');
  if (!password && !code && !recoveryIn) {
    return { ok: false, error: 'Prove it is you with any ONE of these: your 6-digit authenticator code, a recovery code, or your account password. You do not need all of them.' };
  }
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, needsReauth: true, error: fresh.error };
  const priv = await auth.getPrivateDoc22(authState.uid, fresh.idToken);
  if (!priv.ok) return disableFail24(priv.kind, 'checking whether 2FA is on');
  const doc = priv.doc || {};
  if (doc.totpEnabled !== true) {
    clearRemember2fa22();
    return { ok: true, alreadyOff24: true,
      message: '2FA is off. Signing in will not ask for a code.' };
  }
  const rec = auth.loadRefreshToken(app.getPath('userData'));
  const hasPassword = !rec || rec.providerId !== 'google.com';
  const wrong = [];
  let proof = null;         // 'totp' | 'recovery' | 'password'
  let recoveryBurn = null;  // { hashes } to burn after the write

  // Proof 1: current authenticator code.
  if (/^\d{6}$/.test(code.replace(/\s+/g, ''))) {
    if (auth.verifyTotp22(doc.totpSecret, code)) proof = 'totp';
    else wrong.push('that authenticator code is not right');
  }
  // Proof 2: one-time recovery code (checked now, burned after
  // the turn-off write lands so a failed write never eats it).
  if (!proof && recoveryIn) {
    const codes = await auth.getFirestoreDoc22('recovery90', authState.uid, fresh.idToken);
    if (!codes.ok) return disableFail24(codes.kind, 'checking your recovery code');
    const idx = auth.findRecoveryCode22(codes.doc, recoveryIn, authState.uid);
    if (idx >= 0) {
      proof = 'recovery';
      recoveryBurn = { hashes: codes.doc.hashes.map((h, i) =>
        i === idx ? Object.assign({}, h, { usedAt: Date.now() }) : h) };
    } else {
      wrong.push('that recovery code is not right (or was already used)');
    }
  }
  // Proof 3: account password re-entry (password accounts only;
  // Google-only accounts have no Blox password — code or
  // recovery code is their proof, and the UI says so).
  if (!proof && password) {
    if (!hasPassword) {
      wrong.push('this is a Google account, so it has no Blox password — use your authenticator code or a recovery code');
    } else {
      try {
        const user = await auth.signInWithEmail(authState.email, password);
        if (user.uid === authState.uid) proof = 'password';
        else wrong.push('that password is for a different account');
      } catch (e) {
        const msg = (e && e.message) || '';
        if (/too many tries/i.test(msg)) {
          return { ok: false, stillOn24: true,
            error: "Couldn't turn 2FA off — too many password tries. 2FA is still on. Wait a bit, or use your authenticator code or a recovery code instead." };
        }
        if (/connection|reach Blox|took too long/i.test(msg)) {
          return disableFail24('offline', 'checking your password');
        }
        wrong.push('that password is not right');
      }
    }
  }
  if (!proof) {
    return { ok: false, stillOn24: true,
      error: '2FA stays on — ' + (wrong.length ? wrong.join('; ') :
        'enter your authenticator code, a recovery code, or your account password') +
        '. Any ONE correct proof is enough.' };
  }
  const res = await auth.patchPrivateDoc22(authState.uid, fresh.idToken, {
    totpEnabled: false, totpSecret: '', updatedAtMs: Date.now()
  });
  if (!res.ok) return disableFail24(res.kind, 'saving the turn-off');
  // Burn the recovery code now that 2FA is off.
  let burnNote = '';
  if (recoveryBurn) {
    const burned = await auth.patchFirestoreDoc22('recovery90', authState.uid,
      fresh.idToken, { hashes: recoveryBurn.hashes });
    burnNote = burned.ok
      ? ' That recovery code has been used up.'
      : ' Your recovery code could not be marked used — make fresh recovery codes below to cancel the old ones.';
  }
  // Verify by re-reading; never claim success on the write alone.
  const check = await auth.getPrivateDoc22(authState.uid, fresh.idToken);
  if (!check.ok) {
    clearRemember2fa22();
    return { ok: true, verified24: false, proof24: proof,
      message: '2FA turn-off was saved, but it could not be double-checked just now (' +
        (check.kind === 'quota' ? 'Blox is busy' : 'connection trouble') +
        '). Press Check again in Settings → Security in a bit to confirm it shows off.' + burnNote };
  }
  const after = check.doc || {};
  if (after.totpEnabled === true) {
    return { ok: false, stillOn24: true,
      error: '2FA is still on — the turn-off did not stick. Press Turn off 2FA again.' };
  }
  clearRemember2fa22();
  return { ok: true, verified24: true, proof24: proof,
    message: '2FA is off. Signing in will no longer ask for a code.' + burnNote };
}
async function handleChangePassword22(payload) {
  if (!authState) return { ok: false, error: 'Sign in first.' };
  const current = payload && typeof payload.currentPassword === 'string' ? payload.currentPassword : '';
  const next = payload && typeof payload.newPassword === 'string' ? payload.newPassword : '';
  if (next.length < 6) return { ok: false, error: 'New password needs at least 6 characters.' };
  if (next === current) return { ok: false, error: 'That is already your password.' };
  let user;
  try {
    user = await auth.signInWithEmail(authState.email, current);
  } catch (e) {
    return { ok: false, error: 'Your current password is not right.' };
  }
  if (user.uid !== authState.uid) return { ok: false, error: 'That password is for a different account.' };
  try {
    const upd = await auth.updatePassword22(user.idToken, next);
    const rec = auth.loadRefreshToken(app.getPath('userData'));
    if (rec && upd.refreshToken) {
      auth.saveRefreshToken(app.getPath('userData'),
        Object.assign({}, rec, { refreshToken: upd.refreshToken, savedAt: Date.now() }));
    }
    cachedIdToken = null;
    return { ok: true, message: 'Password changed. Use the new one next time you sign in.' };
  } catch (e) {
    return { ok: false, needsReauth: !!(e && e.code === 'needs-reauth'),
      error: (e && e.message) || "Couldn't change your password — try again." };
  }
}
async function handleRegenRecoveryCodes22() {
  if (!authState) return { ok: false, error: 'Sign in first.' };
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, needsReauth: true, error: fresh.error };
  const made = auth.generateRecoveryCodes22(authState.uid);
  const res = await auth.patchFirestoreDoc22('recovery90', authState.uid, fresh.idToken, made.doc);
  if (!res.ok) {
    if (res.kind === 'rules') return rulesPendingError22('Recovery codes');
    return { ok: false, error: "Couldn't make recovery codes — try again in a bit." };
  }
  return { ok: true, codes: made.codes,
    message: 'New recovery codes made — any old codes no longer work. Save these somewhere safe; each works once.' };
}
async function handleUpdateDisplayName22(payload) {
  if (!authState) return { ok: false, error: 'Sign in first.' };
  const raw = payload && typeof payload.displayName === 'string' ? payload.displayName : '';
  const name = raw.replace(/[^a-zA-Z0-9_ .-]/g, '').trim().slice(0, 24);
  if (name.length < 1) return { ok: false, error: 'Enter a display name (letters, numbers, spaces, _ . -).' };
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, needsReauth: true, error: fresh.error };
  const priv = await auth.getPrivateDoc22(authState.uid, fresh.idToken);
  const doc = (priv.ok && priv.doc) || {};
  const cd = auth.displayNameCooldown22(doc.displayNameChangedAt);
  if (!cd.allowed) {
    return { ok: false, nextAllowedAt: cd.nextAllowedAt,
      error: 'Display names can change once every 2 weeks. You can change yours again on ' + fmtDate22(cd.nextAllowedAt) + '.' };
  }
  const wrote = await auth.patchFirestoreDoc22('profiles', authState.uid, fresh.idToken,
    { displayName: name });
  if (!wrote.ok) {
    return { ok: false, error: "Couldn't change your display name — try again in a bit." };
  }
  const stamped = await auth.patchPrivateDoc22(authState.uid, fresh.idToken, {
    displayNameChangedAt: Date.now(), updatedAtMs: Date.now()
  });
  if (!stamped.ok) {
    return { ok: true, displayName: name, rulesPending: stamped.kind === 'rules',
      message: 'Display name changed to ' + name + '. The 2-week cooldown could not be saved yet — it starts working once the updated Blox rules are published.' };
  }
  return { ok: true, displayName: name,
    message: 'Display name changed to ' + name + '. You can change it again in 2 weeks. Your username did not change.' };
}
// Locked-out recovery (signed out): the entered first/last name
// (+ security answer / recovery code) go to the owner's recovery
// queue; the owner checks them against the saved recovery
// details before any reset email is sent. Rate-limited on this
// computer: 5 requests an hour.
const recoveryAttempts22 = [];
async function handleRecoveryRequest22(payload) {
  const now = Date.now();
  while (recoveryAttempts22.length && recoveryAttempts22[0] < now - 3600000) recoveryAttempts22.shift();
  if (recoveryAttempts22.length >= 5) {
    return { ok: false, error: 'Too many recovery tries from this computer — wait an hour and try again.' };
  }
  const f = payload || {};
  const username = typeof f.username === 'string' ? f.username.trim().slice(0, 16) : '';
  const contactEmail = typeof f.contactEmail === 'string' ? f.contactEmail.trim().slice(0, 254) : '';
  const firstName = typeof f.firstName === 'string' ? f.firstName.trim().slice(0, 50) : '';
  const lastName = typeof f.lastName === 'string' ? f.lastName.trim().slice(0, 50) : '';
  const securityAnswer = typeof f.securityAnswer === 'string' ? f.securityAnswer.trim().slice(0, 120) : '';
  const code = auth.normalizeRecoveryCode22(f.code || '');
  if (username.length < 3) return { ok: false, error: 'Enter your Blox username.' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contactEmail)) {
    return { ok: false, error: 'Enter an email the owner can reach you at.' };
  }
  if (!firstName || !lastName) {
    return { ok: false, error: 'Enter the first and last name you saved in Account → Recovery details — recovery checks them.' };
  }
  if (code && !/^[0-9A-HJKMNP-TV-Z]{10}$/.test(code)) {
    return { ok: false, error: 'That recovery code does not look right — codes are 10 letters/numbers.' };
  }
  recoveryAttempts22.push(now);
  const fields = {
    username: username, contactEmail: contactEmail,
    firstName: firstName, lastName: lastName,
    securityAnswer: securityAnswer || undefined,
    code: code || undefined,
    note: 'Launcher recovery: check first/last name' +
      (securityAnswer ? ' + security answer' : '') + (code ? ' + recovery code' : '') +
      ' against saved recovery details before sending a reset email.',
    status: 'pending', createdAtMs: now
  };
  let res = await auth.submitRecoveryRequest22(fields);
  if (!res.ok && res.kind === 'rules' && code) {
    // Old rules still live: retry the old shape, details in the
    // note (owner-only queue either way), so recovery keeps
    // working before the 2.5.22 rules publish.
    res = await auth.submitRecoveryRequest22({
      username: username, code: code, contactEmail: contactEmail,
      note: ('First: ' + firstName + ' Last: ' + lastName +
        (securityAnswer ? ' Answer: ' + securityAnswer : '')).slice(0, 300),
      status: 'pending', createdAtMs: now
    });
  }
  if (!res.ok) {
    if (res.kind === 'rules') {
      return { ok: false, rulesPending: true,
        error: 'Recovery details are not switched on yet — they need the updated Blox rules published first. If you have a recovery code, add it above and try again; that path already works.' };
    }
    return { ok: false, error: res.kind === 'offline'
      ? "Couldn't reach Blox — check your connection and try again."
      : "Couldn't send your recovery request — try again in a bit." };
  }
  return { ok: true, message: 'Recovery request sent. The owner checks your first and last name' +
    (securityAnswer ? ' and security answer' : '') +
    ' against what you saved — if they match, a password reset email goes to your account email. Wrong details are refused.' };
}
async function handlePasswordResetEmail22(payload) {
  const email = payload && typeof payload.email === 'string' ? payload.email.trim() : '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, error: 'Enter the email on your Blox account.' };
  }
  await auth.sendPasswordReset22(email);
  // Same copy whether or not the account exists.
  return { ok: true, message: 'If a Blox account uses that email, a password reset link is on its way to that inbox.' };
}

function createLauncherWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    resizable: true,
    frame: false,
    title: 'Lumiblox',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    backgroundColor: '#101014',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, 'launcher-preload.js')
    }
  });
  launcherWindow = win;
  win.loadFile(path.join(__dirname, 'launcher.html'));
  win.webContents.on('did-finish-load', () => {
    sendAuth();
    // The launcher's OWN update check runs on launch INDEPENDENT
    // of sign-in — it needs no Blox account — and never interferes
    // with the Blox page check below (separate channel, own flag).
    // v2.5.4: the launch check is the AUTOMATIC one — a newer
    // version downloads + applies by itself, no button press.
    // v2.5.21: stagger the three launch checks after first
    // paint instead of firing them all at once — the window
    // and the cached Library paint first, network checks
    // follow seconds later (silent auto-update unchanged).
    setTimeout(() => fire(() => checkLauncherUpdate(true)), 1200);
    setTimeout(() => fire(() => checkPackUpdates31()), 6000);
    // v2.5.31 periodic: launcher + game-pack updates pop up too.
    const updMs31 = Math.max(60000, parseInt(process.env.BLOX_UPDATE_CHECK_MS || '1800000', 10) || 1800000);
    setInterval(() => { fire(() => checkLauncherUpdate()); fire(() => checkPackUpdates31()); }, updMs31);
    // Bloxnite needs no login, so its update check runs on launch
    // either way — signed in or not — on its own channel.
    setTimeout(() => fire(() => checkBloxniteUpdates()), 3000);
    // Signed in already (session persisted): straight to the library.
    // Signed out: the login screen shows, and the Blox card stays
    // hidden until sign-in — but the Bloxnite card is visible, since
    // Bloxnite needs no account.
    if (authState) setTimeout(() => fire(() => checkForUpdates()), 4500);
  });
  win.on('closed', () => { launcherWindow = null; });
  return win;
}

// v2.4 self-update: no login gate — checking the launcher's own
// update needs no Blox account, and the check already ran on
// launch. Download/restart are the user's own launcher, not Blox.
ipcMain.on('launcher:check-update', () => { fire(() => checkLauncherUpdate(false, true)); fire(() => checkPackUpdates31(true)); });
ipcMain.on('launcher:update-snooze', (event, fields) => {
  const f = fields || {}; const key = String(f.key || '');
  if (/^[A-Za-z0-9_.:-]{1,80}$/.test(key)) saveSnooze31(key, f.choice === 'remind' ? 'remind' : 'later');
  if (key.indexOf('launcher:') === 0) sendLauncherUpdate({ popupShow: false });
});
ipcMain.on('launcher:download-update', () => { fire(() => downloadLauncherUpdate()); });
ipcMain.on('launcher:restart', () => { fire(() => restartLauncher()); });
// v2.5.4 — the renderer cancels the automatic-restart countdown on
// any click or keypress: clear the deferred flag and the autoRestart
// marker so a later status update never restarts the countdown, and
// leave state 'ready' + the Restart button exactly as a manual
// download would.
ipcMain.on('launcher:cancel-auto-restart', () => {
  pendingAutoRestart = false;
  if (launcherUpdateState.state === 'ready' && launcherUpdateState.autoRestart) {
    sendLauncherUpdate({ autoRestart: false });
  }
});
safeHandle('launcher:update-state', () => launcherUpdateState, () => launcherUpdateState);
ipcMain.on('launcher:full-download', () => {
  try { shell.openExternal(FULL_DOWNLOAD_URL); } catch (e) { /* no browser available */ }
});
// v2.5.49 (Jeffery): gear-menu Account opens the account page on
// the Lumiblox website in the browser. Fixed URL only — the
// renderer cannot supply a different address. No credentials or
// tokens are passed; the site signs in with the same account.
const ACCOUNT_PAGE_URL49 = 'https://bt6wmsn7nh-lang.github.io/lumiblox/account.html';
ipcMain.on('launcher:open-account-website', () => {
  try { shell.openExternal(ACCOUNT_PAGE_URL49); } catch (e) { /* no browser available */ }
});
// v2.5.54 (Jeffery): uninstall popup -> custom NSIS uninstaller.
// Only ever launches Uninstall.exe sitting beside the app exe
// (written by installer/lumiblox.nsi); zip installs get honest
// instructions instead. deleteData is passed as /DELETE_DATA=1,
// which the uninstaller page also asks about.
ipcMain.handle('launcher:uninstall-app', async (event, payload) => {
  try {
    const exeDir = path.dirname(process.execPath);
    const un = path.join(exeDir, 'Uninstall.exe');
    if (!fs.existsSync(un)) {
      return { ok: false, error: 'This copy was installed from the zip, so there is no uninstaller. Close Lumiblox and delete its folder, or reinstall with Lumiblox-Setup to get the uninstaller.' };
    }
    const args = payload && payload.deleteData ? ['/DELETE_DATA=1'] : [];
    const { spawn } = require('child_process');
    spawn(un, args, { detached: true, stdio: 'ignore' }).unref();
    setTimeout(() => { try { app.quit(); } catch (e) {} }, 600);
    return { ok: true, message: 'Uninstaller opened — Lumiblox will close now.' };
  } catch (e) {
    return { ok: false, error: 'Could not open the uninstaller. Use Windows Settings → Apps → Lumiblox → Uninstall.' };
  }
});


// ---- Avatar + Avatar Creator (v2.5.27, same as Blox V1.28) ----
// Shared wearing/owned/Coins through profiles/{uid} (social.js
// avatar27); publishing is 25 Coins into createdItems, 70% per
// sale. Signed-out / offline / no-token all refuse honestly.
async function handleGetAvatar27() {
  if (!authState) return { ok: false, kind: 'auth', error: 'Sign in to see your avatar.' };
  const call = await callWithTokenRetry(
    (token) => social.getAvatar27(authState.uid, token, authState.username),
    isAuthFailureResult);
  if (call.result && call.result.ok) return call.result;
  if (!call.idToken) return { ok: false, kind: 'auth',
    error: 'Sign in again to load your avatar — your saved sign-in could not be refreshed.' };
  return call.result || { ok: false, error: "Couldn't load your avatar right now — try again in a bit." };
}
async function handlePublishAvatar27(payload) {
  if (!authState) return { ok: false, kind: 'auth', error: 'Sign in first — then creating is a few taps.' };
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, kind: 'auth', needsReauth: true,
    error: 'Sign in again to publish — you have not been charged.' };
  return social.publishAvatarItem27(authState.uid, authState.username, fresh.idToken, payload || {});
}
async function handleEquipAvatar27(payload) {
  if (!authState) return { ok: false, kind: 'auth', error: 'Sign in first.' };
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, kind: 'auth', needsReauth: true,
    error: 'Sign in again to change what you are wearing.' };
  return social.equipAvatarItem27(authState.uid, authState.username, fresh.idToken, payload || {});
}

// ---- Store + Friends + News (v2.5.5) ----
// All three are behind the same login gate as the library: the
// handlers return { ok: false, error } while signed out, exactly
// as requireSignedIn refuses Play/Download (but as a result
// object, since the renderer asked for data). Every read/write
// goes through social.js — the main process only owns the session
// (authState) and the fresh ID token (getFreshIdToken).
async function handleGetFriends(opts) {
  if (!authState) return { ok: false, error: 'Sign in to see your friends.' };
  if (isCachedOnly(opts)) {
    return cachedFriendsResult() || { ok: false, noCache: true, error: 'No saved friends list yet.' };
  }
  // v2.5.16: detailed result + 401 force-refresh/retry once. The
  // friends read is allowed by the live rules; failures here are
  // auth/offline/server and the copy now says which.
  let call = null;
  try {
    call = await sharedFriendsList21(authState.uid, 5000);
  } catch (e) { call = null; }
  const res = call && call.result;
  if (!res || !res.ok || !Array.isArray(res.friends)) {
    const kind = (res && res.kind) || (call && !call.idToken ? 'auth' : 'server');
    const copy = kind === 'auth'
      ? 'Sign in again to see your friends — your saved sign-in could not be refreshed.'
      : kind === 'rules'
        ? "Couldn't load your friends — Blox refused the request. Sign out and sign in again, then try once more."
        : kind === 'offline'
          ? "Couldn't load your friends — check your connection and try again."
          : (res && res.quota)
            ? social.quotaCopy("Couldn't load your friends")
            : "Couldn't load your friends right now — try again in a bit.";
    return cachedFriendsResult({ refreshError: kind }) ||
      { ok: false, kind: kind, quota: !!(res && res.quota),
        status: (res && res.status) || 0, error: copy };
  }
  let list = res.friends.slice();
  const fresh = { idToken: call.idToken };
  // v2.5.34: shared friends list = legacy friends/{uid}/list PLUS
  // profiles/{uid}.friends[] (Blox/Lumilox/Lumiblox same list);
  // blocked players are hidden from Friends (shown in Social > Blocked).
  try {
    const myProfile34 = await social.fetchProfile(authState.uid, fresh.idToken);
    const blocked34 = (myProfile34 && Array.isArray(myProfile34.blocked)) ? myProfile34.blocked : [];
    const profileFriends34 = (myProfile34 && Array.isArray(myProfile34.friends)) ? myProfile34.friends : [];
    for (const fu of profileFriends34) {
      if (typeof fu === 'string' && fu && fu !== authState.uid && !list.some((f) => f.friendUid === fu)) {
        list.push({ friendUid: fu, friendUsername: fu });
      }
    }
    if (blocked34.length) list = list.filter((f) => blocked34.indexOf(f.friendUid) < 0);
  } catch (e) { /* legacy list still stands */ }
  const now = Date.now();
  // v2.5.21: one :batchGet for every friend's profile +
  // Bloxnite presence (was 2 requests per friend). Falls back
  // to the old per-friend reads if the batch is refused.
  const realFriends = list.filter((f) => !social.isBotUid(f.friendUid));
  let batch = null;
  if (realFriends.length) {
    const paths = [];
    for (const f of realFriends) {
      paths.push('profiles/' + f.friendUid);
      paths.push('bloxnite_presence/' + f.friendUid);
      paths.push('presence/' + f.friendUid);
    }
    try { batch = await social.batchGetDocs(paths, fresh.idToken); } catch (e) { batch = null; }
  }
  const friends = await Promise.all(list.map(async (f) => {
    // Bot friends are local-only friendships: no profile doc
    // exists for them, so there is no presence to read — name
    // only, never an invented status.
    if (social.isBotUid(f.friendUid)) {
      return { uid: f.friendUid, username: f.friendUsername, bot: true, presence: { label: 'Bot — plays in Blox only', kind: 'bot' } };
    }
    let profile = null;
    let bn = null;
    if (batch) {
      profile = batch.get('profiles/' + f.friendUid) || null;
      const rawBn = batch.get('bloxnite_presence/' + f.friendUid);
      bn = rawBn ? {
        username: (typeof rawBn.username === 'string') ? rawBn.username : null,
        inBloxnite: rawBn.inBloxnite === true,
        lastSeen: (typeof rawBn.lastSeen === 'number') ? rawBn.lastSeen : null
      } : null;
    } else {
      const results = await Promise.all([
        social.fetchProfile(f.friendUid, fresh.idToken).catch(() => null),
        social.fetchBloxnitePresence(f.friendUid, fresh.idToken).catch(() => null)
      ]);
      profile = results[0];
      bn = results[1];
    }
    const rawPresence28 = batch ? batch.get('presence/' + f.friendUid) : null;
    const cross28 = social.sanitizePresence28(rawPresence28, now);
    const basePresence28 = social.presenceLabel(profile || null, bn || null, now);
    return {
      uid: f.friendUid,
      username: (profile && profile.username) || f.friendUsername,
      bot: false,
      presence: cross28 && (cross28.online || cross28.away)
        ? Object.assign({}, basePresence28, cross28)
        : basePresence28,
      lastSeen: (profile && typeof profile.lastSeen === 'number') ? profile.lastSeen : null,
      plusActive: !!(profile && social.plusFromProfile38(profile, f.friendUid).active)
    };
  }));
  updateCache((cache) => {
    cache.friends = { uid: authState.uid, savedAtMs: Date.now(),
      friends: social.sanitizeCachedFriends(friends) };
  });
  return { ok: true, friends: friends };
}

// The messages of one friend's thread. Friends-only: the thread
// is only read when the other side is on MY friends list.
async function handleGetChatMessages(friendUid, opts) {
  if (!authState) return { ok: false, error: 'Sign in to read messages.' };
  if (typeof friendUid !== 'string' || !friendUid) return { ok: false, error: 'Pick a friend to chat with.' };
  if (social.isBotUid(friendUid)) return { ok: false, error: 'Bot friends only chat inside Blox — the launcher can\'t message them.' };
  if (isCachedOnly(opts)) {
    return cachedChatResult(friendUid) || { ok: false, noCache: true, error: 'No saved messages yet.' };
  }
  let fcall = null;
  try {
    // v2.5.21: the friends-only check reuses a friends list
    // read in the last minute instead of re-reading it (plus
    // every profile) on each chat open.
    fcall = await sharedFriendsList21(authState.uid, 60000);
  } catch (e) { fcall = null; }
  const fres = fcall && fcall.result;
  if (!fres || !fres.ok || !Array.isArray(fres.friends)) {
    return cachedChatResult(friendUid, { refreshError: (fres && fres.kind) || 'load' }) ||
      { ok: false, kind: (fres && fres.kind) || 'server',
        quota: !!(fres && fres.quota), status: (fres && fres.status) || 0,
        error: (fres && fres.kind === 'offline')
          ? "Couldn't check your friends — check your connection and try again."
          : (fres && fres.quota)
            ? social.quotaCopy("Couldn't check your friends")
            : "Couldn't check your friends right now — try again in a bit." };
  }
  const list = fres.friends;
  const fresh = { idToken: fcall.idToken };
  let isFriend34 = list.some((f) => f && f.friendUid === friendUid);
  if (!isFriend34) {
    try {
      const mp34 = await social.fetchProfile(authState.uid, fresh.idToken);
      isFriend34 = !!(mp34 && Array.isArray(mp34.friends) && mp34.friends.indexOf(friendUid) >= 0
        && !(Array.isArray(mp34.blocked) && mp34.blocked.indexOf(friendUid) >= 0));
    } catch (e) { /* legacy check stands */ }
  }
  if (!isFriend34) {
    // Not a friend any more: the saved thread must not resurrect.
    updateCache((cache) => {
      if (cache.chat && cache.chat.uid === authState.uid) delete cache.chat.threads[friendUid];
    });
    return { ok: false, error: 'Only friends can message each other in Blox — add them as a friend first.' };
  }
  const cid = social.chatIdFor(authState.uid, friendUid);
  let mcall = null;
  try {
    mcall = await callWithTokenRetry(
      (token) => social.listMessagesResult(cid, token), isAuthFailureResult);
  } catch (e) { mcall = null; }
  const mres = mcall && mcall.result;
  if (!mres || !mres.ok || !Array.isArray(mres.messages)) {
    return cachedChatResult(friendUid, { refreshError: (mres && mres.kind) || 'load' }) ||
      { ok: false, kind: (mres && mres.kind) || 'server',
        quota: !!(mres && mres.quota), status: (mres && mres.status) || 0,
        error: (mres && mres.kind === 'offline')
          ? "Couldn't load the messages — check your connection and try again."
          : (mres && mres.quota)
            ? social.quotaCopy("Couldn't load the messages")
            : "Couldn't load the messages right now — try again in a bit." };
  }
  const messages = mres.messages;
  updateCache((cache) => {
    if (!cache.chat || cache.chat.uid !== authState.uid) cache.chat = { uid: authState.uid, threads: {} };
    cache.chat.threads[friendUid] = { savedAtMs: Date.now(),
      messages: social.sanitizeCachedMessages(messages) };
    const ids = Object.keys(cache.chat.threads);
    if (ids.length > 20) {
      ids.sort((a, b) => (cache.chat.threads[a].savedAtMs || 0) - (cache.chat.threads[b].savedAtMs || 0));
      for (const id of ids.slice(0, ids.length - 20)) delete cache.chat.threads[id];
    }
  });
  return { ok: true, chatId: cid, messages: messages };
}

// Send one DM to a friend. The friends-only policy is enforced in
// social.sendDm (friends list + msgFrom) before any write; a
// refused or failed send comes back as { ok: false, error } with
// the honest reason.
async function handleSendDm(payload) {
  if (!authState) return { ok: false, error: 'Sign in to send messages.' };
  const friendUid = (payload && typeof payload.friendUid === 'string') ? payload.friendUid : '';
  const text = (payload && typeof payload.text === 'string') ? payload.text : '';
  if (!friendUid) return { ok: false, error: 'Pick a friend to message.' };
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, error: 'Sign in again to send messages — this sign-in has no saved sign-in to refresh.' };
  let fres = null;
  try { fres = await social.listFriendsResult(authState.uid, fresh.idToken); } catch (e) { fres = null; }
  const list = fres && fres.ok ? fres.friends : null;
  if (!Array.isArray(list)) {
    return { ok: false, kind: (fres && fres.kind) || 'server',
      quota: !!(fres && fres.quota),
      error: (fres && fres.kind === 'offline')
        ? "Couldn't check your friends — check your connection and try again."
        : (fres && fres.quota)
          ? social.quotaCopy("Couldn't check your friends")
          : "Couldn't check your friends right now — try again in a bit." };
  }
  let isFriend = list.some((f) => f.friendUid === friendUid);
  if (!isFriend) {
    try {
      const mp34 = await social.fetchProfile(authState.uid, fresh.idToken);
      isFriend = !!(mp34 && Array.isArray(mp34.friends) && mp34.friends.indexOf(friendUid) >= 0
        && !(Array.isArray(mp34.blocked) && mp34.blocked.indexOf(friendUid) >= 0));
    } catch (e) { /* legacy check stands */ }
  }
  const friendProfile = await social.fetchProfile(friendUid, fresh.idToken);
  return social.sendDm({
    myUid: authState.uid, myUsername: authState.username, friendUid: friendUid,
    text: text, idToken: fresh.idToken, friendProfile: friendProfile, isFriend: isFriend
  });
}

// ---- Launcher games (v2.5.9): separate from Blox, always FREE ----
// Games made in the launcher do NOT go into Blox: they live in the
// launcherGames collection (cloud) or a local drafts file, carry a
// creator-designed character, and are played in the launcher's own
// play window (below). No prices, no Coins, no cart, no checkout —
// Blox, Bloxnite and every launcher game are free, always. All
// seven handlers are behind the login gate; the uid and tokens
// never cross to the renderer (ownerUid is stripped from every row).
// Until the rules draft is published, cloud calls come back
// rulesPending and local drafts carry the whole creative surface:
// create/design/save/playtest work, publish says so honestly.
function lgLocalPath() {
  return path.join(app.getPath('userData'), 'launcher-games-local.json');
}

function lgMyLocalGames() {
  if (!authState) return [];
  return social.loadLocalGames(lgLocalPath())
    .filter((g) => !g.ownerUid || g.ownerUid === authState.uid);
}

function lgSaveMyLocalGames(games) {
  // Keep other accounts' drafts on this PC untouched: rewrite only
  // my slice of the file.
  const others = social.loadLocalGames(lgLocalPath())
    .filter((g) => g.ownerUid && authState && g.ownerUid !== authState.uid);
  return social.saveLocalGames(lgLocalPath(), others.concat(games));
}

// Renderer-safe row: no ownerUid, ever. mine/source ride along so
// the UI can badge Published/Draft/Local without a second call.
function lgRow(game, mine, includeCode) {
  const row = {
    id: game.id,
    name: game.name,
    description: game.description,
    ownerName: game.ownerName,
    character: game.character,
    image: social.sanitizeLgImage(game.image),
    logo: social.sanitizeLgLogo(game.logo),
    published: game.published === true,
    source: game.source || 'cloud',
    mine: mine === true,
    createdAtMs: game.createdAtMs,
    updatedAtMs: game.updatedAtMs,
    builtinGame: game.builtinGame === true,
    genre: typeof game.genre === 'string' ? game.genre : '',
    emoji: typeof game.emoji === 'string' ? game.emoji : '',
    gradient: typeof game.gradient === 'string' ? game.gradient : ''
  };
  if (includeCode) row.code = game.code;
  return row;
}

// v2.5.14 — truthful failure kinds end to end (see social.js):
// 'rules' (403/PERMISSION_DENIED, rules update unpublished),
// 'offline' (no response: throw/timeout), 'server' (any other
// HTTP answer, or a malformed body). Handlers pass kind + the
// already kind-truthful social copy through instead of collapsing
// every failure into "check your connection".
function lgKindOf(res) {
  if (res && (res.kind === 'rules' || res.kind === 'offline' || res.kind === 'server')) return res.kind;
  if (res && res.rulesPending) return 'rules';
  if (res && res.network) return 'offline';
  return 'server';
}
// Copy for a failure that needs a consequence suffix ("Your draft
// is still saved…"): rules copy, connection copy ONLY when
// offline, generic copy when the server answered.
function lgErrorCopy(res, offlineCopy, serverCopy, suffix) {
  const kind = lgKindOf(res);
  // v2.5.17 quota: social's error already carries the busy /
  // daily-limit copy with the right verb — keep it, add suffix.
  const base = kind === 'rules' ? social.LG_RULES_COPY
    : kind === 'offline' ? offlineCopy
    : (res && res.quota && res.error) ? res.error
    : (res && res.quota) ? social.quotaCopy('That online change could not finish')
    : serverCopy;
  return suffix ? base + ' ' + suffix : base;
}

async function lgOwnerName(idToken) {
  let username = authState ? authState.username : '';
  if (idToken && authState) {
    try {
      const profile = await social.fetchProfile(authState.uid, idToken);
      if (profile && typeof profile.username === 'string' && profile.username) username = profile.username;
    } catch (e) { /* session username stands */ }
  }
  return social.sanitizeOwnerName(username);
}

// My launcher games: cloud own + local drafts merged, newest
// first. A rulesPending cloud still returns the local drafts (with
// the flag) — never a fake empty list. Templates ride along for
// the editor (the 9 templates; see social.js for the
// launcher-honest Coins divergences from .92).
async function handleLgList(opts) {
  if (!authState) return { ok: false, error: 'Sign in to see your games.' };
  const local = lgMyLocalGames();
  let cloud = [];
  let rulesPending = false;
  let cloudError = null;
  let cloudErrorKind = null;
  let cloudErrorQuota = false;
  let fromCache = false;
  let savedAtMs = null;
  const cachedCreate = () => {
    const cache = loadCache();
    return (cache.create && cache.create.uid === authState.uid) ? cache.create : null;
  };
  if (isCachedOnly(opts)) {
    const c = cachedCreate();
    if (!c && !local.length) return { ok: false, noCache: true, error: 'No saved games list yet.' };
    cloud = c ? c.games : [];
    fromCache = !!c;
    savedAtMs = c ? c.savedAtMs : null;
  } else {
  const fresh = await getFreshIdToken();
  if (fresh.idToken) {
    let res = null;
    try {
      res = (await callWithTokenRetry(
        (token) => social.listMyLauncherGames(token, authState.uid), isAuthFailureResult)).result;
    } catch (e) { res = null; }
    if (res && res.ok && Array.isArray(res.games)) {
      cloud = res.games;
      updateCache((cache) => {
        cache.create = { uid: authState.uid, savedAtMs: Date.now(),
          games: social.sanitizeCachedGames(cloud, true) };
      });
    } else if (res && res.rulesPending) { rulesPending = true; cloudErrorKind = 'rules'; }
    else { cloudError = (res && res.error) || "Couldn't load launcher games right now — try again in a bit."; cloudErrorKind = lgKindOf(res); cloudErrorQuota = !!(res && res.quota); }
    if ((!res || !res.ok)) {
      const c = cachedCreate();
      if (c) { cloud = c.games; fromCache = true; savedAtMs = c.savedAtMs; }
    }
  } else {
    // No saved sign-in to refresh: the cloud was never reached, so
    // this is the offline case — local drafts still return below.
    cloudError = 'Couldn\'t reach your online games — showing the drafts saved on this PC.';
    cloudErrorKind = 'offline';
    const c = cachedCreate();
    if (c) { cloud = c.games; fromCache = true; savedAtMs = c.savedAtMs; }
  }
  }
  // A local mirror (local-cloud-<id>, written when a cloud save was
  // rules-denied) and its cloud original are ONE game: show the
  // newer of the two, never both. The mirror carries the edits, but
  // the cloud original owns the published flag: a deduped mirror of
  // a published game must still badge Published (the Store lists
  // the original), so the flag is synced from the cloud copy onto
  // the mirror row — and persisted, so later offline lists and the
  // editor stay honest too.
  const cloudById = {};
  for (const g of cloud) cloudById[g.id] = g;
  const mirroredCloudIds = {};
  const localRows = [];
  let mirrorFlagsChanged = false;
  for (const g of local) {
    const mirrorOf = g.id.indexOf('local-cloud-') === 0 ? g.id.slice('local-cloud-'.length) : null;
    if (mirrorOf && cloudById[mirrorOf]) {
      const cloudPublished = cloudById[mirrorOf].published === true;
      if ((g.published === true) !== cloudPublished) {
        g.published = cloudPublished;
        mirrorFlagsChanged = true;
      }
      if ((g.updatedAtMs || 0) >= (cloudById[mirrorOf].updatedAtMs || 0)) {
        mirroredCloudIds[mirrorOf] = true;
        localRows.push(lgRow(g, true, true));
      }
      continue; // cloud copy is newer — the stale mirror stays hidden
    }
    localRows.push(lgRow(g, true, true));
  }
  if (mirrorFlagsChanged) lgSaveMyLocalGames(local); // best effort; the row above is already correct
  const games = cloud.filter((g) => !mirroredCloudIds[g.id])
    .map((g) => lgRow(g, true, true)).concat(localRows);
  games.sort((a, b) => ((b.updatedAtMs || 0) - (a.updatedAtMs || 0)));
  return {
    ok: true, games: games, rulesPending: rulesPending,
    cloudError: cloudError, cloudErrorKind: cloudErrorKind,
    cloudErrorQuota: cloudErrorQuota,
    fromCache: fromCache, stale: fromCache, savedAtMs: savedAtMs,
    templates: social.CODE90_TEMPLATES,
    starterCode: social.STARTER_CODE
  };
}

// ---- Library + downloads (v2.5.11): Store -> Library -> Download ----
// Local state only (see social.js): the library file says which
// published games were added/downloaded on THIS computer, and each
// downloaded game is a package file with its full payload. Playing
// from the Store/Library runs the package — never a fresh cloud fetch
// — so a downloaded game keeps working offline and even if the Store
// list can't load. Nothing here writes to the cloud or the rules.
function lgLibraryPath() {
  return path.join(app.getPath('userData'), 'launcher-library.json');
}
function lgPackagesDir() {
  return path.join(app.getPath('userData'), 'launcher-game-packages');
}
function lgPackagePath(id) {
  const cleanId = social.sanitizeLibraryGameId(id);
  if (!cleanId) return null;
  return path.join(lgPackagesDir(), cleanId + '.json');
}
function lgLoadLibrary() {
  const state = social.loadLibraryState(lgLibraryPath());
  // v2.5.12 one-time migration (see social.migrateBuiltinLibrary):
  // already-downloaded Blox/Bloxnite stay in the Library downloaded;
  // never-downloaded ones start out of it. Persisted immediately so
  // membership is never re-derived from disk again — uninstalling
  // (entry kept) or removing a game afterwards sticks across
  // restarts. If the save fails, the migrated state still governs
  // this run and the next load retries the same derivation; every
  // membership-changing handler saves the whole state, and the
  // uninstall handlers load (migrating) before deleting any file,
  // so a downloaded game can never be lost by a failed first save.
  if (social.migrateBuiltinLibrary(state, {
    blox: !!installedPagePath(),
    bloxnite: !!installedBloxnitePath()
  }, Date.now())) {
    lgSaveLibrary(state);
  }
  return state;
}
function lgSaveLibrary(state) {
  return social.saveLibraryState(lgLibraryPath(), state);
}
// A Store/Library row: the public game fields (no code, no ownerUid)
// plus where the game stands on this computer. downloadSizeBytes is
// the honest package size Download would write; sizeBytes is the
// downloaded package's real size once it is on disk.
function lgLibraryRow(game, entry, mine) {
  const row = lgRow(game, mine, false);
  const st = social.libraryEntryState(entry, game.updatedAtMs);
  row.inLibrary = st.inLibrary;
  row.downloaded = st.downloaded;
  row.downloading = lgDownloadingIds.has(game.id);
  row.updateAvailable = st.updateAvailable;
  row.addedAtMs = entry ? entry.addedAtMs : null;
  row.downloadedAtMs = entry ? entry.downloadedAtMs : null;
  row.sourceUpdatedAtMs = entry ? entry.sourceUpdatedAtMs : null;
  row.sizeBytes = entry ? entry.sizeBytes : null;
  row.downloadSizeBytes = social.libraryPackageSizeBytes(game);
  return row;
}
// v2.5.19 — built-in launcher games: bundled with the launcher,
// always in the Store (even offline / rules-pending), free like
// everything. Add -> Download writes the normal library package
// from the bundled code (no cloud fetch); Play runs that package
// in the standalone game window, same as any launcher game.
function builtinGameById(id) {
  const cleanId = social.sanitizeLibraryGameId(id);
  if (!cleanId) return null;
  const g = builtinGames.BUILTIN_GAMES.find((x) => x.id === cleanId);
  return g ? Object.assign({}, g, { character: social.defaultLauncherCharacter() }) : null;
}
function builtinStoreRows(state) {
  return builtinGames.BUILTIN_GAMES.map((g) => {
    const game = Object.assign({}, g, { character: social.defaultLauncherCharacter() });
    return lgLibraryRow(game, state.games[g.id] || null, false);
  });
}
function mergeBuiltinRows(rows, state) {
  const ids = new Set(rows.map((r) => r.id));
  return builtinStoreRows(state).filter((r) => !ids.has(r.id)).concat(rows);
}
function sendLgDownloadStatus(id, state, message) {
  // v2.5.18: the Downloads entry follows the same real states.
  if (state === 'done' || state === 'error') finishDownload18(id, state, message);
  try {
    if (launcherWindow && !launcherWindow.isDestroyed()) {
      launcherWindow.webContents.send('launcher:lg-download-status',
        { id: id, state: state, message: message || '' });
    }
  } catch (e) { /* the feed must never break a download */ }
}
// Fetch one published game fresh and validate it for Add/Download.
// Downloading your OWN published game is allowed — published is the
// only gate. Every failure is honest and changes no local state.
async function lgFetchPublished(id) {
  const cleanId = social.sanitizeLibraryGameId(id);
  if (!cleanId || social.isBuiltinLibraryId(cleanId)) {
    // Blox/Bloxnite ids are reserved (v2.5.12): they are added via
    // their own Store cards, never as launcher games.
    return { ok: false, error: 'That game can\'t be added to your Library.' };
  }
  const builtin = builtinGameById(cleanId);
  if (builtin) {
    if (!social.makeLibraryPackage(builtin, Date.now())) {
      return { ok: false, error: 'That game couldn\'t be downloaded — its saved data isn\'t in a shape the launcher can install.' };
    }
    return { ok: true, game: builtin };
  }
  const fresh = await getFreshIdToken();
  const res = await social.getLauncherGame(fresh.idToken, cleanId);
  if (!res.ok) {
    if (res.notFound) purgeCachedGame(cleanId); // deleted: never resurrect from cache
    // res.error is already kind-truthful (rules / offline /
    // server / notFound) — pass it and the kind through as-is.
    return {
      ok: false, rulesPending: res.rulesPending === true,
      kind: lgKindOf(res), quota: res.quota === true, status: res.status || 0,
      notFound: res.notFound === true,
      error: res.error || 'Couldn\'t load that game right now — try again in a bit.'
    };
  }
  if (!res.game || res.game.id !== cleanId || res.game.published !== true) {
    return { ok: false, error: 'That game isn\'t published, so it can\'t be downloaded from the Store.' };
  }
  if (!social.makeLibraryPackage(res.game, Date.now())) {
    return { ok: false, error: 'That game couldn\'t be downloaded — its saved data isn\'t in a shape the launcher can install.' };
  }
  return { ok: true, game: res.game };
}

// Add to Library (from the Store): validates the published game
// exists, then records the entry. Adding twice is a friendly no-op.
async function handleLgAddToLibrary(payload) {
  if (!authState) return { ok: false, error: 'Sign in to use your Library.' };
  const id = payload && payload.id;
  const cleanId = social.sanitizeLibraryGameId(id);
  if (!cleanId) return { ok: false, error: 'That game can\'t be added to your Library.' };
  const state = lgLoadLibrary();
  if (state.games[cleanId]) {
    return { ok: true, alreadyInLibrary: true, entry: state.games[cleanId] };
  }
  const got = await lgFetchPublished(cleanId);
  if (!got.ok) return got;
  const entry = social.libraryAdd(state, cleanId, Date.now());
  if (!lgSaveLibrary(state)) {
    return { ok: false, error: 'Couldn\'t save your Library on this computer — try again.' };
  }
  return {
    ok: true, entry: entry,
    game: lgLibraryRow(got.game, entry, got.game.ownerUid === authState.uid),
    message: got.game.name + ' added to your Library — free, like everything here. Download it here to play.'
  };
}

// Download (or Update) a launcher game, from the Library only:
// the game must already be in the Library (added from the Store
// first — no shortcut that skips Add to Library). Fetch the
// published doc fresh, save its package atomically, record size +
// source version. Any failure leaves the previous state (and any
// older downloaded package) exactly as it was — no partial
// package, ever.
async function handleLgDownload(payload) {
  if (!authState) return { ok: false, error: 'Sign in to download games.' };
  const id = payload && payload.id;
  const cleanId = social.sanitizeLibraryGameId(id);
  if (!cleanId) return { ok: false, error: 'That game can\'t be downloaded.' };
  if (lgDownloadingIds.has(cleanId)) {
    return { ok: false, downloading: true, error: 'That game is already downloading — give it a moment.' };
  }
  if (!lgLoadLibrary().games[cleanId]) {
    return { ok: false, notInLibrary: true,
      error: 'Add that game to your Library from the Store first, then download it in your Library. It\'s free.' };
  }
  lgDownloadingIds.add(cleanId);
  // v2.5.18: one small JSON package fetch — no byte progress exists
  // for it, so the Downloads entry is indeterminate and has no
  // cancel button. Name from the saved Store list when known.
  const cachedName = (() => {
    try {
      const c = loadCache();
      const g = c.store && c.store.games.find((x) => x.id === cleanId);
      return g && g.name ? g.name : 'Launcher game';
    } catch (e) { return 'Launcher game'; }
  })();
  startDownloadEntry18(cleanId, cachedName, { kind: 'launcher-game',
    message: 'Downloading the game package…' });
  sendLgDownloadStatus(cleanId, 'downloading', 'Downloading…');
  try {
    const got = await lgFetchPublished(cleanId);
    if (!got.ok) {
      sendLgDownloadStatus(cleanId, 'error', got.error);
      return got;
    }
    if (downloads18[cleanId]) downloads18[cleanId].name = got.game.name;
    const now = Date.now();
    const pkg = social.makeLibraryPackage(got.game, now);
    const sizeBytes = social.saveLibraryPackage(lgPackagePath(cleanId), pkg);
    if (sizeBytes === null) {
      const error = 'Couldn\'t save the download on this computer — check the launcher can write its files and try again.';
      sendLgDownloadStatus(cleanId, 'error', error);
      return { ok: false, error: error };
    }
    const state = lgLoadLibrary();
    const wasDownloaded = !!(state.games[cleanId] && state.games[cleanId].downloadedAtMs);
    const entry = social.libraryMarkDownloaded(state, cleanId, {
      downloadedAtMs: now,
      sourceUpdatedAtMs: got.game.updatedAtMs,
      sizeBytes: sizeBytes
    });
    if (!lgSaveLibrary(state)) {
      // The package is on disk but the Library file didn't save: say
      // so honestly. The game still plays from the package once the
      // entry records it; pressing Download again finishes the job.
      const error = got.game.name + ' downloaded, but your Library couldn\'t be saved — press Download again to finish.';
      sendLgDownloadStatus(cleanId, 'error', error);
      return { ok: false, error: error };
    }
    if (downloads18[cleanId]) { downloads18[cleanId].total = sizeBytes; downloads18[cleanId].received = sizeBytes; }
    const message = got.game.name + (wasDownloaded ? ' updated' : ' downloaded') +
      ' — free, and ready to play from your Library.';
    sendLgDownloadStatus(cleanId, 'done', message);
    return {
      ok: true, entry: entry, sizeBytes: sizeBytes, message: message,
      game: lgLibraryRow(got.game, entry, got.game.ownerUid === authState.uid)
    };
  } finally {
    if (downloads18[cleanId] && downloads18[cleanId].state === 'downloading') {
      finishDownload18(cleanId, 'error', 'Download did not finish — try again from your Library.');
    }
    lgDownloadingIds.delete(cleanId);
    maybeStartAutoRestart(); // a download counts as busy, like Blox/Bloxnite
  }
}

// Uninstall a launcher game: removes the downloaded package from
// this computer and clears the download record, but KEEPS the
// Library entry (Download shows again) and never touches the
// creator's game, your Create draft, or the cloud doc. If that game
// is open, its window closes first — same as Blox uninstall.
async function handleLgUninstall(payload) {
  if (!authState) return { ok: false, error: 'Sign in to use your Library.' };
  const id = payload && payload.id;
  const cleanId = social.sanitizeLibraryGameId(id);
  // Reserved builtin ids (v2.5.12) are never launcher games.
  if (!cleanId || social.isBuiltinLibraryId(cleanId)) {
    return { ok: false, error: 'That game isn\'t in your Library.' };
  }
  if (lgDownloadingIds.has(cleanId)) {
    return { ok: false, error: 'Wait for the download to finish before uninstalling.' };
  }
  const state = lgLoadLibrary();
  if (!state.games[cleanId]) return { ok: false, error: 'That game isn\'t in your Library.' };
  if (typeof lgLaunch !== 'undefined' && lgLaunch && lgLaunch.gameId === cleanId) {
    lgLaunch.aborted = true; // a still-loading launch must not reopen it
    await closeLgPlayWindow();
  }
  const pkgPath = lgPackagePath(cleanId);
  let freedBytes = state.games[cleanId].sizeBytes;
  try { freedBytes = fs.statSync(pkgPath).size; } catch (e) { /* already gone */ }
  try { fs.unlinkSync(pkgPath); } catch (e) { /* already gone is fine */ }
  try { fs.unlinkSync(pkgPath + '.' + process.pid + '.tmp'); } catch (e) {}
  const entry = social.libraryMarkUninstalled(state, cleanId);
  if (!lgSaveLibrary(state)) {
    return { ok: false, error: 'The download was removed, but your Library couldn\'t be saved — refresh to see where it landed.' };
  }
  return {
    ok: true, entry: entry, freedBytes: freedBytes,
    message: 'Uninstalled from this computer. It stays in your Library and the Store — download it again any time, free.'
  };
}

// Remove from Library: drops the entry entirely. A downloaded game
// must be uninstalled first, so no package is ever orphaned.
async function handleLgRemoveFromLibrary(payload) {
  if (!authState) return { ok: false, error: 'Sign in to use your Library.' };
  const id = payload && payload.id;
  const cleanId = social.sanitizeLibraryGameId(id);
  // Reserved builtin ids (v2.5.12) are never launcher games.
  if (!cleanId || social.isBuiltinLibraryId(cleanId)) {
    return { ok: false, error: 'That game isn\'t in your Library.' };
  }
  if (lgDownloadingIds.has(cleanId)) {
    return { ok: false, error: 'Wait for the download to finish first.' };
  }
  const state = lgLoadLibrary();
  if (!state.games[cleanId]) return { ok: true, alreadyRemoved: true };
  if (state.games[cleanId].downloadedAtMs) {
    return { ok: false, error: 'Uninstall the game first, then remove it from your Library.' };
  }
  if (!social.libraryRemove(state, cleanId)) {
    return { ok: false, error: 'Couldn\'t remove that game from your Library.' };
  }
  if (!lgSaveLibrary(state)) {
    return { ok: false, error: 'Couldn\'t save your Library on this computer — try again.' };
  }
  // Clean up any stray package file for a not-downloaded entry.
  try { fs.unlinkSync(lgPackagePath(cleanId)); } catch (e) { /* none there */ }
  return { ok: true, message: 'Removed from your Library. It is still in the Store, free, if you want it back.' };
}

// My Library: ONLY the games added from the Store. Downloaded games
// are read from their packages, so they stay listed and playable
// even when the Store fetch fails or we're offline. The published
// list is fetched best-effort to enrich added-not-downloaded cards
// and to spot updates; its failure is reported, never faked away.
async function handleLgLibrary(opts) {
  if (!authState) return { ok: false, error: 'Sign in to see your Library.' };
  const state = lgLoadLibrary();
  const ids = Object.keys(state.games);
  let publishedById = {};
  let rulesPending = false;
  let cloudError = null;
  let cloudErrorKind = null;
  let fromCache = false;
  let savedAtMs = null;
  const enrichFromStoreCache = () => {
    const cache = loadCache();
    if (!cache.store) return false;
    for (const g of cache.store.games) publishedById[g.id] = g;
    fromCache = true;
    savedAtMs = cache.store.savedAtMs;
    return true;
  };
  if (isCachedOnly(opts)) {
    enrichFromStoreCache();
  } else {
    // v2.5.16: check the Store list even with an empty Library, so
    // the calm rules/cloud note shows instead of a silent empty grid.
    let res = null;
    try {
      res = (await sharedPublishedGames21()).result;
    } catch (e) { res = null; }
    if (res && res.ok && Array.isArray(res.games)) {
      for (const g of res.games) publishedById[g.id] = g;
      updateCache((cache) => {
        cache.store = { savedAtMs: Date.now(),
          games: social.sanitizeCachedGames(res.games, false) };
      });
    } else if (res && res.rulesPending) {
      rulesPending = true;
      cloudErrorKind = 'rules';
      enrichFromStoreCache();
    } else {
      // Downloaded games below still list and play from their
      // packages; only the Store check failed, and the copy says
      // which kind of failure it was.
      cloudErrorKind = lgKindOf(res);
      cloudError = cloudErrorKind === 'offline'
        ? 'Couldn\'t check the Store — check your connection and try again. Downloaded games below still play.'
        : (res && res.quota)
          ? social.quotaCopy("Couldn't check the Store") + ' Downloaded games below still play.'
          : 'Couldn\'t check the Store right now — try again in a bit. Downloaded games below still play.';
      enrichFromStoreCache();
    }
  }
  for (const bg of builtinGames.BUILTIN_GAMES) {
    if (!publishedById[bg.id]) {
      publishedById[bg.id] = Object.assign({}, bg, { character: social.defaultLauncherCharacter() });
    }
  }
  const games = ids.map((id) => {
    const entry = state.games[id];
    const published = publishedById[id] || null;
    let game = published;
    if (!game && entry.downloadedAtMs) {
      game = social.loadLibraryPackage(lgPackagePath(id), id);
    }
    if (!game) {
      // Added but not downloaded, and the Store can't be reached:
      // an honest placeholder card — Download still works by id.
      game = {
        id: id, name: 'Launcher Game', description: '',
        ownerName: '', character: social.defaultLauncherCharacter(),
        image: '', logo: '', published: true, source: 'cloud',
        createdAtMs: null, updatedAtMs: entry.sourceUpdatedAtMs,
        ownerUid: ''
      };
      const row = lgLibraryRow(game, entry, false);
      row.metaAvailable = false;
      row.downloadSizeBytes = null;
      return row;
    }
    const row = lgLibraryRow(game, entry, game.ownerUid === authState.uid);
    row.metaAvailable = true;
    // Update detection always compares against the PUBLISHED copy,
    // even when the card itself is drawn from the downloaded package.
    if (published) {
      row.updateAvailable = social.libraryEntryState(entry, published.updatedAtMs).updateAvailable;
      row.downloadSizeBytes = social.libraryPackageSizeBytes(published);
    }
    return row;
  });
  games.sort((a, b) => ((b.addedAtMs || 0) - (a.addedAtMs || 0)));
  return { ok: true, games: games, rulesPending: rulesPending, cloudError: cloudError, cloudErrorKind: cloudErrorKind, cloudErrorQuota: !!(cloudError && /daily limit/.test(cloudError)), fromCache: fromCache, stale: fromCache, savedAtMs: savedAtMs };
}

// The Store's launcher-games section: published games only, no code
// in the payload, each row carrying its Library/download state on
// this computer. Rules-pending is reported as itself, never as
// "no games yet" (Blox/Bloxnite pinned cards still show above it).
async function handleLgStore(opts) {
  if (!authState) return { ok: false, error: 'Sign in to see the Store.' };
  if (isCachedOnly(opts)) {
    return cachedStoreResult() || { ok: false, noCache: true, games: [], error: 'No saved Store list yet.' };
  }
  // Published reads are public, so a token-less session still works;
  // a 401 (bad cached token) force-refreshes and retries once.
  let res = null;
  try {
    res = (await sharedPublishedGames21()).result;
  } catch (e) { res = null; }
  if (!res || !res.ok || !Array.isArray(res.games)) {
    // Last-good list first, labelled stale with the failure kind
    // attached (rules stays a calm note in the renderer); the
    // kind-truthful error only when there is nothing saved.
    const kind = lgKindOf(res);
    const cached = cachedStoreResult({
      rulesPending: kind === 'rules', kind: kind,
      quota: !!(res && res.quota),
      status: (res && res.status) || 0,
      refreshError: (res && res.error) || 'Couldn\'t load launcher games right now — try again in a bit.'
    });
    if (cached) return cached;
    return {
      ok: false, games: [], rulesPending: !!(res && res.rulesPending),
      kind: kind, quota: !!(res && res.quota), status: (res && res.status) || 0,
      error: (res && res.error) || 'Couldn\'t load launcher games right now — try again in a bit.'
    };
  }
  updateCache((cache) => {
    cache.store = { savedAtMs: Date.now(),
      games: social.sanitizeCachedGames(res.games, false) };
  });
  const state = lgLoadLibrary();
  return {
    ok: true, rulesPending: false,
    games: mergeBuiltinRows(res.games.map((g) => lgLibraryRow(g, state.games[g.id] || null,
      g.ownerUid === authState.uid)), state)
  };
}

// New game: cloud first; any cloud failure saves a local draft
// instead and says WHICH failure it was — rules-pending
// (permission-denied), offline (no response / no saved sign-in to
// refresh), or a server error (the server answered and refused) —
// never "offline" for a server error. A validation refusal is
// returned as-is (no draft of a nameless/over-cap game).
async function handleLgCreate(payload) {
  if (!authState) return { ok: false, error: 'Sign in to make a game.' };
  const p = payload || {};
  const fresh = await getFreshIdToken();
  const ownerName = await lgOwnerName(fresh.idToken);
  let cloudFailure = null;
  if (fresh.idToken) {
    const res = await social.createLauncherGame(fresh.idToken, authState.uid, ownerName, p);
    if (res.ok) return { ok: true, game: lgRow(res.game, true, true), rulesPending: false };
    if (res.validation) return { ok: false, error: res.error };
    cloudFailure = res;
  }
  const made = social.makeLocalLauncherGame(authState.uid, ownerName, p);
  if (!made.ok) return { ok: false, error: made.error };
  const local = lgMyLocalGames();
  local.unshift(made.game);
  if (!lgSaveMyLocalGames(local)) {
    return { ok: false, error: 'Couldn\'t save the draft on this PC — check the launcher can write its files and try again.' };
  }
  const rulesPending = !!(cloudFailure && cloudFailure.rulesPending);
  // No token at all (cloud never tried) and a network failure (no
  // response) are the offline case. A server that answered with an
  // error is not offline and must not be reported as such.
  const offline = !rulesPending &&
    (!cloudFailure || lgKindOf(cloudFailure) === 'offline');
  const serverError = !rulesPending && !offline;
  return {
    ok: true, game: lgRow(made.game, true, true), rulesPending: rulesPending,
    offline: offline, serverError: serverError,
    fallback: rulesPending ? 'rules' : (offline ? 'offline' : 'server'),
    quota: !!(cloudFailure && cloudFailure.quota),
    message: rulesPending
      ? 'Saved as a local draft on this PC — online launcher games are waiting on a rules update.'
      : offline
        ? 'Saved as a local draft on this PC — you\'re offline or signed in without a saved sign-in. Publish it later to put it online.'
        : (cloudFailure && cloudFailure.quota)
          ? 'Saved as a local draft on this PC — Blox is busy right now and may have hit its daily limit. Publish it later to put it online.'
          : 'Saved as a local draft on this PC — the online save hit a server error. Publish it later to put it online.'
  };
}

function lgFindLocal(id) {
  const local = lgMyLocalGames();
  const idx = local.findIndex((g) => g.id === id);
  return { local: local, idx: idx, game: idx >= 0 ? local[idx] : null };
}

// Save edits, routed by source. Local saves never need the network.
async function handleLgSave(payload) {
  if (!authState) return { ok: false, error: 'Sign in to save your game.' };
  const p = payload || {};
  if (typeof p.id !== 'string' || !p.id) return { ok: false, error: 'Pick a game first.' };
  const v = social.validateLauncherGameFields(p);
  if (!v.ok) return { ok: false, error: v.error };
  if (p.source === 'local' || p.id.indexOf('local-') === 0) {
    const found = lgFindLocal(p.id);
    if (!found.game) return { ok: false, error: 'That local draft no longer exists — refresh your games.' };
    const now = Date.now();
    const updated = Object.assign({}, found.game, {
      name: v.name, description: v.description, code: v.code,
      character: v.character,
      image: (p.image === undefined) ? (found.game.image || '') : v.image,
      logo: (p.logo === undefined) ? (found.game.logo || '') : v.logo,
      updatedAtMs: now
    });
    found.local[found.idx] = updated;
    if (!lgSaveMyLocalGames(found.local)) {
      return { ok: false, error: 'Couldn\'t save the draft on this PC — your code is still here.' };
    }
    return { ok: true, updatedAtMs: now, game: lgRow(updated, true, true), rulesPending: false };
  }
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, error: 'Sign in again to save online — this sign-in has no saved sign-in to refresh. Your code is still here.' };
  const res = await social.saveLauncherGame(fresh.idToken, authState.uid, p.id, p);
  if (!res.ok && res.rulesPending === true) {
    // Cloud save denied by the not-yet-published rules: keep the
    // edits as a local mirror copy (deterministic id, so repeated
    // saves update the same copy) and report saved-on-this-computer
    // as { ok:true, rulesPending:true }. Hard failures stay ok:false.
    const ownerName = await lgOwnerName(fresh.idToken);
    const now = Date.now();
    const found = lgFindLocal('local-cloud-' + p.id);
    const mirror = {
      id: 'local-cloud-' + p.id,
      ownerUid: authState.uid, ownerName: ownerName,
      name: v.name, description: v.description, code: v.code,
      character: v.character,
      image: (p.image === undefined) ? ((found.game && found.game.image) || '') : v.image,
      logo: (p.logo === undefined) ? ((found.game && found.game.logo) || '') : v.logo,
      // Keep the original's published flag if a previous mirror
      // already learned it (list sync); unknown starts unpublished
      // and the next list dedupe corrects it from the cloud copy.
      published: !!(found.game && found.game.published === true),
      createdAtMs: now, updatedAtMs: now, source: 'local'
    };
    if (found.game) {
      mirror.createdAtMs = found.game.createdAtMs || now;
      found.local[found.idx] = mirror;
    } else {
      found.local.unshift(mirror);
    }
    if (!lgSaveMyLocalGames(found.local)) {
      return { ok: false, rulesPending: true, error: 'Online saving is waiting on a rules update, and the local copy could not be saved on this PC either — your code is still here.' };
    }
    return { ok: true, updatedAtMs: now, game: lgRow(mirror, true, true), rulesPending: true,
      message: 'Saved on this computer — online launcher games are waiting on a rules update.' };
  }
  if (!res.ok) return { ok: false, error: res.error, rulesPending: false, kind: lgKindOf(res) };
  return { ok: true, updatedAtMs: res.updatedAtMs, game: lgRow(res.game, true, true), rulesPending: false };
}

// Publish / unpublish, free always. Cloud games toggle in place. A
// local draft publishing is the cloud upload: create it published,
// and only then remove the local copy — any failure keeps the
// local draft exactly as it was.
async function handleLgPublish(payload) {
  if (!authState) return { ok: false, error: 'Sign in to publish.' };
  const p = payload || {};
  if (typeof p.id !== 'string' || !p.id) return { ok: false, error: 'Pick a game first.' };
  const published = p.published === true;
  if (p.source === 'local' || p.id.indexOf('local-') === 0) {
    const found = lgFindLocal(p.id);
    if (!found.game) return { ok: false, error: 'That local draft no longer exists — refresh your games.' };
    const isMirror = found.game.id.indexOf('local-cloud-') === 0;
    if (!published && !isMirror) {
      // A plain local draft is already unpublished — nothing to do online.
      return { ok: true, game: lgRow(found.game, true, true), rulesPending: false };
    }
    const fresh = await getFreshIdToken();
    if (!fresh.idToken) {
      return { ok: false, game: lgRow(found.game, true, true), rulesPending: false,
        error: 'Sign in again to ' + (published ? 'publish' : 'unpublish') + ' — this sign-in has no saved sign-in to refresh. Your draft is still saved on this PC.' };
    }
    if (!published) {
      // Unpublishing a mirror toggles the ORIGINAL cloud game off
      // the shelf. The mirror (with its unsynced edits) stays on
      // this PC, now badged unpublished; any failure keeps both
      // exactly as they were and says so.
      const cloudId = found.game.id.slice('local-cloud-'.length);
      const toggled = await social.setLauncherGamePublished(fresh.idToken, authState.uid, cloudId, false);
      if (!toggled.ok) {
        return { ok: false, game: lgRow(found.game, true, true),
          rulesPending: toggled.rulesPending === true, kind: lgKindOf(toggled),
          error: lgErrorCopy(toggled,
            'Could not unpublish online — check your connection and try again.',
            'Could not unpublish online right now — try again in a bit.',
            'Your game is still published online.') };
      }
      found.game.published = false;
      lgSaveMyLocalGames(found.local);
      return { ok: true, game: lgRow(found.game, true, true), rulesPending: false };
    }
    const ownerName = await lgOwnerName(fresh.idToken);
    // A published game must have an image (v2.5.10): picture of the
    // game if we can take one, generated cover if not — either way
    // publish proceeds, and the image is kept locally first so a
    // failed upload never loses it.
    const ensured = await ensureLgPublishImage(found.game, p.coverImage);
    if (ensured.image && ensured.image !== found.game.image) {
      found.game.image = ensured.image;
      lgSaveMyLocalGames(found.local);
    }
    // A local mirror of a cloud game publishes by saving + toggling
    // the ORIGINAL cloud game, never by creating a duplicate.
    if (found.game.id.indexOf('local-cloud-') === 0) {
      const cloudId = found.game.id.slice('local-cloud-'.length);
      const saved = await social.saveLauncherGame(fresh.idToken, authState.uid, cloudId, found.game);
      const toggled = saved.ok
        ? await social.setLauncherGamePublished(fresh.idToken, authState.uid, cloudId, true)
        : saved;
      if (!toggled.ok) {
        return { ok: false, game: lgRow(found.game, true, true),
          rulesPending: toggled.rulesPending === true, kind: lgKindOf(toggled),
          error: lgErrorCopy(toggled,
            'Could not publish online — check your connection and try again.',
            'Could not publish online right now — try again in a bit.',
            'Your draft is still saved on this PC.') };
      }
      found.local.splice(found.idx, 1);
      lgSaveMyLocalGames(found.local);
      return { ok: true, game: lgRow(toggled.game, true, true), rulesPending: false,
        imageKind: ensured.kind, message: ensured.message };
    }
    const res = await social.createLauncherGame(fresh.idToken, authState.uid, ownerName, {
      name: found.game.name, description: found.game.description,
      code: found.game.code, character: found.game.character,
      image: found.game.image, logo: found.game.logo, published: true
    });
    if (!res.ok) {
      return { ok: false, game: lgRow(found.game, true, true),
        rulesPending: res.rulesPending === true, kind: lgKindOf(res),
        error: lgErrorCopy(res,
          'Couldn\'t publish online — check your connection and try again.',
          'Couldn\'t publish online right now — try again in a bit.',
          'Your draft is still saved on this PC.') };
    }
    found.local.splice(found.idx, 1);
    lgSaveMyLocalGames(found.local); // cloud copy exists now; a stale local copy is the worst case
    return { ok: true, game: lgRow(res.game, true, true), rulesPending: false,
      imageKind: ensured.kind, message: ensured.message };
  }
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, error: 'Sign in again to publish — this sign-in has no saved sign-in to refresh.' };
  let imageKind = null;
  let imageMessage = '';
  if (published) {
    // Cloud game publishing: ensure the required image first
    // (picture or cover, never blocking), save it image-only, then
    // toggle. A failed image save still publishes and says so.
    try {
      const got = await social.getLauncherGame(fresh.idToken, p.id);
      if (got.ok && got.game.ownerUid === authState.uid && !got.game.image) {
        const ensured = await ensureLgPublishImage(got.game, p.coverImage);
        imageKind = ensured.kind;
        imageMessage = ensured.message;
        if (ensured.image) {
          const savedImg = await social.setLauncherGameImageLogo(
            fresh.idToken, authState.uid, p.id, { image: ensured.image });
          if (!savedImg.ok) {
            imageMessage = 'Your game published, but its picture could not save online yet — Retake image in Create adds it.';
          }
        }
      }
    } catch (e) { /* publish proceeds; the toggle reports honestly */ }
  }
  const res = await social.setLauncherGamePublished(fresh.idToken, authState.uid, p.id, published);
  if (!res.ok) return { ok: false, error: res.error, rulesPending: res.rulesPending === true, kind: lgKindOf(res) };
  return { ok: true, game: lgRow(res.game, true, true), rulesPending: false,
    imageKind: imageKind, message: imageMessage };
}

// Delete, routed by source. A plain local draft deletes locally; a
// plain cloud game deletes online. A local-cloud-* mirror is ONE
// game with its cloud original (the deduped list row), so deleting
// the mirror deletes the ORIGINAL first and only then removes the
// mirror — deleting just the mirror would resurrect the cloud copy
// in the next list (and leave a published game in the Store). If
// the cloud delete is denied or fails, both copies stay and the
// error says nothing was deleted. Symmetrically, deleting a cloud
// game also removes any stale mirror of it, for the same reason.
async function handleLgDelete(payload) {
  if (!authState) return { ok: false, error: 'Sign in to delete a game.' };
  const p = payload || {};
  if (typeof p.id !== 'string' || !p.id) return { ok: false, error: 'Pick a game first.' };
  if (p.id.indexOf('local-cloud-') === 0) {
    const cloudId = p.id.slice('local-cloud-'.length);
    const fresh = await getFreshIdToken();
    if (!fresh.idToken) {
      return { ok: false, rulesPending: false,
        error: 'Sign in again to delete online — this sign-in has no saved sign-in to refresh. Nothing was deleted.' };
    }
    const res = await social.deleteLauncherGame(fresh.idToken, authState.uid, cloudId);
    // notFound means the original is already gone — the goal is met
    // and the mirror can go. Any other failure keeps both copies.
    if (!res.ok && !res.notFound) {
      return { ok: false, rulesPending: res.rulesPending === true, kind: lgKindOf(res),
        error: res.rulesPending
          ? 'Couldn\'t delete this game online — launcher games are waiting on a rules update, so nothing was deleted. Try again after the update.'
          : lgErrorCopy(res,
            'Couldn\'t delete this game online — check your connection and try again.',
            'Couldn\'t delete this game online right now — try again in a bit.',
            'Nothing was deleted.') };
    }
    const found = lgFindLocal(p.id);
    if (found.game) {
      found.local.splice(found.idx, 1);
      if (!lgSaveMyLocalGames(found.local)) {
        return { ok: false, rulesPending: false,
          error: 'The online copy is deleted, but the copy on this PC couldn\'t be removed — delete it again to finish.' };
      }
    }
    return { ok: true };
  }
  if (p.source === 'local' || p.id.indexOf('local-') === 0) {
    const found = lgFindLocal(p.id);
    if (!found.game) return { ok: true }; // already gone
    found.local.splice(found.idx, 1);
    if (!lgSaveMyLocalGames(found.local)) {
      return { ok: false, error: 'Couldn\'t delete the local draft — try again.' };
    }
    return { ok: true };
  }
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, error: 'Sign in again to delete online — this sign-in has no saved sign-in to refresh.' };
  const res = await social.deleteLauncherGame(fresh.idToken, authState.uid, p.id);
  if (!res.ok) return { ok: false, error: res.error, rulesPending: res.rulesPending === true, kind: lgKindOf(res) };
  const stale = lgFindLocal('local-cloud-' + p.id);
  if (stale.game) {
    stale.local.splice(stale.idx, 1);
    lgSaveMyLocalGames(stale.local); // best effort; a leftover mirror is the worst case
  }
  return { ok: true };
}

// ---- Play a launcher game (v2.5.9, standalone identity v2.5.10) ----
// The downloaded Blox page is still the engine underneath (hidden
// window + game preload SSO, poll for S.user + THREE + startPlay,
// ONE injected script snapshots the player's look, applies the
// creator's character, starts the game in test mode — single-player
// by construction: no play counts, no presence, no multiplayer, no
// Coin payouts — restores the look in a finally, reports a probe).
// What the PLAYER sees since v2.5.10 is the game's own identity,
// not Blox: a visible splash window with the game's image/logo (or
// its styled name + character cover) while the engine loads behind
// it, the window title locked to the game name, a per-window icon
// from the logo/character, in-game Blox branding suppressed by the
// injected cosmetic block below, and leaving = close the game
// window (or in-game Leave under a game-branded cover), which
// returns focus to the launcher — recreating it if it was closed.
// Practice bots stay suppressed (BOT_DEFS = [] around the start)
// and the equipped pet too, so the creator's character is who you
// play. Maintenance lock / bans refuse inside startPlay and are
// surfaced honestly — never bypassed, never hidden.
// IMAGE (v2.5.10): every game has one, required to publish,
// auto-generated by taking a picture of the game (capturePage in a
// visible Retake playtest, or a hidden capture at publish) with a
// generated character cover as the never-blocking fallback. LOGO is
// optional: an uploaded image, else the styled game name.
let lgPlayWindow = null;
let lgSplashWindow = null;
let lgPlayState = null; // 'loading' | 'playing'
let lgPlayExitTimer = null;
let lgLaunch = null; // the claimed launch (loading or playing) — claimed synchronously
let lgLaunchSeq = 0;
let lgAppQuitting = false;
const LG_PLAY_TIMEOUT_MS = (function () {
  const n = parseInt(process.env.BLOX_LG_PLAY_TIMEOUT_MS || '20000', 10);
  return (typeof n === 'number' && !isNaN(n) && n > 0) ? n : 20000;
})();
const LG_CAPTURE_DELAY_MS = (function () {
  const n = parseInt(process.env.BLOX_LG_CAPTURE_DELAY_MS || '3000', 10);
  return (typeof n === 'number' && !isNaN(n) && n >= 0) ? n : 3000;
})();
const LG_CAPTURE_SETTLE_MS = (function () {
  const n = parseInt(process.env.BLOX_LG_CAPTURE_SETTLE_MS || '2500', 10);
  return (typeof n === 'number' && !isNaN(n) && n >= 0) ? n : 2500;
})();

function lgSleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function escLgHtml(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// The game's public identity, sanitized from any source (stored
// game, editor payload, renderer hint). image/logo only ever pass
// social.js's data-URL sanitizer.
function lgIdentity(src) {
  const g = src || {};
  return {
    name: (typeof g.name === 'string' && g.name.trim()) ? g.name.trim().slice(0, 60) : 'Launcher Game',
    ownerName: social.sanitizeOwnerName(g.ownerName),
    description: (typeof g.description === 'string') ? g.description.slice(0, 500) : '',
    character: social.sanitizeLauncherCharacter(g.character),
    image: social.sanitizeLgImage(g.image),
    logo: social.sanitizeLgLogo(g.logo)
  };
}

// The blocky character as CSS blocks (same shapes as the Create
// designer preview) — splash cover, generated-cover art and the
// pause/menu mark all reuse it. Colors are normalized #rrggbb.
function lgCharacterFigureHtml(ch, scale) {
  const c = social.sanitizeLauncherCharacter(ch);
  const u = scale || 1;
  const px = (n) => Math.round(n * u) + 'px';
  const hat = (c.hat && c.hat !== 'none')
    ? '<div style="width:' + px(58) + ';height:' + px(12) + ';border-radius:' + px(6) + ' ' + px(6) + ' 0 0;background:#f5b301"></div>' : '';
  return '<div style="display:flex;flex-direction:column;align-items:center" aria-hidden="true">' + hat +
    '<div style="width:' + px(56) + ';height:' + px(13) + ';border-radius:' + px(7) + ' ' + px(7) + ' 0 0;background:' + c.hairColor + '"></div>' +
    '<div style="width:' + px(54) + ';height:' + px(46) + ';border-radius:' + px(6) + ';background:' + c.head + ';position:relative">' +
    '<span style="position:absolute;top:' + px(17) + ';left:' + px(14) + ';width:' + px(6) + ';height:' + px(9) + ';border-radius:' + px(3) + ';background:#23252b"></span>' +
    '<span style="position:absolute;top:' + px(17) + ';right:' + px(14) + ';width:' + px(6) + ';height:' + px(9) + ';border-radius:' + px(3) + ';background:#23252b"></span>' +
    '<span style="position:absolute;left:50%;top:' + px(27) + ';width:' + px(20) + ';height:' + px(11) + ';margin-left:' + px(-10) + ';border-bottom:' + Math.max(2, Math.round(3 * u)) + 'px solid #23252b;border-radius:0 0 ' + px(12) + ' ' + px(12) + '"></span></div>' +
    '<div style="display:flex;align-items:flex-start;margin-top:' + px(3) + '">' +
    '<div style="width:' + px(15) + ';height:' + px(58) + ';border-radius:' + px(5) + ';background:' + c.arms + '"></div>' +
    '<div style="width:' + px(56) + ';height:' + px(62) + ';border-radius:' + px(6) + ';margin:0 ' + px(3) + ';background:' + c.torso + '"></div>' +
    '<div style="width:' + px(15) + ';height:' + px(58) + ';border-radius:' + px(5) + ';background:' + c.arms + '"></div></div>' +
    '<div style="display:flex;margin-top:' + px(3) + '">' +
    '<div style="width:' + px(25) + ';height:' + px(56) + ';border-radius:' + px(5) + ';background:' + c.legs + '"></div>' +
    '<div style="width:' + px(25) + ';height:' + px(56) + ';border-radius:' + px(5) + ';margin-left:' + px(6) + ';background:' + c.legs + '"></div></div></div>';
}

// Pure builder (exported for tests + renders): the splash page.
// Game image as backdrop (or the generated character cover), logo
// image or the styled game name, "by {owner}", a loading bar and a
// status line main updates. Inline CSS only, no scripts, no Blox
// branding anywhere. All interpolated text is escaped; image/logo
// are sanitized data URLs before they reach here.
function buildLgSplashHtml(game, status) {
  const id = lgIdentity(game);
  const backdrop = id.image
    ? '<img class="bg" src="' + id.image + '" alt="">'
    : '<div class="bg cover"><div class="cover-fig">' + lgCharacterFigureHtml(id.character, 1.6) + '</div></div>';
  const logo = id.logo
    ? '<img class="logo" src="' + id.logo + '" alt="' + escLgHtml(id.name) + '">'
    : '<div class="logo-name">' + escLgHtml(id.name) + '</div>';
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + escLgHtml(id.name) + '</title><style>' +
    '*{box-sizing:border-box}html,body{margin:0;height:100%;background:#0f141c;color:#eef1f6;' +
    'font-family:system-ui,-apple-system,"Segoe UI",sans-serif;overflow:hidden}' +
    '.bg{position:fixed;inset:0;width:100%;height:100%;object-fit:cover}' +
    '.bg.cover{background:radial-gradient(120% 120% at 50% 20%,' + id.character.torso + '55,#0f141c 70%);' +
    'display:flex;align-items:center;justify-content:center}' +
    '.shade{position:fixed;inset:0;background:linear-gradient(180deg,rgba(10,14,22,.25),rgba(10,14,22,.82) 78%)}' +
    '.card{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;' +
    'padding:48px 32px 64px;text-align:center}' +
    '.logo{max-width:min(420px,72vw);max-height:180px;object-fit:contain;filter:drop-shadow(0 6px 24px rgba(0,0,0,.55))}' +
    '.logo-name{font-size:clamp(38px,7vw,72px);font-weight:900;letter-spacing:.5px;line-height:1.05;' +
    'text-shadow:0 4px 28px rgba(0,0,0,.7);max-width:90vw;overflow-wrap:break-word}' +
    '.by{margin-top:12px;font-size:17px;font-weight:700;color:#c6d0e0;text-shadow:0 2px 12px rgba(0,0,0,.8)}' +
    '.bar{margin-top:34px;width:min(420px,72vw);height:8px;border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden}' +
    '.bar i{display:block;height:100%;width:38%;border-radius:99px;background:' + id.character.torso + ';' +
    'animation:lgload 1.15s ease-in-out infinite alternate}' +
    '@keyframes lgload{from{transform:translateX(-30%)}to{transform:translateX(190%)}}' +
    '.status{margin-top:16px;font-size:15px;font-weight:700;color:#eef1f6;text-shadow:0 2px 12px rgba(0,0,0,.8)}' +
    '.hint{margin-top:8px;font-size:13px;color:#9aa7bd;text-shadow:0 2px 12px rgba(0,0,0,.8)}' +
    '</style></head><body>' + backdrop + '<div class="shade"></div><div class="card">' + logo +
    '<div class="by">by ' + escLgHtml(id.ownerName) + '</div>' +
    '<div class="bar"><i></i></div>' +
    '<div class="status" id="lgStatus">' + escLgHtml(status || ('Starting ' + id.name + '…')) + '</div>' +
    '<div class="hint">Close this window to cancel. In the game, close the game window to go back to the launcher.</div>' +
    '</div></body></html>';
}

// ---- Window icon from the game (logo, else character bitmap) ----
// Pure rect fills into a raw BGRA bitmap (Electron's createFromBitmap
// format) — no canvas dependency in main. Exported for tests.
function lgHexRgb(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return [35, 37, 43];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lgBitmapRect(buf, w, h, x, y, rw, rh, rgb) {
  const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(w, Math.ceil(x + rw)), y1 = Math.min(h, Math.ceil(y + rh));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * w + xx) * 4;
      buf[i] = rgb[2]; buf[i + 1] = rgb[1]; buf[i + 2] = rgb[0]; buf[i + 3] = 255; // BGRA
    }
  }
}
function buildLgIconBitmap(character, size) {
  const s = size || 256;
  const c = social.sanitizeLauncherCharacter(character);
  const buf = Buffer.alloc(s * s * 4);
  const u = s / 256;
  const torso = lgHexRgb(c.torso);
  lgBitmapRect(buf, s, s, 0, 0, s, s, [15, 20, 28]);
  lgBitmapRect(buf, s, s, 0, s * 0.62, s, s * 0.38, [torso[0] >> 2, torso[1] >> 2, torso[2] >> 2]);
  // arms, torso, legs, head, hair/hat, eyes — the designer figure, bust-cropped
  lgBitmapRect(buf, s, s, 52 * u, 128 * u, 34 * u, 112 * u, lgHexRgb(c.arms));
  lgBitmapRect(buf, s, s, 170 * u, 128 * u, 34 * u, 112 * u, lgHexRgb(c.arms));
  lgBitmapRect(buf, s, s, 92 * u, 128 * u, 72 * u, 128 * u, torso);
  lgBitmapRect(buf, s, s, 78 * u, 30 * u, 100 * u, 92 * u, lgHexRgb(c.head));
  lgBitmapRect(buf, s, s, 74 * u, 18 * u, 108 * u, 26 * u,
    (c.hat && c.hat !== 'none') ? [245, 179, 1] : lgHexRgb(c.hairColor));
  lgBitmapRect(buf, s, s, 104 * u, 68 * u, 12 * u, 18 * u, [35, 37, 43]);
  lgBitmapRect(buf, s, s, 140 * u, 68 * u, 12 * u, 18 * u, [35, 37, 43]);
  lgBitmapRect(buf, s, s, 112 * u, 96 * u, 32 * u, 7 * u, [35, 37, 43]);
  return buf;
}
function lgWindowIcon(game) {
  try {
    if (!nativeImage) return null;
    const id = lgIdentity(game);
    if (id.logo) {
      let img = nativeImage.createFromDataURL(id.logo);
      if (img && !img.isEmpty()) {
        try { img = img.resize({ width: 256, height: 256 }); } catch (e) { /* keep original */ }
        return img;
      }
    }
    return nativeImage.createFromBitmap(buildLgIconBitmap(id.character, 256), { width: 256, height: 256 });
  } catch (e) { return null; }
}

// Generated character cover (512x320) as a data URL — the publish
// fallback when no picture could be taken. Character figure on a
// torso-tinted dark ground; cards/splash overlay the name/logo.
function buildLgCoverDataUrl(game) {
  try {
    if (!nativeImage) return '';
    const id = lgIdentity(game);
    const w = 512, h = 320;
    const buf = Buffer.alloc(w * h * 4);
    const torso = lgHexRgb(id.character.torso);
    lgBitmapRect(buf, w, h, 0, 0, w, h, [15, 20, 28]);
    lgBitmapRect(buf, w, h, 0, 0, w, 150, [torso[0] >> 2, torso[1] >> 2, torso[2] >> 2]);
    lgBitmapRect(buf, w, h, 0, 268, w, 52, [torso[0] >> 1, torso[1] >> 1, torso[2] >> 1]);
    const c = id.character;
    lgBitmapRect(buf, w, h, 196, 118, 30, 96, lgHexRgb(c.arms));
    lgBitmapRect(buf, w, h, 286, 118, 30, 96, lgHexRgb(c.arms));
    lgBitmapRect(buf, w, h, 230, 118, 52, 96, torso);
    lgBitmapRect(buf, w, h, 236, 214, 18, 58, lgHexRgb(c.legs));
    lgBitmapRect(buf, w, h, 258, 214, 18, 58, lgHexRgb(c.legs));
    lgBitmapRect(buf, w, h, 228, 52, 56, 62, lgHexRgb(c.head));
    lgBitmapRect(buf, w, h, 224, 38, 64, 20,
      (c.hat && c.hat !== 'none') ? [245, 179, 1] : lgHexRgb(c.hairColor));
    lgBitmapRect(buf, w, h, 242, 78, 7, 10, [35, 37, 43]);
    lgBitmapRect(buf, w, h, 263, 78, 7, 10, [35, 37, 43]);
    lgBitmapRect(buf, w, h, 246, 98, 20, 5, [35, 37, 43]);
    const img = nativeImage.createFromBitmap(buf, { width: w, height: h });
    for (const q of [80, 65, 50]) {
      const url = 'data:image/jpeg;base64,' + img.toJPEG(q).toString('base64');
      const clean = social.sanitizeLgImage(url);
      if (clean) return clean;
    }
    return '';
  } catch (e) { return ''; }
}

// ---- Capture validation + encoding ----
// A capture is only a picture of the game if it actually has a game
// in it: reject empty/single-color frames (world didn't build,
// camera inside a block, hidden window never composited).
function isBlankBitmap(buf, w, h) {
  if (!buf || !w || !h || buf.length < w * h * 4) return true;
  const seen = {};
  let distinct = 0;
  let min = 255, max = 0;
  const stepX = Math.max(1, Math.floor(w / 64));
  const stepY = Math.max(1, Math.floor(h / 40));
  for (let y = 0; y < h; y += stepY) {
    for (let x = 0; x < w; x += stepX) {
      const i = (y * w + x) * 4;
      const lum = (buf[i] + buf[i + 1] + buf[i + 2]) / 3;
      if (lum < min) min = lum;
      if (lum > max) max = lum;
      const key = (buf[i] >> 4) + ',' + (buf[i + 1] >> 4) + ',' + (buf[i + 2] >> 4);
      if (!seen[key]) { seen[key] = 1; distinct++; }
    }
  }
  return distinct < 8 || (max - min) < 24;
}
function encodeCaptureImage(img) {
  try {
    if (!img || (typeof img.isEmpty === 'function' && img.isEmpty())) return '';
    for (const width of [512, 448, 384]) {
      let sized = img;
      try {
        const size = img.getSize();
        if (size.width !== width) sized = img.resize({ width: width, height: Math.round(width * 0.625) });
      } catch (e) { /* encode at native size */ }
      for (const q of [75, 60, 45]) {
        try {
          const url = 'data:image/jpeg;base64,' + sized.toJPEG(q).toString('base64');
          const clean = social.sanitizeLgImage(url);
          if (clean) return clean;
        } catch (e) { /* next rung */ }
      }
    }
    return '';
  } catch (e) { return ''; }
}
// Capture the game window clean (system chrome hidden by the
// capture-only CSS class; creator Blox.ui stays — it is their game).
async function captureLgWindowImage(win, stayHidden) {
  if (!win || win.isDestroyed() || !win.webContents ||
      typeof win.webContents.capturePage !== 'function') return '';
  try {
    await win.webContents.executeJavaScript(
      'document.documentElement.classList.add("lg-capture-clean"); true');
  } catch (e) { /* capture anyway */ }
  await lgSleep(120);
  let img = null;
  try {
    img = await win.webContents.capturePage(undefined, { stayHidden: stayHidden === true });
  } catch (e) {
    try { img = await win.webContents.capturePage(); } catch (e2) { img = null; }
  }
  try {
    await win.webContents.executeJavaScript(
      'document.documentElement.classList.remove("lg-capture-clean"); true');
  } catch (e) { /* window may be gone */ }
  if (!img) return '';
  try {
    const size = img.getSize();
    if (isBlankBitmap(img.toBitmap(), size.width, size.height)) return '';
  } catch (e) { return ''; }
  return encodeCaptureImage(img);
}

// ---- Standalone cosmetics, injected into the engine page ----
// Runs IN the page (serialized into the launch script); browser
// globals only. Suppresses/replaces every Blox tell the research
// matrix marked safe, scrubs the false practice-bots chat line,
// rewrites the win banner, and covers the leave flash with a
// game-branded "Leaving…" screen. The maintenance overlay, error
// line, chat itself and creator UI are deliberately untouched.
function lgStandaloneCosmetics(payload) {
  var name = payload.name || 'Launcher Game';
  try { document.title = name; } catch (e) {}
  function el(id) { return document.getElementById(id); }
  function markHtml(size) {
    if (payload.logo) return '<img src="' + payload.logo + '" alt="" style="max-width:100%;max-height:100%;object-fit:contain;display:block">';
    var ch = payload.character || {};
    return '<span style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;' +
      'background:' + (ch.torso || '#0b7fd4') + ';color:#fff;font-weight:900;font-size:' + size + 'px;border-radius:6px">' +
      String(name).replace(/&/g, '&amp;').replace(/</g, '&lt;').charAt(0).toUpperCase() + '</span>';
  }
  try {
    if (!el('lg-standalone')) {
      var st = document.createElement('style');
      st.id = 'lg-standalone';
      st.textContent =
        '#hotbar48{display:none!important}' +
        '#btnEmoteWheel{display:none!important}' +
        '#guestBannerPlay{display:none!important}' +
        'html.lg-capture-clean .hud,html.lg-capture-clean #chatBox,' +
        'html.lg-capture-clean #btnFs,html.lg-capture-clean #btnEmoteWheel,' +
        'html.lg-capture-clean #toast,html.lg-capture-clean #btnMenu,' +
        'html.lg-capture-clean #padChip78,html.lg-capture-clean #soundPrompt52' +
        '{display:none!important}';
      document.head.appendChild(st);
    }
  } catch (e) {}
  try {
    var hb = el('hotbar48');
    if (hb) { hb.hidden = true; hb.style.display = 'none'; }
    var hud = el('hudGame');
    if (hud && / \(testing\)$/.test(hud.textContent || '')) {
      hud.textContent = hud.textContent.replace(/ \(testing\)$/, '');
    }
    var coins = el('hudCoins');
    if (coins && coins.parentElement) coins.parentElement.style.display = 'none';
    var goal = el('hudGoal');
    if (goal) goal.textContent = payload.description ? String(payload.description).slice(0, 120) : '';
  } catch (e) {}
  try {
    var menu = el('btnMenu');
    if (menu) {
      menu.setAttribute('aria-label', name + ' menu');
      var mark = menu.querySelector('.logo-mark');
      if (mark) {
        var span = document.createElement('span');
        span.className = 'lg-game-mark';
        span.setAttribute('aria-hidden', 'true');
        span.style.cssText = 'display:block;width:100%;height:100%';
        span.innerHTML = markHtml(20);
        mark.parentNode.replaceChild(span, mark);
      }
    }
  } catch (e) {}
  try {
    var pm = el('pauseMenu');
    if (pm) {
      var big = pm.querySelector('.logo-mark.big') || pm.querySelector('.logo-mark');
      if (big) {
        var div = document.createElement('div');
        div.className = 'lg-game-logo';
        div.setAttribute('aria-hidden', 'true');
        div.style.cssText = payload.logo
          ? 'display:flex;justify-content:center;margin:0 auto 6px;max-width:220px;height:84px'
          : 'display:flex;justify-content:center;margin:0 auto 6px;width:64px;height:64px';
        div.innerHTML = markHtml(34);
        big.parentNode.replaceChild(div, big);
      }
      var h2 = pm.querySelector('h2');
      if (h2) h2.textContent = name;
      ['pmCoins', 'pmPlays'].forEach(function (id) {
        var n = el(id);
        if (n && n.parentElement) n.parentElement.style.display = 'none';
      });
    }
  } catch (e) {}
  function scrubChat() {
    try {
      var lines = document.querySelectorAll('#chatLog .chatline.sys, #chatLog .sys');
      for (var i = 0; i < lines.length; i++) {
        var t = lines[i].textContent || '';
        if (t.indexOf('practice bots') !== -1 || t.indexOf('Testing your place') !== -1) {
          lines[i].parentNode.removeChild(lines[i]);
        }
      }
    } catch (e) {}
  }
  scrubChat();
  try {
    var log = el('chatLog');
    if (log && typeof MutationObserver === 'function') {
      new MutationObserver(scrubChat).observe(log, { childList: true });
    }
  } catch (e) {}
  function fixWin() {
    try {
      var title = el('winTitle'), text = el('winText');
      var wantTitle = '🏆 You beat ' + name + '!';
      var wantText = payload.description ? String(payload.description).slice(0, 200) : '';
      if (title && title.textContent !== wantTitle) title.textContent = wantTitle;
      if (text && text.textContent !== wantText) text.textContent = wantText;
    } catch (e) {}
  }
  fixWin();
  try {
    var banner = el('winBanner');
    if (banner && typeof MutationObserver === 'function') {
      new MutationObserver(fixWin).observe(banner,
        { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true, characterData: true });
    }
  } catch (e) {}
  // Leaving cover: shown the instant Leave is pressed, so the
  // engine's landing screen is never seen; main closes the window
  // on its fast exit poll and focus returns to the launcher.
  function showLeaving() {
    try {
      if (el('lgLeavingCover')) return;
      var cover = document.createElement('div');
      cover.id = 'lgLeavingCover';
      cover.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0f141c;color:#eef1f6;' +
        'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;' +
        'font-family:system-ui,sans-serif;text-align:center;padding:24px';
      cover.innerHTML = '<div style="width:96px;height:96px;display:flex;align-items:center;justify-content:center">' +
        markHtml(44) + '</div><div style="font-size:26px;font-weight:900">' +
        String(name).replace(/&/g, '&amp;').replace(/</g, '&lt;') +
        '</div><div style="font-size:15px;color:#9aa7bd;font-weight:700">Leaving… back to the launcher</div>';
      document.body.appendChild(cover);
    } catch (e) {}
  }
  try {
    ['btnLeave', 'btnWinLeave'].forEach(function (id) {
      var b = el(id);
      if (b) b.addEventListener('click', showLeaving, true);
    });
    document.addEventListener('keydown', function (e) {
      try {
        if (!e || e.metaKey || e.ctrlKey || e.altKey) return;
        if (String(e.key || '').toLowerCase() !== 'l') return;
        var t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        var pm2 = el('pauseMenu');
        if (pm2 && !pm2.hidden) showLeaving();
      } catch (err) {}
    }, true);
  } catch (e) {}
}

// Pure builder (exported for tests): the one injected launch
// script. The game travels as JSON data; creator code is only ever
// the place's code90 string, run by the page's interpreter — never
// evaluated by the launcher or the page shell. The place carries
// NO id, NO ownerUid and NO mode, published:false, price:0.
function buildLgPlayScript(game) {
  const g = game || {};
  const id = lgIdentity(g);
  const payload = {
    name: id.name,
    author: id.ownerName,
    description: id.description,
    code: (typeof g.code === 'string') ? g.code.slice(0, social.CODE90_CAP) : '',
    character: id.character,
    image: id.image,
    logo: id.logo
  };
  return '(function(){\n' +
    'var payload = ' + JSON.stringify(payload) + ';\n' +
    'var out = { ok:false, test:false, mp:null, myPlaying:null, view:"", codeDead:false, codePresent:false, playErr:"", error:"", standalone:false, version:(window.BLOX_VERSION || "") };\n' +
    'var snap = null;\n' +
    'try {\n' +
    '  if (typeof S === "undefined" || !S.user) { out.error = "not signed in"; return out; }\n' +
    '  var u = S.user;\n' +
    '  snap = { colors: u.colors, face: u.face, hat: u.hat, hairColor: u.hairColor, equippedPet90: u.equippedPet90, botDefs: (typeof BOT_DEFS !== "undefined" ? BOT_DEFS : undefined) };\n' +
    '  var ch = payload.character;\n' +
    '  u.colors = { head: ch.head, torso: ch.torso, arms: ch.arms, legs: ch.legs };\n' +
    '  u.face = ch.face; u.hat = ch.hat; u.hairColor = ch.hairColor;\n' +
    '  u.equippedPet90 = "";\n' +
    '  if (typeof BOT_DEFS !== "undefined") BOT_DEFS = [];\n' +
    '  var place = { name: payload.name, goal: "", author: payload.author, parts: [], scripts: [], ui: [], code90: payload.code, published: false, price: 0, visibility: "public", pvp92: false, chat78: "on", musicTheme: "classic", respawnTime: 0 };\n' +
    '  if (typeof placeDefaults === "function") place = placeDefaults(place);\n' +
    '  delete place.id; delete place.ownerUid; delete place.mode;\n' +
    '  place.published = false; place.price = 0;\n' +
    '  try { startPlay(place, { test: true, from: "launcher259" }); }\n' +
    '  catch (e) { out.error = String((e && e.message) || e || "start failed"); }\n' +
    '} catch (e) {\n' +
    '  out.error = String((e && e.message) || e || "launch failed");\n' +
    '} finally {\n' +
    '  if (snap && typeof S !== "undefined" && S.user) {\n' +
    '    S.user.colors = snap.colors; S.user.face = snap.face; S.user.hat = snap.hat;\n' +
    '    S.user.hairColor = snap.hairColor; S.user.equippedPet90 = snap.equippedPet90;\n' +
    '    if (snap.botDefs !== undefined && typeof BOT_DEFS !== "undefined") BOT_DEFS = snap.botDefs;\n' +
    '  }\n' +
    '}\n' +
    'try { (' + lgStandaloneCosmetics.toString() + ')(payload); } catch (e) { /* cosmetic only */ }\n' +
    'try {\n' +
    '  out.ok = (typeof P !== "undefined" && !!P);\n' +
    '  out.test = !!(out.ok && P.test === true);\n' +
    '  out.mp = (typeof MP !== "undefined") ? !!MP : null;\n' +
    '  out.myPlaying = (typeof MY_PLAYING !== "undefined") ? !!MY_PLAYING : null;\n' +
    '  var active = document.querySelector(".view.active");\n' +
    '  out.view = active ? (active.id || "") : "";\n' +
    '  out.codePresent = !!(out.ok && P.code90);\n' +
    '  out.codeDead = !!(out.codePresent && P.code90.dead);\n' +
    '  var pe = document.getElementById("playErr");\n' +
    '  out.playErr = pe ? (pe.textContent || "") : "";\n' +
    '  var bm = document.getElementById("btnMenu");\n' +
    '  out.standalone = !!document.getElementById("lg-standalone") &&\n' +
    '    !(bm && bm.querySelector && bm.querySelector(".logo-mark"));\n' +
    '} catch (e) { /* probe stays at its defaults */ }\n' +
    'return out;\n' +
    '})()';
}

// Readiness probe, polled while the hidden window boots + SSO lands.
function buildLgReadyProbeScript() {
  return '(function(){ var out = { version:(window.BLOX_VERSION || ""), three: !!window.THREE, ' +
    'startPlay: (typeof startPlay === "function"), user: false, guest: false, maint: false, ' +
    'banned: false, deactivated: false, view: "" }; ' +
    'try { out.user = !!(window.S && S.user); out.guest = !!(out.user && S.user.guest); ' +
    'out.banned = !!(out.user && S.user.banned); out.deactivated = !!(out.user && S.user.deactivated); } catch (e) {} ' +
    'try { out.maint = (typeof maintLock85 === "function") ? !!maintLock85() : false; } catch (e) {} ' +
    'try { var a = document.querySelector(".view.active"); out.view = a ? (a.id || "") : ""; } catch (e) {} ' +
    'return out; })()';
}

// ---- Launch claim, splash, close-to-leave ----
// Claim synchronously at handler entry (before any await) so two
// Play presses can never both start a launch (the 2.5.9 race).
function claimLgLaunch(opts) {
  if (lgLaunch) return null;
  const launch = Object.assign({
    id: ++lgLaunchSeq, aborted: false, swapped: false,
    expectedSplashClose: false, suppressReturn: false,
    captureArmed: false, captureTarget: null, captureOnly: false,
    captureCloseDone: false, lastCapture: '', identity: null, status: '', gameId: null
  }, opts || {});
  lgLaunch = launch;
  lgPlayState = 'loading';
  return launch;
}
function releaseLgLaunch(launch) {
  if (lgLaunch === launch) { lgLaunch = null; lgPlayState = null; }
}

// Back to the launcher: restore/show/focus it, or recreate it if
// the player closed it while playing. Then the auto-restart check
// runs (its countdown is now visible and cancellable).
function returnToLauncher() {
  if (lgAppQuitting) return;
  try {
    if (launcherWindow && !launcherWindow.isDestroyed()) {
      try { if (typeof launcherWindow.isMinimized === 'function' && launcherWindow.isMinimized()) launcherWindow.restore(); } catch (e) {}
      try { launcherWindow.show(); } catch (e) {}
      try { launcherWindow.focus(); } catch (e) {}
    } else {
      createLauncherWindow();
    }
  } catch (e) { /* never let focus-return break a close */ }
}
function sendLgError(message) {
  try {
    if (launcherWindow && !launcherWindow.isDestroyed()) {
      launcherWindow.webContents.send('launcher:lg-error', { error: message });
    }
  } catch (e) { /* feed must never break the window */ }
}
function sendLgImage(update) {
  try {
    if (launcherWindow && !launcherWindow.isDestroyed()) {
      launcherWindow.webContents.send('launcher:lg-image', update);
    }
  } catch (e) { /* feed must never break the window */ }
}

// Title lock + menu removal + popup deny + reload-key guard +
// per-window icon: the game window's own identity, on both the
// splash and the engine window.
function applyLgWindowIdentity(win, identity) {
  try { if (typeof win.setMenu === 'function') win.setMenu(null); } catch (e) {}
  try { if (typeof win.setTitle === 'function') win.setTitle(identity.name); } catch (e) {}
  try {
    const icon = lgWindowIcon(identity);
    if (icon && typeof win.setIcon === 'function') win.setIcon(icon);
  } catch (e) { /* icon is cosmetic */ }
  try {
    win.webContents.on('page-title-updated', (e) => {
      try { e.preventDefault(); } catch (err) {}
      try { if (typeof win.setTitle === 'function') win.setTitle(identity.name); } catch (err) {}
    });
  } catch (e) {}
  try { win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); } catch (e) {}
  try {
    win.webContents.on('before-input-event', (e, input) => {
      try {
        if (!input || input.type !== 'keyDown') return;
        const key = String(input.key || '').toLowerCase();
        if (key === 'f5' || key === 'f12' || ((input.control || input.meta) && key === 'r')) {
          e.preventDefault();
        }
      } catch (err) {}
    });
  } catch (e) {}
}

function setSplashStatus(launch, text) {
  launch.status = text;
  const win = lgSplashWindow;
  if (!win || win.isDestroyed()) return;
  try {
    const p = win.webContents.executeJavaScript(
      'var n=document.getElementById("lgStatus"); if(n) n.textContent=' + JSON.stringify(text) + '; true');
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (e) { /* splash may be closing */ }
}

function createLgSplash(launch, identity, status) {
  launch.identity = identity;
  launch.status = status || ('Starting ' + identity.name + '…');
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    resizable: true,
    show: true,
    title: identity.name,
    autoHideMenuBar: true,
    backgroundColor: '#0f141c',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });
  lgSplashWindow = win;
  if (!launch.captureOnly) maybeFullscreen33(win); // v2.5.33 auto-fullscreen (not publish image capture)
  applyLgWindowIdentity(win, identity);
  win.on('closed', () => {
    if (lgSplashWindow === win) lgSplashWindow = null;
    if (launch.expectedSplashClose || launch.swapped) return;
    // The player closed the splash: cancel the launch. The engine
    // window (if it exists yet) closes with it; the launch loop
    // sees the abort and resolves cancelled, no scary error.
    launch.aborted = true;
    if (lgPlayWindow && !lgPlayWindow.isDestroyed()) {
      launch.suppressReturn = false;
      try { lgPlayWindow.close(); } catch (e) {}
    } else {
      releaseLgLaunch(launch);
      returnToLauncher();
      maybeStartAutoRestart();
    }
  });
  try {
    win.loadURL('data:text/html;charset=utf-8,' +
      encodeURIComponent(buildLgSplashHtml(identity, launch.status)));
  } catch (e) { /* splash is cosmetic; the launch continues */ }
  try { win.focus(); } catch (e) {}
  return win;
}
function closeLgSplashWindow(launch) {
  if (launch) launch.expectedSplashClose = true;
  const win = lgSplashWindow;
  lgSplashWindow = null;
  if (win && !win.isDestroyed()) {
    try { win.close(); } catch (e) {}
  }
}
function closeLgPlayWindow() {
  if (lgPlayExitTimer) { clearInterval(lgPlayExitTimer); lgPlayExitTimer = null; }
  closeLgSplashWindow(lgLaunch);
  if (!lgPlayWindow || lgPlayWindow.isDestroyed()) {
    lgPlayWindow = null;
    if (lgLaunch && lgPlayState !== 'playing') releaseLgLaunch(lgLaunch);
    else if (!lgLaunch) lgPlayState = null;
    return Promise.resolve();
  }
  const win = lgPlayWindow;
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    try { win.once('closed', finish); } catch (e) { /* no once */ }
    try { win.close(); } catch (e) { finish(); }
    setTimeout(finish, 2000);
  });
}

// Save a captured picture to the game's own record (local draft,
// local mirror, or cloud via the image-only PATCH). Only ever the
// creator's own game — capture targets are editor flows.
async function lgSaveCapturedImage(target, image) {
  const clean = social.sanitizeLgImage(image);
  if (!target || !target.id || !clean) return { ok: false };
  if (target.source === 'local' || target.id.indexOf('local-') === 0) {
    const found = lgFindLocal(target.id);
    if (!found.game) return { ok: false };
    found.game.image = clean;
    found.game.updatedAtMs = Date.now();
    const saved = lgSaveMyLocalGames(found.local);
    return { ok: saved, rulesPending: false };
  }
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, rulesPending: false };
  const res = await social.setLauncherGameImageLogo(fresh.idToken, authState.uid, target.id, { image: clean });
  if (!res.ok && res.rulesPending) {
    // Keep the picture on this PC as a mirror edit so it is not
    // lost while the rules are unpublished.
    const found = lgFindLocal('local-cloud-' + target.id);
    if (found.game) {
      found.game.image = clean;
      found.game.updatedAtMs = Date.now();
      lgSaveMyLocalGames(found.local);
    }
  }
  return res;
}
async function captureAndSaveLgImage(launch, win) {
  try {
    const image = await captureLgWindowImage(win, false);
    if (!image) return '';
    launch.lastCapture = image;
    if (launch.captureTarget) {
      const res = await lgSaveCapturedImage(launch.captureTarget, image);
      sendLgImage({
        id: launch.captureTarget.id, image: image, ok: !!(res && res.ok),
        rulesPending: !!(res && res.rulesPending),
        message: (res && res.ok)
          ? '📸 That picture is now your game\'s image.'
          : '📸 Picture taken — it will save online after the rules update; it is kept on this computer.'
      });
    }
    return image;
  } catch (e) { return ''; }
}

// The launch itself: splash already up (or created here), hidden
// engine window, probe, inject, then swap bounds and show — or, in
// captureOnly mode (publish ensure-image), settle, capture hidden,
// close both and hand the picture back.
async function runLgLaunch(launch, game, opts) {
  const o = opts || {};
  const identity = lgIdentity(game);
  if (!lgSplashWindow || lgSplashWindow.isDestroyed()) {
    createLgSplash(launch, identity, o.splashStatus);
  } else if (!launch.identity || launch.identity.name !== identity.name ||
      launch.identity.image !== identity.image || launch.identity.logo !== identity.logo) {
    // The hint was incomplete — repaint the splash with the real
    // identity (same window, same title).
    launch.identity = identity;
    applyLgWindowIdentity(lgSplashWindow, identity);
    try {
      lgSplashWindow.loadURL('data:text/html;charset=utf-8,' +
        encodeURIComponent(buildLgSplashHtml(identity, launch.status)));
    } catch (e) {}
  }
  if (o.splashStatus) setSplashStatus(launch, o.splashStatus);
  if (launch.aborted) return { ok: false, cancelled: true };

  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    resizable: true,
    show: false,
    title: identity.name,
    autoHideMenuBar: true,
    backgroundColor: '#0f141c',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      backgroundThrottling: false,
      preload: path.join(__dirname, 'game-preload.js')
    }
  });
  lgPlayWindow = win;
  applyLgWindowIdentity(win, identity);
  let crashReported = false;
  const onCrash = () => {
    if (crashReported || win.isDestroyed()) return;
    crashReported = true;
    launch.crashed = true;
    if (lgPlayState === 'playing') {
      sendLgError(identity.name + ' stopped responding and was closed — you are back in the launcher.');
    }
    try { win.close(); } catch (e) {}
  };
  try { win.webContents.on('render-process-gone', onCrash); } catch (e) {}
  try { win.on('unresponsive', onCrash); } catch (e) {}
  // Retake: closing the game takes the final picture first (the
  // view the creator walked to), with a hard timeout so close
  // never hangs. Normal play closes instantly, untouched.
  try {
    win.on('close', (e) => {
      if (!launch.captureArmed || launch.captureCloseDone || lgPlayState !== 'playing') return;
      launch.captureCloseDone = true;
      try { e.preventDefault(); } catch (err) {}
      const finish = () => {
        try { if (typeof win.destroy === 'function') win.destroy(); else win.close(); } catch (err) {}
      };
      const timer = setTimeout(finish, 1500);
      captureAndSaveLgImage(launch, win).then(() => { clearTimeout(timer); finish(); },
        () => { clearTimeout(timer); finish(); });
    });
  } catch (e) {}
  win.on('closed', () => {
    if (lgPlayExitTimer) { clearInterval(lgPlayExitTimer); lgPlayExitTimer = null; }
    if (lgPlayWindow === win) lgPlayWindow = null;
    clearSsoPayload();
    closeLgSplashWindow(launch);
    if (!launch.captureOnly) releaseLgLaunch(launch);
    if (!launch.suppressReturn) returnToLauncher();
    maybeStartAutoRestart();
  });
  win.webContents.on('did-finish-load', () => { clearSsoPayload(); });

  const fail = async (message) => {
    if (launch.aborted) {
      closeLgSplashWindow(launch);
      await closeLgPlayWindow();
      releaseLgLaunch(launch);
      return { ok: false, cancelled: true };
    }
    try {
      await win.webContents.executeJavaScript(
        '(function(){ try { if (typeof P !== "undefined" && P && typeof leavePlay === "function") leavePlay(); } catch (e) {} return true; })()');
    } catch (e) { /* window may already be gone */ }
    closeLgSplashWindow(launch);
    await closeLgPlayWindow();
    releaseLgLaunch(launch);
    returnToLauncher();
    return { ok: false, error: message };
  };

  try {
    await prepareGameSSO();
  } catch (e) { /* the readiness poll decides honestly */ }
  if (launch.aborted || win.isDestroyed()) return fail('');
  win.loadFile(installedPagePath());

  const deadline = Date.now() + LG_PLAY_TIMEOUT_MS;
  let probe = null;
  while (Date.now() < deadline) {
    if (launch.aborted) return fail('');
    if (win.isDestroyed()) {
      releaseLgLaunch(launch);
      closeLgSplashWindow(launch);
      return launch.aborted
        ? { ok: false, cancelled: true }
        : { ok: false, error: 'The game window closed before the game started.' };
    }
    try {
      probe = await win.webContents.executeJavaScript(buildLgReadyProbeScript());
    } catch (e) {
      probe = null; // page still loading — keep polling
    }
    if (probe && probe.maint) {
      return fail('Blox is under maintenance right now, so launcher games can\'t start either — try again later.');
    }
    if (probe && probe.user && probe.banned) {
      return fail('Your account is banned, so you can\'t play games right now.');
    }
    if (probe && probe.user && probe.deactivated) {
      return fail('Your account is deactivated — reactivate it to play games again.');
    }
    if (probe && probe.user && !probe.guest && probe.three && probe.startPlay) break;
    probe = null;
    await lgSleep(250);
  }
  if (!probe) {
    const version = installedVersion();
    return fail('The game didn\'t start in time' + (version ? ' (engine ' + version + ')' : '') +
      ' — make sure you\'re signed in and online, then press Play again.');
  }
  if (launch.aborted) return fail('');

  let result = null;
  try {
    result = await win.webContents.executeJavaScript(buildLgPlayScript(game));
  } catch (e) {
    result = null;
  }
  const versionNote = (result && result.version) || probe.version || installedVersion() || '';
  const versionSuffix = versionNote ? ' (engine ' + versionNote + ')' : '';
  if (!result || !result.ok || result.test !== true || result.view !== 'view-play' ||
      result.mp === true || result.myPlaying === true ||
      (game.code && result.codeDead)) {
    const detail = (result && (result.playErr || result.error)) || '';
    return fail('That game couldn\'t start' + versionSuffix +
      (detail ? ' — ' + detail : ' — the launcher and the game engine may be out of sync; update the launcher and try again.'));
  }
  if (launch.aborted) return fail('');

  if (launch.captureOnly) {
    setSplashStatus(launch, 'Making your game\'s picture…');
    await lgSleep(LG_CAPTURE_SETTLE_MS);
    let image = '';
    if (!launch.aborted && !win.isDestroyed()) {
      image = await captureLgWindowImage(win, true);
      if (!image && !launch.aborted && !win.isDestroyed()) {
        await lgSleep(600);
        image = await captureLgWindowImage(win, true);
      }
    }
    launch.suppressReturn = false;
    closeLgSplashWindow(launch);
    await closeLgPlayWindow();
    releaseLgLaunch(launch);
    returnToLauncher();
    if (launch.aborted) return { ok: false, cancelled: true, image: '' };
    return image ? { ok: true, image: image } : { ok: false, image: '', error: 'capture-failed' };
  }

  // Swap: same bounds/title/icon, so the splash hands over to the
  // game with no visible seam.
  lgPlayState = 'playing';
  try {
    const splash = lgSplashWindow;
    if (splash && !splash.isDestroyed()) {
      try {
        if (typeof splash.isMaximized === 'function' && splash.isMaximized() &&
            typeof win.maximize === 'function') win.maximize();
        else if (typeof splash.getBounds === 'function' && typeof win.setBounds === 'function') {
          win.setBounds(splash.getBounds());
        }
      } catch (e) {}
    }
    win.show();
    win.focus();
    maybeFullscreen33(win); // v2.5.33: play window takes over fullscreen from the splash
  } catch (e) { /* window raced closed */ }
  launch.swapped = true;
  closeLgSplashWindow(launch);
  // Leaving the game lands on the engine's home screen — a launcher
  // game exits back to the launcher, so poll fast for the session
  // ending and close (the leaving cover hides the landing).
  lgPlayExitTimer = setInterval(async () => {
    if (!lgPlayWindow || lgPlayWindow.isDestroyed()) {
      if (lgPlayExitTimer) { clearInterval(lgPlayExitTimer); lgPlayExitTimer = null; }
      return;
    }
    try {
      const ended = await lgPlayWindow.webContents.executeJavaScript(
        '(typeof P === "undefined" || P === null)');
      if (ended === true) closeLgPlayWindow();
    } catch (e) { /* navigation in flight — check again next tick */ }
  }, 250);
  if (lgPlayExitTimer && typeof lgPlayExitTimer.unref === 'function') lgPlayExitTimer.unref();
  if (launch.captureArmed) {
    const t = setTimeout(() => {
      if (lgPlayState === 'playing' && !win.isDestroyed()) captureAndSaveLgImage(launch, win);
    }, LG_CAPTURE_DELAY_MS);
    if (t && typeof t.unref === 'function') t.unref();
  }
  return {
    ok: true,
    message: 'Playing ' + identity.name + ' — free, like everything in the launcher. ' +
      'Close the game window to go back to the launcher.' +
      (launch.captureArmed
        ? ' Walk to the best view, then close the window — that picture becomes your game\'s image.'
        : '')
  };
}

// Publish ensure-image: a published game must have an image. Try a
// hidden picture of the game first; any failure falls back to the
// generated cover (renderer's canvas cover when provided, else
// main's bitmap cover). NEVER blocks publish.
async function ensureLgPublishImage(game, coverImage) {
  const existing = social.sanitizeLgImage(game && game.image);
  if (existing) return { image: existing, kind: 'existing', message: '' };
  let picture = '';
  if (installedPagePath() && !lgLaunch) {
    const launch = claimLgLaunch({ captureOnly: true });
    if (launch) {
      try {
        const res = await runLgLaunch(launch, game, {
          splashStatus: 'Making your game\'s picture…'
        });
        if (res && res.ok && res.image) picture = res.image;
      } catch (e) { picture = ''; }
      releaseLgLaunch(launch);
    }
  }
  if (picture) {
    return { image: picture, kind: 'picture', message: '📸 We took a picture of your game for its image.' };
  }
  const cover = social.sanitizeLgImage(coverImage) || buildLgCoverDataUrl(game);
  if (cover) {
    return {
      image: cover, kind: 'cover',
      message: 'We made a cover from your character for your game\'s image — use Retake image in Create any time for a real picture.'
    };
  }
  return { image: '', kind: 'none', message: 'Your game published without a picture this time — Retake image in Create adds one.' };
}

async function handleLgPlay(payload) {
  if (!authState) return { ok: false, error: 'Sign in to play launcher games.' };
  const p = payload || {};
  if (lgPlayWindow && !lgPlayWindow.isDestroyed() && lgPlayState === 'playing') {
    try { lgPlayWindow.focus(); } catch (e) { /* already there */ }
    return { ok: true, alreadyOpen: true, message: 'A launcher game is already open.' };
  }
  // Claim synchronously, before any await — a second Play from any
  // view is refused instead of orphaning a window.
  const captureTarget = (typeof p.id === 'string' && p.id)
    ? { id: p.id, source: p.source || (p.id.indexOf('local-') === 0 ? 'local' : 'cloud') }
    : null;
  const launch = claimLgLaunch({
    captureArmed: p.captureArmed === true,
    captureTarget: captureTarget,
    gameId: (typeof p.id === 'string' && p.id) ? p.id : null
  });
  if (!launch) {
    return { ok: false, error: 'A launcher game is already starting — give it a moment.' };
  }
  const bail = (result) => {
    closeLgSplashWindow(launch);
    releaseLgLaunch(launch);
    if (!result.cancelled) returnToLauncher();
    return result;
  };
  try {
    // v2.5.11 — Store/Library Play runs ONLY the downloaded package.
    // downloadedOnly is set by those views; a bare cloud id with no
    // creator flag means the same thing (no playing straight from
    // the Store shelf any more). Creator flows are unchanged: inline
    // editor playtest/retake (code in the payload), local drafts,
    // and Create-row Play of your OWN game (creatorPlay) need no
    // download and never route through the Library.
    const isInline = typeof p.code === 'string' || typeof p.code90 === 'string';
    const isLocalId = typeof p.id === 'string' && p.id &&
      (p.source === 'local' || p.id.indexOf('local-') === 0);
    const downloadedOnly = !isInline && !isLocalId &&
      (p.downloadedOnly === true || p.creatorPlay !== true) &&
      typeof p.id === 'string' && !!p.id;
    let downloadedGame = null;
    if (downloadedOnly) {
      const cleanId = social.sanitizeLibraryGameId(p.id);
      const state = cleanId ? lgLoadLibrary() : { games: {} };
      const entry = cleanId ? state.games[cleanId] : null;
      downloadedGame = (entry && entry.downloadedAtMs)
        ? social.loadLibraryPackage(lgPackagePath(cleanId), cleanId) : null;
      if (!downloadedGame) {
        // Missing/corrupt package (or never downloaded): reset the
        // entry to not-downloaded so Download shows again, drop any
        // corrupt package file, and say so honestly. No splash, no
        // cloud fetch, no silent re-download.
        if (entry && entry.downloadedAtMs) {
          social.libraryMarkUninstalled(state, cleanId);
          lgSaveLibrary(state);
          try { fs.unlinkSync(lgPackagePath(cleanId)); } catch (e) { /* already gone */ }
        }
        return bail({ ok: false, notDownloaded: true,
          error: 'That game isn\'t downloaded on this computer — add it to your Library from the Store, download it in your Library, then press Play. It\'s free.' });
      }
      launch.captureArmed = false;
      launch.captureTarget = null;
    }

    // Splash first, from the downloaded package / renderer's hint
    // (or the inline editor state) — the game's own face is up
    // before any fetch/download.
    const hintSrc = downloadedGame ||
      ((p.hint && typeof p.hint === 'object') ? p.hint : p);
    if (typeof hintSrc.name === 'string' && hintSrc.name.trim()) {
      createLgSplash(launch, lgIdentity(hintSrc),
        p.captureArmed === true ? 'Starting your game for its picture…' : undefined);
    }

    // Resolve the game: downloaded package (Store/Library) wins;
    // inline payload (editor playtest/retake, unsaved code included)
    // next; otherwise a stored local draft, or your own cloud game
    // from Create (creatorPlay), with main fetching cloud code itself.
    let game = null;
    if (downloadedGame) {
      game = downloadedGame;
    } else if (typeof p.code === 'string' || typeof p.code90 === 'string') {
      const v = social.validateLauncherGameFields({
        name: (typeof p.name === 'string' && p.name.trim()) ? p.name : 'Launcher Game',
        description: p.description, code: p.code, code90: p.code90,
        character: p.character, image: p.image, logo: p.logo
      });
      if (!v.ok) return bail({ ok: false, error: v.error });
      game = {
        name: v.name, description: v.description, code: v.code,
        character: v.character, image: v.image, logo: v.logo,
        ownerName: authState.username
      };
      // Editor playtest of a game with no picture yet quietly takes
      // one (fills a missing image only — never overwrites, and
      // only ever the creator's own editor flow).
      if (captureTarget && !game.image) launch.captureArmed = true;
    } else if (typeof p.id === 'string' && p.id && (p.source === 'local' || p.id.indexOf('local-') === 0)) {
      const found = lgFindLocal(p.id);
      if (!found.game) return bail({ ok: false, error: 'That local draft no longer exists — refresh your games.' });
      game = found.game;
    } else if (typeof p.id === 'string' && p.id) {
      const fresh = await getFreshIdToken();
      if (launch.aborted) return bail({ ok: false, cancelled: true });
      const res = await social.getLauncherGame(fresh.idToken, p.id);
      if (launch.aborted) return bail({ ok: false, cancelled: true });
      if (!res.ok) {
        return bail({ ok: false, rulesPending: res.rulesPending === true,
          kind: lgKindOf(res), notFound: res.notFound === true,
          error: res.error || 'Couldn\'t load that game right now — try again in a bit.' });
      }
      if (res.game.ownerUid !== authState.uid) {
        // Someone else's game plays from its downloaded package only.
        return bail({ ok: false, notDownloaded: true,
          error: 'Add that game to your Library from the Store first, download it free in your Library, then press Play.' });
      }
      game = res.game;
      // Playing someone else's game never captures for their record.
      if (res.game.ownerUid !== authState.uid) {
        launch.captureArmed = false;
        launch.captureTarget = null;
      }
    } else {
      return bail({ ok: false, error: 'Pick a game to play first.' });
    }
    if (launch.aborted) return bail({ ok: false, cancelled: true });

    // The engine is the downloaded Blox page — download it first if
    // it is missing (free, with the usual status feed), never a
    // bundled copy. The splash says so while it happens. This fetch
    // is INTERNAL (v2.5.12): it works whether or not Blox is in the
    // Library, it never adds Blox to the Library, and if Blox is
    // added its card afterwards shows downloaded/Play — the engine
    // file and the Blox download are one and the same file.
    if (!installedPagePath()) {
      if (!lgSplashWindow) createLgSplash(launch, lgIdentity(game), 'Downloading the free game engine…');
      setSplashStatus(launch, 'Downloading the free game engine…');
      sendStatus(Object.assign(baseStatus(), {
        type: 'downloading',
        message: 'Downloading the free game engine so launcher games can play…',
        action: 'none', canPlay: false
      }));
      await startDownload({ internal: true, engine: true });
      if (launch.aborted) return bail({ ok: false, cancelled: true });
      if (!installedPagePath()) {
        return bail({ ok: false, error: 'The game engine isn\'t downloaded yet and the download didn\'t finish — check your connection, then press Play again.' });
      }
    }
    const launched = await runLgLaunch(launch, game, {});
    // v2.5.18: history only when the game really started playing
    // (runLgLaunch ok), and only for a game with an id — an inline
    // unsaved playtest has nothing to come back to.
    if (launched && launched.ok && typeof p.id === 'string' && p.id) {
      recordPlay18(p.id, game && game.name);
    }
    return launched;
  } catch (e) {
    closeLgSplashWindow(launch);
    await closeLgPlayWindow();
    releaseLgLaunch(launch);
    returnToLauncher();
    return { ok: false, error: 'Couldn\'t start the game right now — try again in a bit.' };
  }
}


// News: live from the repo first (so a news.json commit refreshes
// the feed without a launcher release), the bundled copy second,
// the honest "couldn't load news" state last — never a fake item.
async function handleGetNews(opts) {
  const cachedNews = () => {
    const cache = loadCache();
    return cache.news ? { ok: true, source: 'cache', fromCache: true, stale: true,
      savedAtMs: cache.news.savedAtMs, items: cache.news.items } : null;
  };
  const bundledNews = () => {
    try {
      const bundled = social.parseNews(fs.readFileSync(path.join(__dirname, 'news.json'), 'utf8'));
      return { ok: true, source: 'bundled', items: bundled.items };
    } catch (e) { return null; }
  };
  if (isCachedOnly(opts)) {
    return cachedNews() || bundledNews() ||
      { ok: false, noCache: true, source: 'none', items: [], error: 'No saved news yet.' };
  }
  // v2.5.21: news mirrors (raw repo, Pages, Vercel) + shared
  // in-flight read, so a busy host or a double open never
  // stacks fetches. Cache/bundled fallbacks unchanged.
  let live = null;
  try {
    live = await sharedRead21('news', 60000, async () => {
      const urls = process.env.BLOX_LAUNCHER_NEWS_URL ? [NEWS_URL] : [
        NEWS_URL,
        'https://bt6wmsn7nh-lang.github.io/blox/launcher/news.json',
        'https://blox-topaz.vercel.app/launcher/news.json'
      ];
      for (const url of urls) {
        try {
          const got = await social.fetchNews(url);
          if (got && Array.isArray(got.items)) return Object.assign({ ok: true }, got);
        } catch (e) { /* next mirror */ }
      }
      return null;
    });
  } catch (e) { live = null; }
  if (live && Array.isArray(live.items)) {
    if (live.items.length) {
      updateCache((cache) => {
        cache.news = { savedAtMs: Date.now(), items: social.sanitizeCachedNewsItems(live.items) };
      });
    }
    return { ok: true, source: 'live', items: live.items };
  }
  // Last live copy beats the bundled one; both beat an error.
  return cachedNews() || bundledNews() ||
    { ok: false, source: 'none', items: [], error: "Couldn't load the news — check your connection and try again." };
}

// News links open in the system browser — but only real https links
// to the Blox hosts (or the repo). Anything else is ignored, never
// opened.
const NEWS_LINK_HOSTS = ['bt6wmsn7nh-lang.github.io', 'blox-topaz.vercel.app', 'bt6wmsn7nh-lang.neocities.org', 'github.com', 'raw.githubusercontent.com'];
function handleOpenNewsLink(url) {
  if (typeof url !== 'string' || !url) return;
  let parsed = null;
  try { parsed = new URL(url); } catch (e) { return; }
  if (parsed.protocol !== 'https:') return;
  if (NEWS_LINK_HOSTS.indexOf(parsed.hostname) === -1) return;
  try { shell.openExternal(url); } catch (e) { /* no browser available */ }
}

// Login gate: PLAY / DOWNLOAD / Check / Uninstall refuse while signed
// out. Sign-in, Google sign-in, create-account and sign-out are the
// only auth paths, and they work from the login screen.
// Bloxnite has NO login gate (v2.5): its Play / Download / Check /
// Uninstall work signed out — its progress is a localStorage profile,
// not an account. Since v2.5.12 its Play/Download do require Library
// membership (added from the Store, which is signed-in), exactly
// like Blox; Add/Remove membership is login-gated for both.
ipcMain.on('launcher:play', () => { if (requireSignedIn()) fire(() => openGameWindow()); });
ipcMain.on('launcher:download', () => { if (requireSignedIn()) fire(() => startDownload()); });
ipcMain.on('launcher:check', () => { if (requireSignedIn()) fire(() => checkForUpdates()); });
// v2.5.12 — Blox/Bloxnite are normal Store games: Add/Remove
// membership (login-gated, like the Store), per-game Uninstall
// (Blox uninstall removes Blox only — no more uninstall-all).
safeHandle('launcher:builtin-add-to-library', (event, payload) => handleBuiltinAddToLibrary(payload));
safeHandle('launcher:builtin-remove-from-library', (event, payload) => handleBuiltinRemoveFromLibrary(payload));
safeHandle('launcher:uninstall-blox', () => uninstallBlox());
ipcMain.on('launcher:play-bloxnite', () => { fire(() => openBloxniteWindow()); });
ipcMain.on('launcher:download-bloxnite', () => { fire(() => startBloxniteDownload()); });
ipcMain.on('launcher:check-bloxnite', () => { fire(() => checkBloxniteUpdates()); });
safeHandle('launcher:uninstall-bloxnite', () => uninstallBloxnite());
// Account Settings (v2.5): the linked account + real backend edits.
safeHandle('launcher:avatar-get', () => handleGetAvatar27(),
  () => ({ ok: false, error: "Couldn't load your avatar right now — try again in a bit." }));
safeHandle('launcher:avatar-publish', (event, payload) => handlePublishAvatar27(payload),
  () => ({ ok: false, error: "Couldn't publish — you haven't been charged. Try again in a bit." }));
safeHandle('launcher:avatar-equip', (event, payload) => handleEquipAvatar27(payload),
  () => ({ ok: false, error: "That didn't save — what you are wearing was not changed." }));
safeHandle('launcher:account-profile', () => handleGetAccountProfile(),
  () => authState ? { signedIn: true, uid: authState.uid, username: authState.username,
    email: authState.email, emailVerified: null, photoURL: null } : { signedIn: false });
// v2.5.5 — Store, Friends, News, DMs. All behind the login gate
// (the handlers refuse while signed out); news links open in the
// system browser only when they are real https links to a Blox host.
safeHandle('launcher:friends', (event, opts) => handleGetFriends(opts),
  () => cachedFriendsResult() || { ok: false, error: "Couldn't load your friends right now — try again in a bit." });
safeHandle('launcher:dm-messages', (event, payload) => {
  const friendUid = (payload && typeof payload === 'object') ? payload.friendUid : payload;
  return handleGetChatMessages(friendUid, payload);
}, () => ({ ok: false, error: "Couldn't load the messages right now — try again in a bit." }));
safeHandle('launcher:dm-send', (event, payload) => handleSendDm(payload));
// v2.5.9 — Launcher games: separate from Blox, always free
// (login-gated; see the handler block above).
safeHandle('launcher:lg-list', (event, opts) => handleLgList(opts));
safeHandle('launcher:lg-store', (event, opts) => handleLgStore(opts),
  () => cachedStoreResult() || { ok: false, games: [], kind: 'server',
    error: "Couldn't load launcher games right now — try again in a bit." });
safeHandle('launcher:lg-create', async (event, payload) => {
  const r = await handleLgCreate(payload);
  if (r && r.ok && r.game) upsertCachedOwnGame(r.game);
  return r;
});
safeHandle('launcher:lg-save', async (event, payload) => {
  const r = await handleLgSave(payload);
  if (r && r.ok && r.game) upsertCachedOwnGame(r.game);
  return r;
});
safeHandle('launcher:lg-publish', async (event, payload) => {
  const r = await handleLgPublish(payload);
  if (r && r.ok && r.game) upsertCachedOwnGame(r.game);
  return r;
});
safeHandle('launcher:lg-delete', async (event, payload) => {
  const r = await handleLgDelete(payload);
  if (r && r.ok && payload && payload.id) purgeCachedGame(payload.id);
  return r;
});
safeHandle('launcher:lg-play', (event, payload) => handleLgPlay(payload));
// v2.5.11 — Library + downloads (login-gated, local state, free).
safeHandle('launcher:lg-library', (event, opts) => handleLgLibrary(opts));
safeHandle('launcher:lg-add-to-library', (event, payload) => handleLgAddToLibrary(payload));
safeHandle('launcher:lg-download', (event, payload) => handleLgDownload(payload));
safeHandle('launcher:lg-uninstall', (event, payload) => handleLgUninstall(payload));
safeHandle('launcher:lg-remove-from-library', (event, payload) => handleLgRemoveFromLibrary(payload));

// v2.5.59 — owner-only Code in Settings. Every handler re-checks
// the signed-in uid against the owner UID (same gate as Creator
// Studio); other accounts get a refusal and the renderer never
// shows the section. Files are allowlisted code files only
// (root/packs/lumicode, .js/.html/.css/.json) — never secrets,
// tokens, credentials, node_modules or installer files. Submit
// writes a local override + draft under userData with a backup of
// any previous override; the installed app is never overwritten
// and nothing is pushed anywhere.
const CODE_OWNER_UID59 = 'EXv0LjIOjJXGydYtXxMyJLDYda42';
const CODE_DIRS59 = ['', 'packs', 'lumicode'];
const CODE_EXTS59 = ['.js', '.html', '.css', '.json'];
const CODE_DENY59 = /(secret|token|credential|password|private|\.env)/i;
function codeGate59() {
  return !!(authState && authState.uid === CODE_OWNER_UID59);
}
function codeFile59(rel) {
  if (typeof rel !== 'string' || !rel || rel.length > 200) return null;
  if (rel.indexOf('\\') !== -1 || rel.startsWith('/') || /^[A-Za-z]:/.test(rel)) return null;
  const segs = rel.split('/');
  if (segs.some((s) => s === '..' || s === '' || s.startsWith('.'))) return null;
  if (segs.length > 2) return null;
  const dir = segs.length === 2 ? segs[0] : '';
  if (CODE_DIRS59.indexOf(dir) === -1) return null;
  const base = segs[segs.length - 1];
  if (CODE_EXTS59.indexOf(path.extname(base).toLowerCase()) === -1) return null;
  if (CODE_DENY59.test(base) || base === 'package-lock.json') return null;
  const abs = path.resolve(__dirname, rel);
  if (abs !== __dirname && !abs.startsWith(path.resolve(__dirname) + path.sep)) return null;
  return { rel: rel, abs: abs };
}
function codeList59() {
  if (!codeGate59()) return { ok: false, error: 'Code is owner-only.' };
  const files = [];
  for (const dir of CODE_DIRS59) {
    let names = [];
    try { names = fs.readdirSync(dir ? path.join(__dirname, dir) : __dirname); } catch (e) { continue; }
    for (const name of names.sort()) {
      const rel = dir ? dir + '/' + name : name;
      const f = codeFile59(rel);
      if (!f) continue;
      try {
        const st = fs.statSync(f.abs);
        if (st.isFile() && st.size <= 4 * 1024 * 1024) files.push({ path: rel, size: st.size });
      } catch (e) {}
    }
  }
  return { ok: true, files: files };
}
function codeRead59(payload) {
  if (!codeGate59()) return { ok: false, error: 'Code is owner-only.' };
  const f = codeFile59(payload && payload.path);
  if (!f) return { ok: false, error: 'That file is not an editable code file.' };
  try {
    const st = fs.statSync(f.abs);
    if (!st.isFile() || st.size > 4 * 1024 * 1024) return { ok: false, error: 'That file is too large to edit here.' };
    return { ok: true, path: f.rel, size: st.size, content: fs.readFileSync(f.abs, 'utf8') };
  } catch (e) { return { ok: false, error: 'Could not read ' + f.rel + '.' }; }
}
function codeWrite59(kind, payload) {
  if (!codeGate59()) return { ok: false, error: 'Code is owner-only.' };
  const f = codeFile59(payload && payload.path);
  if (!f) return { ok: false, error: 'That file is not an editable code file.' };
  const content = payload && payload.content;
  if (typeof content !== 'string' || content.length > 4 * 1024 * 1024) {
    return { ok: false, error: 'That content is too large to save here.' };
  }
  try {
    const base = path.join(app.getPath('userData'), kind);
    const dest = path.join(base, f.rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    let backupPath = '';
    if (kind === 'code-overrides' && fs.existsSync(dest)) {
      backupPath = dest + '.bak-' + Date.now();
      fs.copyFileSync(dest, backupPath);
    }
    fs.writeFileSync(dest, content, 'utf8');
    if (kind === 'code-overrides') {
      const draft = path.join(app.getPath('userData'), 'code-drafts', f.rel);
      fs.mkdirSync(path.dirname(draft), { recursive: true });
      fs.writeFileSync(draft, content, 'utf8');
      return { ok: true, path: f.rel, overridePath: dest,
        backupPath: backupPath || undefined };
    }
    return { ok: true, path: f.rel, exportPath: dest };
  } catch (e) { return { ok: false, error: 'Could not save ' + f.rel + ' on this computer.' }; }
}
safeHandle('lumiblox:code-list', () => codeList59());
safeHandle('lumiblox:code-read', (event, payload) => codeRead59(payload));
safeHandle('lumiblox:code-submit', (event, payload) => codeWrite59('code-overrides', payload));
safeHandle('lumiblox:code-export', (event, payload) => codeWrite59('code-exports', payload));
safeHandle('launcher:news', (event, opts) => handleGetNews(opts),
  () => ({ ok: false, source: 'none', items: [], error: "Couldn't load the news right now — try again in a bit." }));
ipcMain.on('launcher:open-news-link', (event, url) => { handleOpenNewsLink(url); });
// v2.5.18 — Settings / play history / Downloads (local state only;
// main validates every input, see the v2.5.18 block above).
safeHandle('launcher:settings-get', () => handleGetSettings18());
safeHandle('launcher:settings-set', (event, patch) => applySettingsPatch18(patch));
safeHandle('launcher:settings-clear-cache', () => handleClearCache18());
safeHandle('launcher:play-history', () => ({ ok: true, games: playHistoryList18() }));
safeHandle('launcher:downloads-get', () => ({ ok: true, downloads: downloadsList18() }));
safeHandle('launcher:download-cancel', (event, payload) => handleCancelDownload18(payload));
safeHandle('launcher:update-username', (event, name) => withAuthFlow(() => handleUpdateUsername(event, name)));
safeHandle('launcher:update-email', (event, email) => withAuthFlow(() => handleUpdateEmail(event, email)));
// v2.5.22 account security. Recovery request + reset email work
// signed OUT (that is the point); everything else needs sign-in.
safeHandle('launcher:two-factor-verify', (event, payload) => withAuthFlow(() => handleVerifyTwoFactor22(payload)));
safeHandle('launcher:two-factor-cancel', () => handleCancelTwoFactor22());
safeHandle('launcher:security-get', () => handleGetSecurity22(),
  () => ({ signedIn: false, loadError: "Couldn't load your account security right now." }));
safeHandle('launcher:recovery-details-save', (event, fields) => withAuthFlow(() => handleSaveRecoveryDetails22(fields)));
safeHandle('launcher:totp-begin', () => withAuthFlow(() => handleBeginTotp22()));
safeHandle('launcher:totp-confirm', (event, payload) => withAuthFlow(() => handleConfirmTotp22(payload)));
safeHandle('launcher:totp-disable', (event, payload) => withAuthFlow(() => handleDisableTotp22(payload)));
safeHandle('launcher:change-password', (event, payload) => withAuthFlow(() => handleChangePassword22(payload)));
safeHandle('launcher:recovery-codes-regen', () => withAuthFlow(() => handleRegenRecoveryCodes22()));
safeHandle('launcher:update-display-name', (event, payload) => withAuthFlow(() => handleUpdateDisplayName22(payload)));
safeHandle('launcher:recovery-request', (event, payload) => handleRecoveryRequest22(payload));
safeHandle('launcher:password-reset-email', (event, payload) => handlePasswordResetEmail22(payload));
safeHandle('launcher:sign-in', (event, creds) => withAuthFlow(() => handleSignIn(event, creds)),
  () => ({ ok: false, error: "Couldn't sign in right now — try again in a bit." }));
ipcMain.on('launcher:sign-in-google', () => { fire(() => openGoogleSignIn()); });
safeHandle('launcher:create-account', (event, fields) => withAuthFlow(() => handleCreateAccount(event, fields)),
  () => ({ ok: false, error: "Couldn't create the account right now — try again in a bit." }));
safeHandle('launcher:sign-out', () => {
  // v2.5.5: a Bloxnite window still open stops advertising me —
  // the clear runs before the token is deleted, so it can still
  // authenticate the write.
  stopBloxnitePresence(true);
  pendingTwoFactor22 = null; pendingTotpEnroll22 = null;
  clearAccountCache(); // friends/chat/create cache never outlives the account
  cachedIdToken = null;
  authState = null;
  auth.clearSession(app.getPath('userData'));
  // v2.3: delete the saved refresh token too — otherwise Play after
  // sign-out would silently re-sign-in as the old account.
  auth.clearRefreshToken(app.getPath('userData'));
  clearSsoPayload();
  sendAuth();
  return { ok: true };
});
safeHandle('launcher:auth-state', () => authState
  ? { signedIn: true, username: authState.username, email: authState.email, uid: authState.uid }
  : { signedIn: false, username: null, email: null, uid: null },
  () => ({ signedIn: false, username: null, email: null, uid: null }));
ipcMain.on('auth:google-done', (event, payload) => { fire(() => withAuthFlow(() => handleGoogleDone(payload))); });
// v2.3 single sign-on: the game window's preload reads the one-time
// payload synchronously at document start (before any page script).
// event.returnValue is the ONLY way to answer a sendSync — the
// payload is main-process memory, never a file, never logged.
ipcMain.on('blox-sso:get', (event) => { event.returnValue = ssoPayload; });

// ---- Lumiblox v2.5.29 (formerly Blox Launcher) — redesigned moon+block logo ----
// Display rename only: package name, exe name and userData paths are
// unchanged, so accounts, settings, downloads and auto-update carry
// over from 2.5.27. Login/security/authenticator 2FA untouched.
let lumibloxChatWindow = null;
let lumibloxChatFriend = null;
let lumibloxCrosshairWindow = null;
let lumibloxPresenceState = { gameId: '', gameName: '', serverCode: '', joinable: false };
let lumibloxPresenceTimer = null;
const lumibloxAwardAt = {};
const LUMIBLOX_MINI_IDS = ['code-practice','bloxnite-launcher','playforge','hexfall-ragdoll','codequest','bloxnite','bloxnite-ch2s2','bloxnite-floodrise','turbo-rocket-cars','summit-legends-arena','emberfall-online','breakout-zone','astra-frontier','driftbreath','deadbound-rails','tumble-beans','valor-arena','star-dungeon','apex-drift','realm-racers','dungeon-delvers','mech-league','pirate-tides','zombie-outbreak','exile-realms'];
async function lumibloxWritePresence() {
  if (!authState) return { ok: false, error: 'signed-out' };
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, error: 'signed-out' };
  const r = await social.writePresence28(authState.uid, authState.username, fresh.idToken, {
    platform: 'launcher', online: true,
    gameId: lumibloxPresenceState.gameId, gameName: lumibloxPresenceState.gameName,
    serverCode: lumibloxPresenceState.serverCode, joinable: lumibloxPresenceState.joinable
  });
  if (r.ok && lumibloxPresenceState.joinable && lumibloxPresenceState.serverCode) {
    social.writeLobby28(lumibloxPresenceState.serverCode, authState.uid, authState.username, fresh.idToken, {
      platform: 'launcher', gameId: lumibloxPresenceState.gameId, gameName: lumibloxPresenceState.gameName
    }).catch(() => {});
  }
  return r;
}
function lumibloxStartPresence() {
  if (lumibloxPresenceTimer) return;
  lumibloxPresenceTimer = setInterval(() => { fire(() => lumibloxWritePresence()); }, 60000);
  if (lumibloxPresenceTimer.unref) lumibloxPresenceTimer.unref();
}
safeHandle('lumiblox:presence', async (event, fields) => {
  const f = fields || {};
  lumibloxPresenceState = {
    gameId: String(f.gameId || '').slice(0, 80),
    gameName: String(f.gameName || '').slice(0, 80),
    serverCode: String(f.serverCode || '').slice(0, 24),
    joinable: f.joinable === true && !!f.gameId
  };
  lumibloxStartPresence();
  return lumibloxWritePresence();
}, () => ({ ok: false, error: 'presence unavailable' }));
ipcMain.on('lumiblox:window-control', (event, action) => {
  const win = launcherWindow;
  if (!win || win.isDestroyed()) return;
  try {
    if (action === 'minimize') win.minimize();
    else if (action === 'maximize') { if (win.isMaximized()) win.unmaximize(); else win.maximize(); }
    else if (action === 'close') win.close();
    else if (action === 'fullscreen-on') win.setFullScreen(true);
    else if (action === 'fullscreen-off') win.setFullScreen(false);
    else if (action === 'fullscreen-toggle') win.setFullScreen(!win.isFullScreen());
  } catch (e) { /* window controls must never crash the app */ }
});
// v2.5.33: in-launcher game fullscreen fallback / exit-on-leave when
// element requestFullscreen is unavailable or refused.
ipcMain.on('lumiblox:window-fullscreen', (event, on) => {
  const win = launcherWindow;
  if (!win || win.isDestroyed()) return;
  try { win.setFullScreen(on === true); } catch (e) {}
});
safeHandle('lumiblox:open-chat', async (event, fields) => {
  if (!authState) return { ok: false, error: 'Sign in to chat.' };
  const uid = fields && typeof fields.uid === 'string' ? fields.uid : '';
  const username = fields && typeof fields.username === 'string' ? fields.username.slice(0, 60) : 'Friend';
  if (!uid || social.isBotUid(uid)) return { ok: false, error: 'Bot friends only chat inside Blox.' };
  lumibloxChatFriend = { uid: uid, username: username, me: authState.uid, plusActive: !!(fields && fields.plusActive === true) };
  try {
    if (lumibloxChatWindow && !lumibloxChatWindow.isDestroyed()) {
      lumibloxChatWindow.focus();
      lumibloxChatWindow.webContents.reload();
      return { ok: true, reused: true };
    }
    const win = new BrowserWindow({
      width: 430, height: 640, minWidth: 340, minHeight: 440,
      title: 'Chat with ' + username + ' - Lumiblox',
      icon: path.join(__dirname, 'icon.png'),
      autoHideMenuBar: true, backgroundColor: '#14141a',
      webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true,
        preload: path.join(__dirname, 'chat-preload.js') }
    });
    lumibloxChatWindow = win;
    win.on('closed', () => { if (lumibloxChatWindow === win) lumibloxChatWindow = null; });
    // v2.5.36: never a blank chat window. Installs updated by patch
    // from a pre-2.5.28 base never received chat.html/chat-preload.js
    // (patches only carried changed files), so loadFile failed and
    // the window stayed empty dark. The 2.5.36 patch ships the chat
    // files; until then / on any load failure show a real message.
    const chatFile = path.join(__dirname, 'chat.html');
    const chatPreload = path.join(__dirname, 'chat-preload.js');
    const safeName = username.replace(/[<>&"']/g, '');
    const chatFallback = (why) => 'data:text/html;charset=utf-8,' + encodeURIComponent(
      '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Chat with ' + safeName + ' - Lumiblox</title></head>' +
      '<body style="margin:0;background:#14141a;color:#f2f2f5;font-family:system-ui,sans-serif;padding:28px">' +
      '<h2 style="margin:0 0 10px">Chat could not load</h2>' +
      '<p style="color:#c9c9d4;line-height:1.55">' + why + '</p>' +
      '<p style="color:#9a9aa5;line-height:1.55">Close this window, let Lumiblox finish updating ' +
      '(or download the newest Lumiblox), then open chat again. Your messages are safe online.</p>' +
      '<button onclick="location.reload()" style="background:#22c55e;border:0;color:#06130a;font-weight:900;' +
      'border-radius:999px;padding:11px 22px;cursor:pointer">Try again</button></body></html>');
    if (!fs.existsSync(chatFile) || !fs.existsSync(chatPreload)) {
      await win.loadURL(chatFallback('This Lumiblox copy is missing its chat files (chat.html).'));
      return { ok: true, fallback: true };
    }
    try { await win.loadFile(chatFile); }
    catch (e) {
      try { await win.loadURL(chatFallback('The chat page failed to load.')); } catch (err) {}
      return { ok: true, fallback: true };
    }
    return { ok: true };
  } catch (e) { return { ok: false, error: 'Chat window could not open.' }; }
}, () => ({ ok: false, error: 'Chat window could not open.' }));
safeHandle('lumiblox:chat-init', () => ({ ok: !!lumibloxChatFriend, friend: lumibloxChatFriend }),
  () => ({ ok: false, friend: null }));
safeHandle('lumiblox:open-lumilox', async (event, fields) => {
  const f = fields || {};
  const q = [];
  if (f.gameId) q.push('game=' + encodeURIComponent(String(f.gameId).slice(0, 80)));
  if (f.serverCode) q.push('server=' + encodeURIComponent(String(f.serverCode).slice(0, 24)));
  const url = 'https://bt6wmsn7nh-lang.github.io/lumilox/' + (q.length ? '?' + q.join('&') : '');
  try {
    const win = new BrowserWindow({
      width: 1280, height: 820, minWidth: 900, minHeight: 600,
      title: 'Lumilox', icon: path.join(__dirname, 'icon.png'),
      autoHideMenuBar: true, backgroundColor: '#101014',
      webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
    });
    maybeFullscreen33(win); // v2.5.33 auto-fullscreen games
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    await win.loadURL(url);
    return { ok: true };
  } catch (e) {
    try { await shell.openExternal(url); return { ok: true, external: true }; }
    catch (err) { return { ok: false, error: 'Lumilox could not open. Check your connection.' }; }
  }
}, () => ({ ok: false, error: 'Lumilox could not open.' }));
safeHandle('lumiblox:join', async (event, fields) => {
  if (!authState) return { ok: false, error: 'Sign in to join friends.' };
  const f = fields || {};
  const platform = String(f.platform || '');
  const gameId = String(f.gameId || '').slice(0, 80);
  const serverCode = String(f.serverCode || '').slice(0, 24);
  if (platform === 'launcher' && LUMIBLOX_MINI_IDS.indexOf(gameId) >= 0) {
    return { ok: true, launch: gameId, serverCode: serverCode };
  }
  
  const base = platform === 'lumilox'
    ? 'https://bt6wmsn7nh-lang.github.io/lumilox/'
    : 'https://bt6wmsn7nh-lang.github.io/blox/';
  const q = [];
  if (gameId) q.push('game=' + encodeURIComponent(gameId));
  if (serverCode) q.push('server=' + encodeURIComponent(serverCode));
  const url = base + (q.length ? '?' + q.join('&') : '');
  try {
    const win = new BrowserWindow({
      width: 1280, height: 820, minWidth: 900, minHeight: 600,
      title: platform === 'lumilox' ? 'Lumilox' : 'Blox',
      icon: path.join(__dirname, 'icon.png'),
      autoHideMenuBar: true, backgroundColor: '#101014',
      webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
    });
    maybeFullscreen33(win); // v2.5.33 auto-fullscreen games
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    await win.loadURL(url);
    return { ok: true, joined: true };
  } catch (e) { return { ok: false, error: 'Could not join - check your connection and try again.' }; }
}, () => ({ ok: false, error: 'Could not join right now.' }));
safeHandle('lumiblox:crosshair', async (event, fields) => {
  const f = fields || {};
  if (!f.show) {
    if (lumibloxCrosshairWindow && !lumibloxCrosshairWindow.isDestroyed()) lumibloxCrosshairWindow.close();
    lumibloxCrosshairWindow = null;
    return { ok: true, shown: false };
  }
  const s = f.settings || {};
  const color = /^#[0-9a-fA-F]{6}$/.test(String(s.color || '')) ? s.color : '#22c55e';
  const size = Math.max(10, Math.min(60, Number(s.size) || 26));
  const gap = Math.max(0, Math.min(30, Number(s.gap) || 8));
  const thick = Math.max(1, Math.min(8, Number(s.thick) || 3));
  const shape = ['cross','circle','dot'].indexOf(s.shape) >= 0 ? s.shape : 'cross';
  const offsetX = Math.max(-400, Math.min(400, Math.round(Number(s.offsetX) || 0)));
  const offsetY = Math.max(-400, Math.min(400, Math.round(Number(s.offsetY) || 0)));
  const c = 90;
  let inner = '';
  if (shape === 'circle') inner = '<circle cx="' + c + '" cy="' + c + '" r="' + size + '" fill="none" stroke="' + color + '" stroke-width="' + thick + '"/>';
  else if (shape === 'cross') inner = '<path d="M' + c + ' ' + (c-gap-size) + 'v' + size + 'M' + c + ' ' + (c+gap) + 'v' + size + 'M' + (c-gap-size) + ' ' + c + 'h' + size + 'M' + (c+gap) + ' ' + c + 'h' + size + '" stroke="' + color + '" stroke-width="' + thick + '" stroke-linecap="round"/>';
  if (s.dot || shape === 'dot') inner += '<circle cx="' + c + '" cy="' + c + '" r="' + Math.max(2, thick) + '" fill="' + color + '"/>';
  const html = '<!DOCTYPE html><html><body style="margin:0;background:transparent;overflow:hidden">' +
    '<svg width="180" height="180" viewBox="0 0 180 180">' + inner + '</svg></body></html>';
  try {
    if (lumibloxCrosshairWindow && !lumibloxCrosshairWindow.isDestroyed()) lumibloxCrosshairWindow.close();
    const win = new BrowserWindow({
      width: 180, height: 180, frame: false, transparent: true, resizable: false,
      alwaysOnTop: true, skipTaskbar: true, focusable: false, hasShadow: false,
      title: 'Crosshair Studio overlay',
      webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
    });
    lumibloxCrosshairWindow = win;
    win.setIgnoreMouseEvents(true);
    // v2.5.58: crosshair can be moved up/down/left/right from center.
    try {
      const b = screen.getPrimaryDisplay().bounds;
      const x = Math.max(b.x, Math.min(b.x + b.width - 180, Math.round(b.x + b.width / 2 - 90 + offsetX)));
      const y = Math.max(b.y, Math.min(b.y + b.height - 180, Math.round(b.y + b.height / 2 - 90 + offsetY)));
      win.setPosition(x, y);
    } catch (e) { win.center(); }
    win.on('closed', () => { if (lumibloxCrosshairWindow === win) lumibloxCrosshairWindow = null; });
    await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    return { ok: true, shown: true, offsetX: offsetX, offsetY: offsetY };
  } catch (e) { return { ok: false, error: 'Overlay could not open on this computer.' }; }
}, () => ({ ok: false, error: 'Overlay could not open.' }));

// ---- Lumiblox 2.5.30: per-game download packs + 3D games ----
// Every pack game starts NOT downloaded. Download fetches the pack
// from the repo (launcher/packs/<id>.js) when reachable, otherwise
// extracts the bundled pack, writing real files to
// userData/lumiblox-games/<id>/ with progress events. Play only
// runs the downloaded copy. Uninstall deletes the pack folder.
// A newer bundled/repo pack version shows Update (re-download).
const crypto30 = require('crypto');
function packManifest30(){ try{return JSON.parse(fs.readFileSync(path.join(__dirname,'packs','packs.json'),'utf8'))}catch(e){return{}} }
function packDir30(id){ return path.join(app.getPath('userData'),'lumiblox-games',id); }
function packStateOne30(id){
  const man=packManifest30()[id]||{};
  let meta=null; try{meta=JSON.parse(fs.readFileSync(path.join(packDir30(id),'meta.json'),'utf8'))}catch(e){}
  const fileOk=meta&&fs.existsSync(path.join(packDir30(id),'pack.js'));
  return {id:id,downloaded:!!fileOk,version:fileOk?meta.version:null,latestVersion:man.version||null,
    size:man.size||null,installedSize:fileOk?meta.size:null,
    updateAvailable:!!(fileOk&&man.version&&meta.version!==man.version)};
}
const LUMIBLOX_PACK_IDS=LUMIBLOX_MINI_IDS.concat(['lumilox','lumicode']);
function packStates30(){ const o={}; LUMIBLOX_PACK_IDS.forEach(id=>{o[id]=packStateOne30(id)}); return o; }
async function checkPackUpdates31(force){
  let remote=null;
  try{ const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),6000);
    const r=await fetch('https://raw.githubusercontent.com/bt6wmsn7nh-lang/blox/main/launcher/packs/packs.json',{signal:ctl.signal});
    clearTimeout(to); if(r.ok) remote=await r.json(); }catch(e){/* bundled compare below */}
  const list=updatePopup31.packUpdateList(packStates30(),packManifest30(),remote);
  list.forEach((pk)=>sendPackPopup31(pk,force));
  return list;
}
// v2.5.38 premium launcher games: local owned cache (per account,
// outside pack folders so undownload keeps ownership) + cloud sync
// on profiles.ownedLauncherGames. Already-downloaded premium packs
// are grandfathered as owned — nobody loses a game they had.
function ownedCache38(){ try{return JSON.parse(fs.readFileSync(path.join(app.getPath('userData'),'launcher-owned.json'),'utf8'))||{}}catch(e){return{}} }
function saveOwned38(uid,owned){ if(!uid)return; const c=ownedCache38(); c[uid]=owned; try{fs.writeFileSync(path.join(app.getPath('userData'),'launcher-owned.json'),JSON.stringify(c))}catch(e){} }
function localOwned38(){ if(!authState)return[]; const c=ownedCache38(); const list=Array.isArray(c[authState.uid])?c[authState.uid].slice():[];
  Object.keys(social.LAUNCHER_GAME_PRICES38).forEach(id=>{ if(packStateOne30(id).downloaded&&list.indexOf(id)<0)list.push(id); });
  if(authState.uid==='EXv0LjIOjJXGydYtXxMyJLDYda42') Object.keys(social.LAUNCHER_GAME_PRICES38).forEach(id=>{ if(list.indexOf(id)<0)list.push(id); });
  saveOwned38(authState.uid,list); return list; }
function canAccess38(id){ if(!social.launcherPrice38(id))return true; if(!authState)return false;
  return localOwned38().indexOf(id)>=0; }
safeHandle('lumiblox:game-ownership', async()=>{
  if(!authState) return {ok:false,signedIn:false,coins:null,owned:[],owner:false,prices:social.LAUNCHER_GAME_PRICES38,error:'Sign in to buy premium launcher games with Coins.'};
  const fresh=await getFreshIdToken();
  const r=await social.launcherOwnership38(authState.uid,fresh.idToken);
  const merged=localOwned38(); (r.owned||[]).forEach(id=>{ if(merged.indexOf(id)<0)merged.push(id); });
  saveOwned38(authState.uid,merged); r.owned=merged; return r;
},()=>({ok:false,coins:null,owned:[],prices:social.LAUNCHER_GAME_PRICES38,error:'Owned games could not load right now.'}));
safeHandle('lumiblox:buy-game', async(event,fields)=>{
  const id=String((fields||{}).id||''); const name=String((fields||{}).name||id).slice(0,60);
  if(LUMIBLOX_PACK_IDS.indexOf(id)<0) return {ok:false,error:'Unknown game.'};
  if(!authState) return {ok:false,kind:'auth',price:social.launcherPrice38(id),error:'Sign in first — premium launcher games are bought with your Blox Coins.'};
  const fresh=await getFreshIdToken();
  const r=await social.buyLauncherGame38(authState.uid,fresh.idToken,id,name);
  if(r.ok){ const merged=localOwned38(); (r.owned||[]).forEach(x=>{ if(merged.indexOf(x)<0)merged.push(x); });
    if(merged.indexOf(id)<0)merged.push(id); saveOwned38(authState.uid,merged); r.owned=merged; }
  return r;
},()=>({ok:false,error:'Purchase could not finish — you have not been charged.'}));
safeHandle('lumiblox:plus-subscribe', async()=>{
  if(!authState) return {ok:false,kind:'auth',error:'Sign in first — Lumiblox Plus is bought with your Blox Coins.'};
  const fresh=await getFreshIdToken(); return social.subscribePlus38(authState.uid,fresh.idToken);
},()=>({ok:false,error:'Plus could not finish — you have not been charged.'}));
safeHandle('lumiblox:plus-cancel', async()=>{
  if(!authState) return {ok:false,error:'Sign in first.'};
  const fresh=await getFreshIdToken(); return social.cancelPlus38(authState.uid,fresh.idToken);
},()=>({ok:false,error:'Cancel could not finish.'}));
safeHandle('lumiblox:plus-custom', async(event,fields)=>{
  if(!authState) return {ok:false,error:'Sign in first.'};
  const fresh=await getFreshIdToken(); return social.savePlusCustom38(authState.uid,fresh.idToken,fields||{});
},()=>({ok:false,error:'Customization could not save.'}));
safeHandle('lumiblox:pack-states', async()=>({ok:true,packs:packStates30()}),()=>({ok:false,packs:{}}));
const packCancel37={};
safeHandle('lumiblox:pack-cancel', async(event,fields)=>{ const id=String((fields||{}).id||''); packCancel37[id]=true; return {ok:true}; },()=>({ok:false}));
safeHandle('lumiblox:pack-download', async(event,fields)=>{
  const id=String((fields||{}).id||'');
  if(LUMIBLOX_PACK_IDS.indexOf(id)<0) return {ok:false,error:'Unknown game.'};
  if(!canAccess38(id)) return {ok:false,kind:'coins',price:social.launcherPrice38(id),error:'Buy this game with Coins first, then download it.'};
  const send=(pct,msg)=>{ try{event.sender.send('lumiblox:pack-progress',{id:id,percent:pct,message:msg})}catch(e){} };
  delete packCancel37[id];
  send(2,'Starting download…');
  let code=null,source='bundled pack';
  try{
    const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),6000);
    const r=await fetch('https://raw.githubusercontent.com/bt6wmsn7nh-lang/blox/main/launcher/packs/'+id+'.js',{signal:ctl.signal});
    clearTimeout(to);
    if(r.ok){ const t=await r.text(); if(t.indexOf("__LB_PACK__")>=0&&t.indexOf(id)>=0){code=t;source='online download';} }
  }catch(e){/* offline / not in repo yet: bundled extraction below */}
  if(!code){ code=fs.readFileSync(path.join(__dirname,'packs',id+'.js'),'utf8'); }
  const man=packManifest30()[id]||{};
  const dir=packDir30(id); fs.mkdirSync(dir,{recursive:true});
  const tmp=path.join(dir,'pack.js.part'); const fd=fs.openSync(tmp,'w');
  const buf=Buffer.from(code,'utf8'); const chunk=2048;
  for(let off=0;off<buf.length;off+=chunk){
    if(packCancel37[id]){ try{fs.closeSync(fd)}catch(e){} try{fs.unlinkSync(tmp)}catch(e){}
      delete packCancel37[id]; send(0,'Download cancelled. Tap Download to retry.');
      return {ok:false,cancelled:true,error:'Download cancelled. Tap Download to retry.',pack:packStateOne30(id)}; }
    fs.writeSync(fd,buf,off,Math.min(chunk,buf.length-off));
    send(Math.round((off+chunk)/buf.length*92),'Downloading '+id+' ('+source+')…');
    await new Promise(r=>setTimeout(r,24));
  }
  fs.closeSync(fd);
  fs.renameSync(tmp,path.join(dir,'pack.js'));
  const sha=crypto30.createHash('sha256').update(buf).digest('hex');
  const meta={id:id,version:man.version||'1.0.0',size:buf.length,sha256:sha,source:source,installedAt:Date.now()};
  fs.writeFileSync(path.join(dir,'meta.json'),JSON.stringify(meta,null,1));
  send(100,'Downloaded');
  return {ok:true,pack:packStateOne30(id),source:source};
},()=>({ok:false,error:'Download did not finish. Try again.'}));
safeHandle('lumiblox:pack-uninstall', async(event,fields)=>{
  const id=String((fields||{}).id||'');
  if(LUMIBLOX_PACK_IDS.indexOf(id)<0) return {ok:false,error:'Unknown game.'};
  packCancel37[id]=true; await new Promise(r=>setTimeout(r,80));
  try{fs.rmSync(packDir30(id),{recursive:true,force:true})}catch(e){}
  delete packCancel37[id];
  return {ok:true,pack:packStateOne30(id)};
},()=>({ok:false,error:'Uninstall did not finish.'}));
safeHandle('lumiblox:pack-code', async(event,fields)=>{
  const id=String((fields||{}).id||'');
  if(LUMIBLOX_PACK_IDS.indexOf(id)<0) return {ok:false,error:'Unknown game.'};
  if(!canAccess38(id)) return {ok:false,kind:'coins',price:social.launcherPrice38(id),error:'Buy this game with Coins first, then download and play.'};
  const st=packStateOne30(id);
  if(!st.downloaded) return {ok:false,error:'Download this game first, then Play.'};
  const code=fs.readFileSync(path.join(packDir30(id),'pack.js'),'utf8');
  return {ok:true,code:code,version:st.version};
},()=>({ok:false,error:'That game needs downloading first.'}));


// ---- Lumicode editor IPC (real files, workspace-guarded) ----
let lumicodeRoot31=null;
function lcSafe31(p){ if(!lumicodeRoot31||typeof p!=='string')return null;
  const full=path.resolve(p); const root=path.resolve(lumicodeRoot31);
  return (full===root||full.startsWith(root+path.sep))?full:null; }
function lcTree31(dir,depth){ if(depth>6)return[];
  let names=[]; try{names=fs.readdirSync(dir)}catch(e){return[]}
  return names.filter(n=>n!=='.git'&&n!=='node_modules').sort((a,b)=>{
    const da=fs.statSync(path.join(dir,a)).isDirectory(),db=fs.statSync(path.join(dir,b)).isDirectory();
    return da===db?a.localeCompare(b):da?-1:1;}).slice(0,400).map(n=>{
    const full=path.join(dir,n); const isDir=fs.statSync(full).isDirectory();
    return {name:n,path:full,dir:isDir,children:isDir?lcTree31(full,depth+1):undefined};}); }
safeHandle('lumicode:open-folder',async()=>{
  if(process.env.BLOX_LUMICODE_TEST_ROOT){lumicodeRoot31=process.env.BLOX_LUMICODE_TEST_ROOT;return{ok:true,root:lumicodeRoot31}}
  const r=await dialog.showOpenDialog(launcherWindow,{properties:['openDirectory']});
  if(r.canceled||!r.filePaths[0])return{ok:false,error:'No folder picked.'};
  lumicodeRoot31=r.filePaths[0];return{ok:true,root:lumicodeRoot31};},()=>({ok:false,error:'Could not open a folder.'}));
safeHandle('lumicode:open-file',async()=>{
  const r=await dialog.showOpenDialog(launcherWindow,{properties:['openFile']});
  if(r.canceled||!r.filePaths[0])return{ok:false,error:'No file picked.'};
  const full=r.filePaths[0]; lumicodeRoot31=path.dirname(full);
  return{ok:true,path:full,name:path.basename(full),content:fs.readFileSync(full,'utf8').slice(0,2000000)};},()=>({ok:false,error:'Could not open that file.'}));
safeHandle('lumicode:tree',async()=>lumicodeRoot31?{ok:true,nodes:lcTree31(lumicodeRoot31,0)}:{ok:false,error:'Open a folder first.'},()=>({ok:false,nodes:[]}));
safeHandle('lumicode:read',async(e,f)=>{const full=lcSafe31(f&&f.path);if(!full)return{ok:false,error:'That file is outside the opened folder.'};
  return{ok:true,path:full,name:path.basename(full),content:fs.readFileSync(full,'utf8').slice(0,2000000)};},()=>({ok:false,error:'Could not read that file.'}));
safeHandle('lumicode:write',async(e,f)=>{const full=lcSafe31(f&&f.path);if(!full)return{ok:false,error:'That file is outside the opened folder.'};
  fs.writeFileSync(full,String((f&&f.content)||''),'utf8');return{ok:true,path:full,name:path.basename(full)};},()=>({ok:false,error:'Save failed.'}));
safeHandle('lumicode:save-as',async(e,f)=>{
  if(process.env.BLOX_LUMICODE_TEST_ROOT){lumicodeRoot31=process.env.BLOX_LUMICODE_TEST_ROOT;
    const full=path.join(lumicodeRoot31,path.basename(String((f&&f.name)||'untitled.js')));
    fs.writeFileSync(full,String((f&&f.content)||''),'utf8');return{ok:true,path:full,name:path.basename(full)}}
  const r=await dialog.showSaveDialog(launcherWindow,{defaultPath:String((f&&f.name)||'untitled.js')});
  if(r.canceled||!r.filePath)return{ok:false,error:'Save cancelled.'};
  fs.writeFileSync(r.filePath,String((f&&f.content)||''),'utf8');
  lumicodeRoot31=path.dirname(r.filePath);
  return{ok:true,path:r.filePath,name:path.basename(r.filePath)};},()=>({ok:false,error:'Save failed.'}));
safeHandle('lumicode:create',async(e,f)=>{if(!lumicodeRoot31)return{ok:false,error:'Open a folder first.'};
  const name=path.basename(String((f&&f.name)||'').trim());if(!name)return{ok:false,error:'Give it a name.'};
  const full=path.join(lumicodeRoot31,name);if(fs.existsSync(full))return{ok:false,error:'That already exists.'};
  if(f&&f.folder)fs.mkdirSync(full);else fs.writeFileSync(full,'');
  return{ok:true,path:full};},()=>({ok:false,error:'Could not create that.'}));
safeHandle('lumicode:rename',async(e,f)=>{const full=lcSafe31(f&&f.path);if(!full)return{ok:false,error:'Outside the opened folder.'};
  const name=path.basename(String((f&&f.name)||'').trim());if(!name)return{ok:false,error:'Give it a name.'};
  const dest=path.join(path.dirname(full),name);fs.renameSync(full,dest);return{ok:true,path:dest};},()=>({ok:false,error:'Rename failed.'}));
safeHandle('lumicode:remove',async(e,f)=>{const full=lcSafe31(f&&f.path);if(!full||full===path.resolve(lumicodeRoot31))return{ok:false,error:'Outside the opened folder.'};
  fs.rmSync(full,{recursive:true,force:true});return{ok:true};},()=>({ok:false,error:'Delete failed.'}));
safeHandle('lumicode:terminal',async(e,f)=>{
  const cmd=String((f&&f.command)||'').slice(0,500);if(!cmd)return{ok:false,output:'',code:1};
  const cwd=lumicodeRoot31||app.getPath('home');
  return await new Promise(resolve=>{
    require('child_process').exec(cmd,{cwd:cwd,timeout:15000,maxBuffer:200000,shell:process.platform==='win32'?'cmd.exe':'/bin/sh'},
      (err,stdout,stderr)=>resolve({ok:!err,output:String(stdout||'')+String(stderr||''),code:err?(err.code||1):0}));});
},()=>({ok:false,output:'Command could not run.',code:1}));


// ---- v2.5.34 Groups + Friends sync IPC ----
// Same collections as Blox/Lumilox (see social.js SEED_GROUPS34).
// Signed-out: seed groups are browsable; writes need sign-in.
async function social34Call(fn, signedOutError) {
  if (!authState) {
    if (signedOutError) return { ok: false, error: signedOutError };
    return fn(null, '', null);
  }
  const fresh = await getFreshIdToken();
  return fn(authState.uid, authState.username, fresh.idToken || null);
}
safeHandle('lumiblox:groups-list', () => social34Call((uid, name, token) => social.listGroups34(uid, token)),
  () => ({ ok: true, groups: social.SEED_GROUPS34, source: 'seed', rulesPending: false, note: 'Sign in to join or create groups.' }));
safeHandle('lumiblox:group-get', (event, f) => social34Call((uid, name, token) => social.getGroup34(f && f.id, uid, token)),
  () => ({ ok: false, error: 'That group could not load right now.' }));
safeHandle('lumiblox:group-create', (event, f) => social34Call((uid, name, token) => social.createGroup34(uid, name, token, f || {}), 'Sign in to create a group.'),
  () => ({ ok: false, error: 'Group could not be created right now.' }));
safeHandle('lumiblox:group-join', (event, f) => social34Call((uid, name, token) => social.joinGroup34(f && f.id, uid, name, token), 'Sign in to join a group.'),
  () => ({ ok: false, error: 'Could not join right now.' }));
safeHandle('lumiblox:group-leave', (event, f) => social34Call((uid, name, token) => social.leaveGroup34(f && f.id, uid, token), 'Sign in first.'),
  () => ({ ok: false, error: 'Could not leave right now.' }));
safeHandle('lumiblox:group-wall', (event, f) => social34Call((uid, name, token) => social.groupWallPost34(f && f.id, uid, name, token, f && f.text), 'Sign in to post.'),
  () => ({ ok: false, error: 'Post could not save right now.' }));
safeHandle('lumiblox:group-shout', (event, f) => social34Call((uid, name, token) => social.groupShout34(f && f.id, uid, name, token, f && f.text), 'Sign in first.'),
  () => ({ ok: false, error: 'Shout could not save right now.' }));
safeHandle('lumiblox:group-role', (event, f) => social34Call((uid, name, token) => social.groupSetRole34(f && f.id, uid, token, f && f.targetUid, f && f.role), 'Sign in first.'),
  () => ({ ok: false, error: 'Role could not save right now.' }));
safeHandle('lumiblox:group-lists', (event, f) => social34Call((uid, name, token) => social.groupSetLists34(f && f.id, uid, token, f || {}), 'Sign in first.'),
  () => ({ ok: false, error: 'Group games/store could not save right now.' }));
safeHandle('lumiblox:friend-state', () => social34Call((uid, name, token) => social.friendState34(uid, token), 'Sign in to see friend requests.'),
  () => ({ ok: false, error: 'Friend requests could not load right now.' }));
safeHandle('lumiblox:friend-search', (event, f) => social34Call((uid, name, token) => social.searchProfiles34(f && f.query, uid, token), 'Sign in to add friends.'),
  () => ({ ok: false, error: 'Player search could not run right now.' }));
safeHandle('lumiblox:friend-request', (event, f) => social34Call((uid, name, token) => social.sendFriendRequest34(uid, name, token, f && f.toUid, f && f.toName), 'Sign in to add friends.'),
  () => ({ ok: false, error: 'Request could not send right now.' }));
safeHandle('lumiblox:friend-respond', (event, f) => social34Call((uid, name, token) => social.respondFriendRequest34(uid, name, token, f && f.fromUid, !!(f && f.accept)), 'Sign in first.'),
  () => ({ ok: false, error: 'That request could not update right now.' }));
safeHandle('lumiblox:friend-remove', (event, f) => social34Call((uid, name, token) => social.removeFriend34(uid, name, token, f && f.uid, f && f.username), 'Sign in first.'),
  () => ({ ok: false, error: 'Friend could not be removed right now.' }));
safeHandle('lumiblox:friend-block', (event, f) => social34Call((uid, name, token) => social.blockUser34(uid, name, token, f && f.uid, f && f.username, !(f && f.unblock)), 'Sign in first.'),
  () => ({ ok: false, error: 'Block could not save right now.' }));

safeHandle('lumiblox:award-coins', async (event, fields) => {
  if (!authState) return { ok: false, error: 'Sign in to earn Coins.' };
  const f = fields || {};
  const gameId = String(f.gameId || '');
  if (LUMIBLOX_MINI_IDS.indexOf(gameId) < 0) return { ok: false, error: 'Unknown game.' };
  const now = Date.now();
  if (lumibloxAwardAt[gameId] && now - lumibloxAwardAt[gameId] < 60000) {
    return { ok: false, error: 'Coins already earned for that win - play again in a minute.' };
  }
  const fresh = await getFreshIdToken();
  if (!fresh.idToken) return { ok: false, error: 'Sign in again to earn Coins.' };
  const r = await social.awardCoins28(authState.uid, fresh.idToken, f.amount);
  if (r.ok) lumibloxAwardAt[gameId] = now;
  return r;
}, () => ({ ok: false, error: 'Coins could not save right now.' }));


app.whenReady().then(() => {
  // Stay signed in across restarts until Sign out. A corrupt
  // session file reads as signed out (loadSession), never a crash.
  try { authState = auth.loadSession(app.getPath('userData')); } catch (e) { authState = null; }
  createLauncherWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createLauncherWindow();
  });
}).catch(() => { /* window creation failure must not reject unhandled */ });

app.on('before-quit', () => { lgAppQuitting = true; });

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Exported for the plain-Node test suites only (the injection
// script builder is a pure function); Electron ignores this.
module.exports = {
  buildLgPlayScript: buildLgPlayScript,
  buildLgReadyProbeScript: buildLgReadyProbeScript,
  buildLgSplashHtml: buildLgSplashHtml,
  buildLgIconBitmap: buildLgIconBitmap,
  buildLgCoverDataUrl: buildLgCoverDataUrl,
  isBlankBitmap: isBlankBitmap,
  encodeCaptureImage: encodeCaptureImage,
  lgIdentity: lgIdentity,
  lgStandaloneCosmetics: lgStandaloneCosmetics,
  // v2.5.15 cache policy (test suites only; Electron ignores this)
  loadCache: loadCache,
  clearAccountCache: clearAccountCache,
  purgeCachedGame: purgeCachedGame,
  // v2.5.18 (test suites only; Electron ignores this)
  sanitizeSettings18: sanitizeSettings18,
  loadSettings18: loadSettings18,
  applySettingsPatch18: applySettingsPatch18,
  sanitizePlayHistory18: sanitizePlayHistory18,
  loadPlayHistory18: loadPlayHistory18,
  playHistoryList18: playHistoryList18,
  recordPlay18: recordPlay18,
  downloadsList18: downloadsList18,
  startDownloadEntry18: startDownloadEntry18,
  progressDownload18: progressDownload18,
  finishDownload18: finishDownload18,
  handleCancelDownload18: handleCancelDownload18,
  handleClearCache18: handleClearCache18,
  handleGetSettings18: handleGetSettings18,
  // v2.5.21 (test suites only; Electron ignores this)
  sharedRead21: sharedRead21,
  downloadFromMirrors21: downloadFromMirrors21,
  loadGameWithMirrors21: loadGameWithMirrors21,
  settingsPath18: settingsPath18,
  playHistoryPath18: playHistoryPath18,
  // v2.5.22 (test suites only; Electron ignores this)
  gateSignIn22: gateSignIn22,
  handleSignIn: handleSignIn,
  handleVerifyTwoFactor22: handleVerifyTwoFactor22,
  handleGetSecurity22: handleGetSecurity22,
  handleSaveRecoveryDetails22: handleSaveRecoveryDetails22,
  handleBeginTotp22: handleBeginTotp22,
  handleConfirmTotp22: handleConfirmTotp22,
  handleDisableTotp22: handleDisableTotp22,
  handleChangePassword22: handleChangePassword22,
  handleRegenRecoveryCodes22: handleRegenRecoveryCodes22,
  handleUpdateDisplayName22: handleUpdateDisplayName22,
  handleRecoveryRequest22: handleRecoveryRequest22,
  handleUpdateEmail: handleUpdateEmail,
  handleLgStore: handleLgStore,
  pendingTwoFactor22: () => pendingTwoFactor22,
  LUMIBLOX_MINI_IDS: LUMIBLOX_MINI_IDS
};
