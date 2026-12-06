// Preload for the Google sign-in window (v2.2). The window loads the
// live Blox site (github.io — an authorized Firebase domain), so the
// site's own "Sign in with Google" works there exactly as on the web.
// This preload only WATCHES the site's Firebase session: the Firebase
// JS SDK (v10, same as the Blox page) persists the signed-in user in
// localStorage under firebase:authUser:<apiKey>:[DEFAULT]. The moment
// that key appears with a uid, the user has signed in on the site, and
// the uid + Firebase ID token go to the main process — which reads the
// Blox username from profiles/{uid} and signs the LAUNCHER in.
// v2.3: it ALSO sends the refresh token (stsTokenManager.refreshToken
// in the same stored JSON) plus the profile facts single sign-on
// needs (providerData, createdAt, lastLoginAt, photoURL,
// emailVerified). The refresh token is what lets a later Play open
// Blox already signed in — it goes to the main process ONLY, is
// stored in userData next to the session, and is never sent to the
// launcher renderer. The preload never touches the page, never types
// anything, never reads any password — it only reads that one
// localStorage key, and it sends exactly once. If the user closes
// the window without signing in, nothing is sent and the launcher
// stays on its login screen.
// (Self-contained by design: a sandboxed preload cannot require()
// relative files, so the key + the parsing live here; auth.js holds
// the canonical copies for the main process.)
const { ipcRenderer } = require('electron');

// Same public config as the Blox page — identifies the project only.
const API_KEY = 'AIzaSyDW9ldFmSiKIUZBcLt_BX79cXw9KwrkpgM';
const AUTH_USER_KEY = 'firebase:authUser:' + API_KEY + ':[DEFAULT]';

let sent = false;
function check() {
  if (sent) return;
  try {
    const raw = window.localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return;
    const u = JSON.parse(raw);
    if (!u || typeof u.uid !== 'string' || !u.uid) return;
    const idToken = u.stsTokenManager && u.stsTokenManager.accessToken;
    if (typeof idToken !== 'string' || !idToken) return;
    sent = true;
    ipcRenderer.send('auth:google-done', {
      uid: u.uid,
      email: typeof u.email === 'string' ? u.email : null,
      displayName: typeof u.displayName === 'string' ? u.displayName : null,
      idToken: idToken,
      // v2.3 single sign-on: the refresh token + the profile facts
      // needed to rebuild this session at Play. (Absent values are
      // sent as null — the main process treats a missing refresh
      // token as "no SSO for this sign-in", never as an error.)
      refreshToken: (u.stsTokenManager && typeof u.stsTokenManager.refreshToken === 'string')
        ? u.stsTokenManager.refreshToken : null,
      photoURL: typeof u.photoURL === 'string' ? u.photoURL : null,
      emailVerified: u.emailVerified === true,
      providerData: Array.isArray(u.providerData) ? u.providerData : null,
      createdAt: typeof u.createdAt === 'string' ? u.createdAt : null,
      lastLoginAt: typeof u.lastLoginAt === 'string' ? u.lastLoginAt : null
    });
  } catch (e) {
    // Not signed in yet, or a half-written value — keep polling.
  }
}
setInterval(check, 500);
check();
