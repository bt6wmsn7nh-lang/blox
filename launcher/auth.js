// Blox Launcher auth (v2.2) — pure logic, no Electron imports, so it
// can be tested in plain Node. Talks to the SAME Firebase project as
// the Blox page (blox-b273c) over the public Firebase REST APIs:
//   * Identity Toolkit for email/password sign-in
//   * Firestore REST for the profiles/{uid} username
// No Firebase npm dependency — plain fetch, so the packaged app stays
// lean and the logic is stub-testable via env overrides.
// BLOX_IDENTITY_URL / BLOX_FIRESTORE_URL are only overrides for local
// testing — they are never set in the shipped launcher.
//
// The username is ALWAYS the user's Blox username: the profiles/{uid}
// document's `username` field (the same doc the Blox page reads),
// falling back to the Firebase displayName. There is no separate
// "launcher username" — the launcher shows the Blox one.
//
// The launcher session is the verified identity (uid + username +
// email) saved as JSON in userData until Sign out. It is NOT a live
// Firebase session: the ID token is used once, at sign-in, to read the
// profile, and is never stored (it expires after an hour anyway). The
// game window keeps its own sign-in session as before — the launcher
// window (file://) and the game window (github.io) are different
// origins and do not share auth state.
const fs = require('fs');
const path = require('path');

// Same public config as the Blox page (firebaseConfig in the page
// source). The API key is public by design — it identifies the
// project; it is not a secret and it cannot sign anyone in alone.
const API_KEY = 'AIzaSyDW9ldFmSiKIUZBcLt_BX79cXw9KwrkpgM';
const PROJECT_ID = 'blox-b273c';
const IDENTITY_BASE = process.env.BLOX_IDENTITY_URL || 'https://identitytoolkit.googleapis.com';
const FIRESTORE_BASE = process.env.BLOX_FIRESTORE_URL || 'https://firestore.googleapis.com';
// The Firebase JS SDK (v10, same as the Blox page) persists the
// signed-in user in localStorage under this key. The Google auth
// window watches for it — the key appears the moment the site's own
// sign-in completes.
const AUTH_USER_KEY = 'firebase:authUser:' + API_KEY + ':[DEFAULT]';
const SESSION_FILE = 'blox-session.json';
const AUTH_TIMEOUT_MS = 15000;

function timedFetch(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS);
  const opts = Object.assign({}, options || {}, { signal: controller.signal });
  return fetch(url, opts).finally(() => clearTimeout(timer));
}

function timeoutError() {
  return new Error('That took too long — check your connection and try again.');
}

// The Identity Toolkit error codes, in the user's words. A wrong
// password or an unknown email both say the same honest thing — the
// same as the Blox page's own login ("Email or password doesn't
// match."). Firebase deliberately does not say which half was wrong.
function mapSignInError(code) {
  if (code === 'INVALID_LOGIN_CREDENTIALS' || code === 'EMAIL_NOT_FOUND' || code === 'INVALID_PASSWORD') {
    return "Email or password doesn't match. New here? Create a Blox account.";
  }
  if (code === 'INVALID_EMAIL') return 'Enter a valid email address.';
  if (code === 'USER_DISABLED') return 'This account is disabled.';
  if (code === 'TOO_MANY_ATTEMPTS_TRY_LATER') return 'Too many tries — wait a bit and try again.';
  return "Couldn't sign in — check your connection and try again.";
}

// Email/password sign-in against the real Blox Firebase project.
// Resolves { uid, email, displayName, idToken } or throws an Error
// with an honest message. A wrong password errors immediately (the
// REST call answers at once) — there is no silent hang.
async function signInWithEmail(email, password) {
  let res;
  try {
    res = await timedFetch(IDENTITY_BASE + '/v1/accounts:signInWithPassword?key=' + API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: password, returnSecureToken: true })
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw timeoutError();
    throw new Error("Couldn't reach Blox to sign in — check your connection and try again.");
  }
  let body = null;
  try { body = await res.json(); } catch (e) { /* non-JSON error body */ }
  if (!res.ok) {
    const code = body && body.error && body.error.message;
    throw new Error(mapSignInError(typeof code === 'string' ? code : ''));
  }
  if (!body || typeof body.localId !== 'string' || !body.localId || typeof body.idToken !== 'string' || !body.idToken) {
    throw new Error("Couldn't sign in — the reply from Blox was missing your account. Try again.");
  }
  return {
    uid: body.localId,
    email: typeof body.email === 'string' ? body.email : email,
    displayName: typeof body.displayName === 'string' ? body.displayName : '',
    idToken: body.idToken
  };
}

// The Blox username from the user's Firestore profile doc. Returns
// the username string, or null when there is no profile yet (a
// brand-new account whose profile the site hasn't created), the read
// is refused, or the network fails. Null is never an error here —
// the caller falls back to the Firebase displayName.
async function fetchProfileUsername(uid, idToken) {
  if (!uid) return null;
  const url = FIRESTORE_BASE + '/v1/projects/' + PROJECT_ID + '/databases/(default)/documents/profiles/' + encodeURIComponent(uid);
  try {
    const headers = {};
    if (idToken) headers['Authorization'] = 'Bearer ' + idToken;
    const res = await timedFetch(url, { method: 'GET', headers: headers });
    if (!res.ok) return null;
    const body = await res.json();
    const fields = body && body.fields;
    const nameField = fields && fields.username;
    const name = nameField && nameField.stringValue;
    return (typeof name === 'string' && name.trim().length > 0) ? name.trim() : null;
  } catch (e) {
    return null;
  }
}

// The name the launcher shows, in priority order: the Blox profile
// username, then the Firebase displayName, then the email address
// (so the top bar never shows blank — an account always has an email).
function resolveUsername(profileUsername, displayName, email) {
  if (typeof profileUsername === 'string' && profileUsername.trim().length > 0) return profileUsername.trim();
  if (typeof displayName === 'string' && displayName.trim().length > 0) return displayName.trim();
  if (typeof email === 'string' && email.trim().length > 0) return email.trim();
  return 'Blox player';
}

// Parse the JSON the Firebase JS SDK stores in localStorage for the
// signed-in user (the shape the Google auth window's preload reads).
// Returns { uid, email, displayName, idToken } or null when the value
// is missing, half-written, or has no usable uid/token.
function parseStoredAuthUser(raw) {
  try {
    if (!raw || typeof raw !== 'string') return null;
    const u = JSON.parse(raw);
    if (!u || typeof u.uid !== 'string' || !u.uid) return null;
    const idToken = u.stsTokenManager && u.stsTokenManager.accessToken;
    if (typeof idToken !== 'string' || !idToken) return null;
    return {
      uid: u.uid,
      email: typeof u.email === 'string' ? u.email : null,
      displayName: typeof u.displayName === 'string' ? u.displayName : null,
      idToken: idToken
    };
  } catch (e) {
    return null;
  }
}

// --- Launcher session: the verified identity, saved in userData ---
// Written via .tmp + rename (same pattern as the downloaded page),
// so a crash mid-write never leaves a half-written session behind.
function sessionFilePath(userDataDir) {
  return path.join(userDataDir, SESSION_FILE);
}

function saveSession(userDataDir, session) {
  const file = sessionFilePath(userDataDir);
  try {
    fs.mkdirSync(userDataDir, { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(session), 'utf8');
    fs.renameSync(tmp, file);
    return true;
  } catch (e) {
    try { fs.unlinkSync(file + '.tmp'); } catch (ignored) { /* no partial file */ }
    return false;
  }
}

function loadSession(userDataDir) {
  try {
    const raw = fs.readFileSync(sessionFilePath(userDataDir), 'utf8');
    const s = JSON.parse(raw);
    if (!s || typeof s.uid !== 'string' || !s.uid) return null;
    if (typeof s.username !== 'string' || !s.username) return null;
    return {
      uid: s.uid,
      username: s.username,
      email: typeof s.email === 'string' ? s.email : '',
      signedInAt: typeof s.signedInAt === 'number' ? s.signedInAt : 0
    };
  } catch (e) {
    return null;
  }
}

function clearSession(userDataDir) {
  try { fs.unlinkSync(sessionFilePath(userDataDir)); } catch (e) { /* already gone */ }
  try { fs.unlinkSync(sessionFilePath(userDataDir) + '.tmp'); } catch (e) { /* no partial file */ }
}

module.exports = {
  API_KEY: API_KEY,
  PROJECT_ID: PROJECT_ID,
  AUTH_USER_KEY: AUTH_USER_KEY,
  SESSION_FILE: SESSION_FILE,
  signInWithEmail: signInWithEmail,
  fetchProfileUsername: fetchProfileUsername,
  resolveUsername: resolveUsername,
  parseStoredAuthUser: parseStoredAuthUser,
  sessionFilePath: sessionFilePath,
  saveSession: saveSession,
  loadSession: loadSession,
  clearSession: clearSession
};
