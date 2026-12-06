// Blox Launcher — v2.5 (Epic-style, login-gated, single sign-on, self-updating, TWO games)
// Blox is NOT bundled: on first open it shows as not installed and the
// user downloads it (real size from the live Content-Length). After the
// download, PLAY opens the game (live site first, the downloaded copy
// as the offline fallback). On every launch the launcher checks the
// live version and offers an UPDATE when there is a newer one.
// UNINSTALL (v2.1, reworked v2.5): when Blox is installed there is an
// Uninstall button; it asks first, closes the game windows if they
// are open, then deletes ONLY the downloaded copies in userData and
// frees the space — the Blox account is saved online, so uninstalling
// never deletes the account or its online progress. Since v2.5 the
// Blox Uninstall deletes EVERY Blox-family app the launcher
// installed (Blox AND Bloxnite — see BLOX_FAMILY_GAMES below), and
// the confirm dialog lists exactly what will be deleted before
// anything happens. Bloxnite's own Uninstall stays per-game (only
// Bloxnite). What survives, always: the Blox account (cloud — and
// you stay signed in), and Bloxnite's localStorage progress, which
// lives in the app's storage, not in the downloaded files. After
// uninstall the library is back to NOT INSTALLED for every Blox app
// and re-downloading works like a fresh install.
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
// BLOX_SITE_URL / BLOX_RAW_URL / BLOX_IDENTITY_URL / BLOX_FIRESTORE_URL
// are only overrides for local testing — they are never set in the
// shipped launcher.
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { fileURLToPath } = require('url');
const update = require('./update');
const auth = require('./auth');
const selfupdate = require('./selfupdate');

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

function baseBloxniteStatus() {
  return {
    game: 'bloxnite',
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
function sendAuth() {
  if (launcherWindow && !launcherWindow.isDestroyed()) {
    launcherWindow.webContents.send('launcher:auth', authState
      ? { signedIn: true, username: authState.username, email: authState.email }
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
  message: ''
};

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
    || downloading || bloxniteDownloading;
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
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(VERSION_URL, { redirect: 'follow', signal: controller.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return selfupdate.parseVersionFile(await res.text());
  } finally {
    clearTimeout(timer);
  }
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
async function checkLauncherUpdate(autoDownload) {
  if (launcherUpdating) return; // a patch download is running — don't re-check under it
  pendingAutoRestart = false; // a fresh check supersedes any deferred restart
  sendLauncherUpdate({ state: 'checking', percent: null, autoRestart: false, message: 'Checking for launcher updates…' });
  let remote;
  try {
    remote = await fetchLauncherVersionFile();
  } catch (e) {
    const detail = TEST_UPDATE_PATH && e && e.message ? ' Test VERSION file problem: ' + e.message : '';
    sendLauncherUpdate({
      state: 'unchecked',
      remoteVersion: null,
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
    autoRestart: false,
    message: 'Launcher v' + remote.version + ' is available — a small patch' +
      (patchSize ? ' (' + update.formatBytes(patchSize) + ')' : '') + ', not the full download.'
  });
  // v2.5.4: the LAUNCH check downloads by itself — no button press.
  // (A manual check never reaches this branch: autoDownload is
  // false, so the Download button stays the way to get it.)
  if (autoDownload) downloadLauncherUpdate(true);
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
          message: 'Downloading launcher v' + remote.version + ' patch — ' + percent + '%' + sizeTxt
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
    const username = auth.resolveUsername(profileName, user.displayName, user.email);
    authState = { uid: user.uid, username: username, email: user.email, signedInAt: Date.now() };
    auth.saveSession(app.getPath('userData'), authState);
    // v2.3 single sign-on: keep the refresh token so a later Play
    // can open Blox already signed in. The password is NOT kept.
    if (user.refreshToken) {
      auth.saveRefreshToken(app.getPath('userData'), {
        refreshToken: user.refreshToken, uid: user.uid, email: user.email,
        displayName: user.displayName, photoURL: null, emailVerified: false,
        providerId: 'password', providerData: null, createdAt: null, lastLoginAt: null,
        savedAt: Date.now()
      });
    }
    sendAuth();
    checkForUpdates();
    return { ok: true, username: username };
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
    if (taken === null) return { ok: false, error: "Couldn't check whether that username is free — check your connection and try again." };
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
    authState = { uid: user.uid, username: username, email: user.email, signedInAt: Date.now() };
    auth.saveSession(app.getPath('userData'), authState);
    if (user.refreshToken) {
      auth.saveRefreshToken(app.getPath('userData'), {
        refreshToken: user.refreshToken, uid: user.uid, email: user.email,
        displayName: user.displayName, photoURL: null, emailVerified: false,
        providerId: 'password', providerData: null, createdAt: null, lastLoginAt: null,
        savedAt: Date.now()
      });
    }
    sendAuth();
    checkForUpdates();
    return { ok: true, username: username };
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
  authState = { uid: parsed.uid, username: username, email: parsed.email || '', signedInAt: Date.now() };
  auth.saveSession(app.getPath('userData'), authState);
  if (parsed.refreshToken) {
    auth.saveRefreshToken(app.getPath('userData'), {
      refreshToken: parsed.refreshToken, uid: parsed.uid, email: parsed.email || '',
      displayName: parsed.displayName || '', photoURL: parsed.photoURL,
      emailVerified: parsed.emailVerified, providerId: 'google.com',
      providerData: parsed.providerData, createdAt: parsed.createdAt,
      lastLoginAt: parsed.lastLoginAt, savedAt: Date.now()
    });
  }
  if (authWindow && !authWindow.isDestroyed()) authWindow.close();
  sendAuth();
  checkForUpdates();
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

// Download Blox (fresh install or update). Shared by the DOWNLOAD /
// UPDATE button and the auto-update path. Returns true on success.
async function startDownload() {
  if (downloading) return false;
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
    const stats = await update.downloadPage(RAW_URL, tmpPath, (percent, received, total) => {
      const sizeTxt = total ? ' · ' + update.formatBytes(received) + ' of ' + update.formatBytes(total) : '';
      sendStatus(Object.assign(baseStatus(), {
        type: 'downloading',
        message: verb + knownLive + ' — ' + percent + '%' + sizeTxt,
        action: 'none',
        percent: percent,
        received: received,
        canPlay: false
      }));
    });
    fs.renameSync(tmpPath, userPagePath());

    const after = installedVersion();
    const afterSize = installedSize();
    const sizeNote = stats.received === stats.total && stats.total
      ? ' (' + update.formatBytes(stats.received) + ' downloaded)'
      : '';
    sendStatus(Object.assign(baseStatus(), {
      type: 'done',
      message: 'Blox ' + (after || knownLive) + ' downloaded' + sizeNote + ' — ready to play.',
      action: 'play',
      percent: 100,
      canPlay: true,
      installedVersion: after,
      installedSize: afterSize
    }));
    return true;
  } catch (e) {
    try { fs.unlinkSync(userPagePath() + '.tmp'); } catch (ignored) { /* no partial file */ }
    sendStatus(Object.assign(baseStatus(), {
      type: 'error',
      message: hadCopy
        ? 'Download failed — playing the downloaded version.'
        : 'Download failed and Blox still isn\'t installed. Check your connection and try again.',
      action: hadCopy ? 'play' : 'download',
      canPlay: hadCopy
    }));
    return false;
  } finally {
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

// Uninstall Blox's downloaded copy (v2.1): deletes ONLY the
// downloaded copy in userData — never anything outside the
// launcher's own userData folder. Since v2.5 this is the per-game
// delete called by uninstallAllBloxApps(); it has no button of its
// own any more. The account is saved online, so this never touches
// the account or its online progress.
async function uninstallBlox() {
  if (downloading) {
    sendStatus(Object.assign(baseStatus(), {
      type: 'error',
      message: 'Wait for the download to finish before uninstalling Blox.',
      action: 'play',
      canPlay: !!installedPagePath()
    }));
    return;
  }
  const p = installedPagePath();
  if (!p) return; // nothing installed — the button is hidden anyway
  await closeGameWindow();
  const res = update.uninstallDownloadedPage(p);
  if (!res.ok) {
    // Delete failed: say so honestly and leave the installed state as-is.
    sendStatus(Object.assign(baseStatus(), {
      type: 'error',
      message: "Couldn't uninstall Blox — the downloaded file is still there. Try again.",
      action: 'play',
      canPlay: true
    }));
    return;
  }
  const freed = (res.freedBytes !== null && res.freedBytes !== undefined)
    ? update.formatBytes(res.freedBytes) : null;
  sendStatus(Object.assign(baseStatus(), {
    type: 'uninstalled',
    message: 'Blox uninstalled' + (freed ? ' — ' + freed + ' freed.' : '.'),
    action: 'download',
    canPlay: false,
    installed: false,
    installedVersion: null,
    installedSize: null
  }));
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
    update.fetchLiveVersion(SITE_URL),
    update.fetchDownloadSize(RAW_URL)
  ]);
  knownLive = results[0].status === 'fulfilled' ? results[0].value : null;
  knownSize = results[1].status === 'fulfilled' ? results[1].value : null;

  if (!knownLive) {
    // Offline or the site is down: play the downloaded copy, honestly.
    // With no copy at all there is nothing to play.
    sendStatus(Object.assign(baseStatus(), {
      type: 'offline',
      message: hadCopy
        ? "Couldn't check for updates — playing the downloaded version."
        : "Couldn't reach Blox and it isn't downloaded yet. Check your connection and try again.",
      action: hadCopy ? 'play' : 'none',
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

  // Newer live build: download it (UPDATE with progress).
  checking = false;
  await startDownload();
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
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(BLOXNITE_VERSION_URL, { redirect: 'follow', signal: controller.signal });
    if (!res.ok) return null;
    return update.parseBloxniteVersion(await res.text());
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Download Bloxnite (fresh install or update). Shared by the
// DOWNLOAD button and the auto-update path. Returns true on success.
// After the rename the sidecar version file is written, and when the
// version file carries a sha256 the downloaded bytes are verified
// against it BEFORE the sidecar is written — a mismatch deletes the
// download and reports failure honestly, so a bad download can never
// pose as the new version.
async function startBloxniteDownload() {
  if (bloxniteDownloading) return false;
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
    const stats = await update.downloadPage(BLOXNITE_RAW_URL, tmpPath, (percent, received, total) => {
      const sizeTxt = total ? ' · ' + update.formatBytes(received) + ' of ' + update.formatBytes(total) : '';
      sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
        type: 'downloading',
        message: verb + knownBloxniteLive.version + ' — ' + percent + '%' + sizeTxt,
        action: 'none',
        percent: percent,
        received: received,
        canPlay: false
      }));
    });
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
    return true;
  } catch (e) {
    try { fs.unlinkSync(userBloxnitePath() + '.tmp'); } catch (ignored) { /* no partial file */ }
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'error',
      message: hadCopy
        ? 'Download failed — playing the downloaded version.'
        : "Download failed and Bloxnite still isn't installed. Check your connection and try again.",
      action: hadCopy ? 'play' : 'download',
      canPlay: hadCopy
    }));
    return false;
  } finally {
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
    return;
  }
  const p = installedBloxnitePath();
  if (!p) return; // nothing installed — the button is hidden anyway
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
    return;
  }
  const freed = (res.freedBytes !== null && res.freedBytes !== undefined)
    ? update.formatBytes(res.freedBytes) : null;
  sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
    type: 'uninstalled',
    message: 'Bloxnite uninstalled' + (freed ? ' — ' + freed + ' freed.' : '.') + ' Your Bloxnite progress is saved on this computer, so it will still be there when you download it again.',
    action: 'download',
    canPlay: false,
    installed: false,
    installedVersion: null,
    installedSize: null
  }));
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

// ---- Uninstall ALL Blox apps (v2.5) ----
// The Blox-family registry: every game the launcher installs. The
// Blox card's Uninstall deletes ALL of them (Jeffery, Dec 5); each
// game's own Uninstall stays per-game. A future game joins the
// family by gaining one entry here — the list, the confirm dialog
// and the delete all follow automatically. The delete touches ONLY
// the downloaded game files: never the token (you stay signed in),
// never the Blox account (cloud), never Bloxnite's localStorage
// progress (app storage, not a downloaded file).
function installedFamilyGames() {
  const games = [];
  if (installedPagePath()) {
    games.push({ id: 'blox', name: 'Blox', size: installedSize() });
  }
  if (installedBloxnitePath()) {
    let size = installedBloxniteSize() || 0;
    try { size += fs.statSync(userBloxniteVersionPath()).size; } catch (e) { /* no sidecar */ }
    games.push({ id: 'bloxnite', name: 'Bloxnite', size: size });
  }
  return games;
}

// What the confirm dialog lists: exactly the installed family games
// + their sizes, before anything is deleted. Signed-in only — the
// Blox card (and its Uninstall) only exists while signed in.
function handleUninstallAllList() {
  if (!authState) return { ok: false, error: 'Sign in to Blox first.' };
  const games = installedFamilyGames();
  return { ok: true, games: games, totalSize: games.reduce((n, g) => n + (g.size || 0), 0) };
}

// Delete every installed Blox-family game. Refuses honestly while
// either game is downloading (nothing is deleted half-way), closes
// both game windows first, then reuses the per-game deletes — each
// sends its own status, so both cards land on NOT INSTALLED with
// Play disabled. `removed` lists only the games whose files are
// actually gone afterwards, so a half-failed delete is reported
// honestly. Re-downloading any of them afterwards works like a
// fresh install.
async function uninstallAllBloxApps() {
  if (!authState) return { ok: false, error: 'Sign in to Blox first.' };
  if (downloading || bloxniteDownloading) {
    sendStatus(Object.assign(baseStatus(), {
      type: 'error',
      message: 'Wait for the download to finish before uninstalling.',
      action: 'play',
      canPlay: !!installedPagePath()
    }));
    return { ok: false, error: 'Wait for the download to finish before uninstalling.' };
  }
  const games = installedFamilyGames();
  if (games.length === 0) return { ok: false, error: 'Nothing is installed.' };
  await closeGameWindow();
  await closeBloxniteWindow();
  const removed = [];
  if (games.some((g) => g.id === 'blox')) {
    await uninstallBlox();
    if (!installedPagePath()) removed.push('blox');
  }
  if (games.some((g) => g.id === 'bloxnite')) {
    await uninstallBloxnite();
    if (!installedBloxnitePath()) removed.push('bloxnite');
  }
  return { ok: true, removed: removed };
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
    // copy, honestly. With no copy at all there is nothing to play.
    sendBloxniteStatus(Object.assign(baseBloxniteStatus(), {
      type: 'offline',
      message: hadCopy
        ? "Couldn't check for Bloxnite updates — playing the downloaded version."
        : "Couldn't reach Bloxnite and it isn't downloaded yet. Check your connection and try again.",
      action: hadCopy ? 'play' : 'none',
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

  // Newer live build: download it (UPDATE with progress).
  bloxniteChecking = false;
  await startBloxniteDownload();
}

// Open the Bloxnite window: NO login gate, NO single sign-on —
// Bloxnite's progress is a localStorage profile, so there is no
// account to sign in. Live site first, downloaded copy as the
// offline fallback (same pattern as Blox). Its own window, so Blox
// and Bloxnite can be open at the same time.
function openBloxniteWindow() {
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
  win.webContents.setWindowOpenHandler(() => ({ action: 'allow' }));
  win.on('closed', () => { bloxniteWindow = null; maybeStartAutoRestart(); });
  let onFallback = false;
  win.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    const copy = installedBloxnitePath();
    if (!onFallback && isMainFrame && validatedURL && validatedURL.startsWith(BLOXNITE_SITE_URL) && copy) {
      onFallback = true;
      win.loadFile(copy);
    }
  });
  win.loadURL(BLOXNITE_SITE_URL);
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
  win.webContents.setWindowOpenHandler(() => ({ action: 'allow' }));
  win.on('closed', () => { gameWindow = null; clearSsoPayload(); maybeStartAutoRestart(); });
  return win;
}

async function openGameWindow() {
  if (!installedPagePath()) return; // PLAY stays disabled until downloaded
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
  let onFallback = false;
  win.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    const copy = installedPagePath();
    if (!onFallback && isMainFrame && validatedURL && validatedURL.startsWith(SITE_URL) && copy) {
      onFallback = true;
      win.loadFile(copy);
    }
  });
  win.webContents.on('did-finish-load', () => { clearSsoPayload(); });

  win.loadURL(SITE_URL);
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
async function getFreshIdToken() {
  const rec = auth.loadRefreshToken(app.getPath('userData'));
  if (!rec) return { idToken: null, error: 'Sign in again to change this — this sign-in has no saved sign-in to refresh.' };
  try {
    const ex = await auth.exchangeRefreshToken(rec.refreshToken);
    if (ex.refreshToken && ex.refreshToken !== rec.refreshToken) {
      auth.saveRefreshToken(app.getPath('userData'),
        Object.assign({}, rec, { refreshToken: ex.refreshToken, savedAt: Date.now() }));
    }
    return { idToken: ex.idToken, error: null };
  } catch (e) {
    if (e && e.code === 'revoked') {
      auth.clearRefreshToken(app.getPath('userData'));
      return { idToken: null, error: 'Your saved sign-in no longer works — sign out and sign in again, then try once more.' };
    }
    return { idToken: null, error: "Couldn't refresh your sign-in — check your connection and try again." };
  }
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
    photoURL: (live && live.photoURL) || (rec && rec.photoURL) || null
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
    return { ok: false, error: "Couldn't check whether that name is taken — check your connection and try again." };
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
  sendAuth();
  return {
    ok: true,
    email: upd.email,
    verificationSent: verificationSent,
    message: verificationSent
      ? 'Email changed — check your inbox to verify the new address.'
      : 'Email changed, but the verification email could not be sent — you can ask for a new one from inside Blox.'
  };
}

function createLauncherWindow() {
  const win = new BrowserWindow({
    width: 1020,
    height: 680,
    minWidth: 860,
    minHeight: 560,
    resizable: true,
    title: 'Blox Launcher',
    autoHideMenuBar: true,
    backgroundColor: '#0f141c',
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
    checkLauncherUpdate(true);
    // Bloxnite needs no login, so its update check runs on launch
    // either way — signed in or not — on its own channel.
    checkBloxniteUpdates();
    // Signed in already (session persisted): straight to the library.
    // Signed out: the login screen shows, and the Blox card stays
    // hidden until sign-in — but the Bloxnite card is visible, since
    // Bloxnite needs no account.
    if (authState) checkForUpdates();
  });
  win.on('closed', () => { launcherWindow = null; });
  return win;
}

// v2.4 self-update: no login gate — checking the launcher's own
// update needs no Blox account, and the check already ran on
// launch. Download/restart are the user's own launcher, not Blox.
ipcMain.on('launcher:check-update', () => { checkLauncherUpdate(); });
ipcMain.on('launcher:download-update', () => { downloadLauncherUpdate(); });
ipcMain.on('launcher:restart', () => { restartLauncher(); });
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
ipcMain.handle('launcher:update-state', () => launcherUpdateState);
ipcMain.on('launcher:full-download', () => {
  try { shell.openExternal(FULL_DOWNLOAD_URL); } catch (e) { /* no browser available */ }
});
// Login gate: PLAY / DOWNLOAD / Check / Uninstall refuse while signed
// out. Sign-in, Google sign-in, create-account and sign-out are the
// only auth paths, and they work from the login screen.
// Bloxnite has NO login gate (v2.5): its Play / Download / Check /
// Uninstall work signed out — its progress is a localStorage profile,
// not an account.
ipcMain.on('launcher:play', () => { if (requireSignedIn()) openGameWindow(); });
ipcMain.on('launcher:download', () => { if (requireSignedIn()) startDownload(); });
ipcMain.on('launcher:check', () => { if (requireSignedIn()) checkForUpdates(); });
ipcMain.handle('launcher:uninstall-all-list', () => handleUninstallAllList());
ipcMain.handle('launcher:uninstall-all', () => uninstallAllBloxApps());
ipcMain.on('launcher:play-bloxnite', () => { openBloxniteWindow(); });
ipcMain.on('launcher:download-bloxnite', () => { startBloxniteDownload(); });
ipcMain.on('launcher:check-bloxnite', () => { checkBloxniteUpdates(); });
ipcMain.on('launcher:uninstall-bloxnite', () => { uninstallBloxnite(); });
// Account Settings (v2.5): the linked account + real backend edits.
ipcMain.handle('launcher:account-profile', () => handleGetAccountProfile());
ipcMain.handle('launcher:update-username', (event, name) => withAuthFlow(() => handleUpdateUsername(event, name)));
ipcMain.handle('launcher:update-email', (event, email) => withAuthFlow(() => handleUpdateEmail(event, email)));
ipcMain.handle('launcher:sign-in', (event, creds) => withAuthFlow(() => handleSignIn(event, creds)));
ipcMain.on('launcher:sign-in-google', () => { openGoogleSignIn(); });
ipcMain.handle('launcher:create-account', (event, fields) => withAuthFlow(() => handleCreateAccount(event, fields)));
ipcMain.handle('launcher:sign-out', () => {
  authState = null;
  auth.clearSession(app.getPath('userData'));
  // v2.3: delete the saved refresh token too — otherwise Play after
  // sign-out would silently re-sign-in as the old account.
  auth.clearRefreshToken(app.getPath('userData'));
  clearSsoPayload();
  sendAuth();
  return { ok: true };
});
ipcMain.handle('launcher:auth-state', () => authState
  ? { signedIn: true, username: authState.username, email: authState.email }
  : { signedIn: false, username: null, email: null });
ipcMain.on('auth:google-done', (event, payload) => { withAuthFlow(() => handleGoogleDone(payload)); });
// v2.3 single sign-on: the game window's preload reads the one-time
// payload synchronously at document start (before any page script).
// event.returnValue is the ONLY way to answer a sendSync — the
// payload is main-process memory, never a file, never logged.
ipcMain.on('blox-sso:get', (event) => { event.returnValue = ssoPayload; });

app.whenReady().then(() => {
  // Stay signed in across restarts until Sign out.
  authState = auth.loadSession(app.getPath('userData'));
  createLauncherWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createLauncherWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
