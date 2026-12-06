// Runs before the Blox page loads in the game window. Tells the page
// it is running inside a Blox desktop app, so the page can hide things
// that only make sense on the website (e.g. the "Download PC App"
// button in the header). Same as the PC app's preload.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('BLOX_IS_APP', true);

// v2.3 — single sign-on: log in once in the launcher, and Blox
// opens already logged in as that account when Play is pressed.
// How it works: before loading the site, the main process exchanges
// the saved Firebase refresh token for a fresh ID token and builds
// the exact localStorage JSON the Firebase JS SDK v10.12.2 compat
// persists for a signed-in user. That JSON is handed to THIS preload
// (in-memory only, one-time, never a file) via a synchronous IPC
// call — the preload runs BEFORE any page script, so writing the key
// here means the page's SDK init finds the user and restores the
// session (its PersistenceUserManager checks every persistence store
// for the key, and the first store that has it wins).
// The write rule, so a live session is never clobbered:
//   - no stored session, or a DIFFERENT account stored → write the
//     launcher account in (the launcher account wins; the launcher
//     status line says "Signed in as ..." so it is never silent).
//   - the SAME account already stored → do NOT write: the SDK may
//     have refreshed its tokens since Play, and its copy is fresher
//     than the one-time payload.
// After the first load the main process clears the one-time payload,
// so a later reload or navigation never re-writes anything — the SDK
// owns the key from then on, including signing OUT inside Blox (the
// preload will not resurrect a signed-out session).
// When there is no payload (signed-out Play, no-token session, a
// failed exchange, or a window that was already open), nothing is
// written and the page loads exactly as it did in v2.2.
try {
  const sso = ipcRenderer.sendSync('blox-sso:get');
  if (sso && typeof sso === 'string') {
    // Same public config as the Blox page — identifies the project only.
    const AUTH_USER_KEY = 'firebase:authUser:AIzaSyDW9ldFmSiKIUZBcLt_BX79cXw9KwrkpgM:[DEFAULT]';
    let incoming = null;
    try { incoming = JSON.parse(sso); } catch (e) { incoming = null; }
    if (incoming && typeof incoming.uid === 'string' && incoming.uid) {
      let existingUid = null;
      try {
        const raw = window.localStorage.getItem(AUTH_USER_KEY);
        if (raw) existingUid = JSON.parse(raw).uid || null;
      } catch (e) { existingUid = null; }
      if (!existingUid || existingUid !== incoming.uid) {
        window.localStorage.setItem(AUTH_USER_KEY, sso);
      }
    }
  }
} catch (e) {
  // SSO is best-effort — a missing payload, a half-written value or
  // a blocked IPC channel just means the page loads signed out.
}
