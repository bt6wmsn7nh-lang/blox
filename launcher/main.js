// Blox Launcher — v2.2 (Epic-style, Blox only, login-gated)
// Blox is NOT bundled: on first open it shows as not installed and the
// user downloads it (real size from the live Content-Length). After the
// download, PLAY opens the game (live site first, the downloaded copy
// as the offline fallback). On every launch the launcher checks the
// live version and offers an UPDATE when there is a newer one.
// UNINSTALL (v2.1): when Blox is installed there is an Uninstall
// button; it asks first, closes the game window if it is open, then
// deletes ONLY the downloaded copy in userData and frees the space —
// the Blox account is saved online, so uninstalling never deletes the
// account or its online progress. After uninstall the launcher is back
// to NOT INSTALLED and re-downloading works like a fresh install.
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
// in userData until Sign out. The game window keeps its own sign-in
// session as before: the launcher window (file://) and the game window
// (github.io) are different origins and do not share auth state, so a
// launcher login does NOT sign the game window in by itself.
// Downloaded copies live in userData (never resources/app) and are
// written via .tmp + rename, so a failed download can't corrupt the
// good copy. The launcher window stays open behind the game window,
// so closing the game returns to the launcher.
// BLOX_SITE_URL / BLOX_RAW_URL / BLOX_IDENTITY_URL / BLOX_FIRESTORE_URL
// are only overrides for local testing — they are never set in the
// shipped launcher.
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const update = require('./update');
const auth = require('./auth');

const SITE_URL = process.env.BLOX_SITE_URL || 'https://bt6wmsn7nh-lang.github.io/blox/';
const RAW_URL = process.env.BLOX_RAW_URL || 'https://raw.githubusercontent.com/bt6wmsn7nh-lang/blox/main/index.html';

let launcherWindow = null;
let gameWindow = null;
let authWindow = null;
let checking = false;
let downloading = false;
let knownLive = null;   // last live version seen (string or null)
let knownSize = null;   // last live download size in bytes (number or null)
let authState = null;   // { uid, username, email, signedInAt } or null — the launcher session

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
    sendAuth();
    checkForUpdates();
    return { ok: true, username: username };
  } catch (e) {
    return { ok: false, error: (e && e.message) || "Couldn't sign in — check your connection and try again." };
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
  // The site's Google sign-in opens a popup (the Firebase auth
  // handler) — allow it, same as the game window. The popup is the
  // Google/OAuth flow itself, not a new Blox window.
  win.webContents.setWindowOpenHandler(() => ({ action: 'allow' }));
  win.loadURL(SITE_URL);
  win.on('closed', () => { authWindow = null; });
}

// The site's session appeared in the auth window: finish the launcher
// sign-in from it. The ID token is used once, here, to read the Blox
// username — it is never stored. If the profile read fails, the
// displayName fallback still signs the user in.
async function handleGoogleDone(payload) {
  if (authState) {
    if (authWindow && !authWindow.isDestroyed()) authWindow.close();
    return;
  }
  const parsed = payload && typeof payload.uid === 'string' && payload.uid
    && typeof payload.idToken === 'string' && payload.idToken
    ? { uid: payload.uid, email: payload.email || null, displayName: payload.displayName || null, idToken: payload.idToken }
    : null;
  if (!parsed) return; // not a usable sign-in — keep waiting
  const profileName = await auth.fetchProfileUsername(parsed.uid, parsed.idToken);
  const username = auth.resolveUsername(profileName, parsed.displayName, parsed.email);
  authState = { uid: parsed.uid, username: username, email: parsed.email || '', signedInAt: Date.now() };
  auth.saveSession(app.getPath('userData'), authState);
  if (authWindow && !authWindow.isDestroyed()) authWindow.close();
  sendAuth();
  checkForUpdates();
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

// Uninstall Blox (v2.1): deletes ONLY the downloaded copy in userData
// — never anything outside the launcher's own userData folder — and
// returns the launcher to NOT INSTALLED. The account is saved online,
// so this never touches the account or its online progress.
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
  win.on('closed', () => { gameWindow = null; });
  return win;
}

function openGameWindow() {
  if (!installedPagePath()) return; // PLAY stays disabled until downloaded
  const win = createGameWindow();
  if (!win) return; // already open — focused instead

  // Same fallback as the PC app: live site first, downloaded page if
  // the site can't be reached (only when a copy exists).
  let onFallback = false;
  win.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    const copy = installedPagePath();
    if (!onFallback && isMainFrame && validatedURL && validatedURL.startsWith(SITE_URL) && copy) {
      onFallback = true;
      win.loadFile(copy);
    }
  });

  win.loadURL(SITE_URL);
}

// "Create a Blox account" (v2.2): opens the live Blox site in a
// window — the site's own sign-up, with its username choice and its
// profile creation, so the launcher never duplicates that logic.
// No downloaded copy is needed for this (it is just the website).
// After creating the account there, the user signs in to the launcher
// with email/password or Google.
function openSiteWindow() {
  const win = createGameWindow();
  if (!win) return; // already open — focused instead
  win.loadURL(SITE_URL);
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
    // Signed in already (session persisted): straight to the library.
    // Signed out: the login screen shows, and nothing else runs until
    // the user signs in — no update check, no download, no library.
    if (authState) checkForUpdates();
  });
  win.on('closed', () => { launcherWindow = null; });
  return win;
}

// Login gate: PLAY / DOWNLOAD / Check / Uninstall refuse while signed
// out. Sign-in, Google sign-in, create-account and sign-out are the
// only auth paths, and they work from the login screen.
ipcMain.on('launcher:play', () => { if (requireSignedIn()) openGameWindow(); });
ipcMain.on('launcher:download', () => { if (requireSignedIn()) startDownload(); });
ipcMain.on('launcher:check', () => { if (requireSignedIn()) checkForUpdates(); });
ipcMain.on('launcher:uninstall', () => { if (requireSignedIn()) uninstallBlox(); });
ipcMain.handle('launcher:sign-in', (event, creds) => handleSignIn(event, creds));
ipcMain.on('launcher:sign-in-google', () => { openGoogleSignIn(); });
ipcMain.on('launcher:create-account', () => { openSiteWindow(); });
ipcMain.handle('launcher:sign-out', () => {
  authState = null;
  auth.clearSession(app.getPath('userData'));
  sendAuth();
  return { ok: true };
});
ipcMain.handle('launcher:auth-state', () => authState
  ? { signedIn: true, username: authState.username, email: authState.email }
  : { signedIn: false, username: null, email: null });
ipcMain.on('auth:google-done', (event, payload) => { handleGoogleDone(payload); });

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
