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

// --- Single sign-on (v2.3): the Firebase refresh token ---
// The refresh token is the long-lived "remember me" credential: it
// survives restarts, and it is what lets the launcher sign the GAME
// window in at Play without asking for the password again. It lives
// ONLY in userData (blox-token.json, next to the session file),
// written via .tmp + rename like the session. It is NEVER sent to
// the launcher renderer, NEVER logged, NEVER put in the packaged
// app, the zip, or the repo. Sign-out deletes it with the session —
// otherwise Play after sign-out would silently re-sign-in.
// The securetoken endpoint is the SAME one the Firebase SDK itself
// uses when it refreshes a token (see the SDK's _performRefresh:
// POST /v1/token, grant_type=refresh_token, form-encoded).
const SECURETOKEN_BASE = process.env.BLOX_SECURETOKEN_URL || 'https://securetoken.googleapis.com';
const TOKEN_FILE = 'blox-token.json';
// Test-only override for the exchange timeout (never set in the
// shipped launcher — same pattern as BLOX_IDENTITY_URL).
const TOKEN_TIMEOUT_MS = (function () {
  const n = parseInt(process.env.BLOX_TOKEN_TIMEOUT_MS || '10000', 10);
  return (typeof n === 'number' && !isNaN(n) && n > 0) ? n : 10000;
})();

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
    idToken: body.idToken,
    // The REST reply also carries the long-lived refresh token
    // (returnSecureToken: true). v2.3 keeps it — it is what signs
    // the game window in at Play. The caller saves it in userData;
    // it is never sent to the renderer and never logged.
    refreshToken: typeof body.refreshToken === 'string' ? body.refreshToken : ''
  };
}

// The Identity Toolkit error codes for sign-UP, in the user's words.
// EMAIL_EXISTS is the common one: the email already has an account,
// so the fix is to sign in, not to create a second one.
function mapSignUpError(code) {
  if (code === 'EMAIL_EXISTS') return 'An account with this email already exists — sign in instead.';
  if (code === 'INVALID_EMAIL') return 'Enter a valid email address.';
  if (code === 'WEAK_PASSWORD') return 'Password needs at least 6 characters.';
  if (code === 'OPERATION_NOT_ALLOWED') return 'Email sign-up is turned off for Blox right now — try Google sign-in instead.';
  if (code === 'TOO_MANY_ATTEMPTS_TRY_LATER') return 'Too many tries — wait a bit and try again.';
  return "Couldn't create the account — check your connection and try again.";
}

// Create a Firebase Auth account (email/password) against the real
// Blox project, with the chosen username as the Firebase displayName
// so the launcher can show it immediately. Resolves { uid, email,
// displayName, idToken, refreshToken } or throws an Error with an
// honest message. This creates the AUTH account only — the Firestore
// profile doc is a separate step (createProfileDoc), so a failure
// there never pretends the account wasn't created.
async function signUpWithEmail(email, password, displayName) {
  let res;
  try {
    res = await timedFetch(IDENTITY_BASE + '/v1/accounts:signUp?key=' + API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: password, displayName: displayName, returnSecureToken: true })
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw timeoutError();
    throw new Error("Couldn't reach Blox to create the account — check your connection and try again.");
  }
  let body = null;
  try { body = await res.json(); } catch (e) { /* non-JSON error body */ }
  if (!res.ok) {
    const code = body && body.error && body.error.message;
    throw new Error(mapSignUpError(typeof code === 'string' ? code : ''));
  }
  if (!body || typeof body.localId !== 'string' || !body.localId || typeof body.idToken !== 'string' || !body.idToken) {
    throw new Error("Couldn't create the account — the reply from Blox was missing your account. Try again.");
  }
  return {
    uid: body.localId,
    email: typeof body.email === 'string' ? body.email : email,
    displayName: typeof body.displayName === 'string' ? body.displayName : (displayName || ''),
    idToken: body.idToken,
    refreshToken: typeof body.refreshToken === 'string' ? body.refreshToken : ''
  };
}

// Create the owner's Firestore profile doc for a brand-new account:
// ONLY username + email. Deliberately minimal — the Blox page's
// userFromProfile fills every default (avatar, coins, badges) from
// defaultLook when it first loads the doc, and the .52 starter-place
// rule hands a zero-place account its starter place on first site
// login, so the launcher must NOT fabricate avatar/place fields.
// The .87 rules allow exactly this: owner create, no coins field
// (coinsNonNegative passes when coins is absent). Throws an Error
// with an honest message on any refusal — the caller must say the
// Auth account already exists instead of pretending nothing happened.
async function createProfileDoc(uid, idToken, username, email) {
  if (!uid || !idToken) throw new Error('Sign in again to finish setting up your profile.');
  const url = FIRESTORE_BASE + '/v1/projects/' + PROJECT_ID + '/databases/(default)/documents/profiles?documentId=' + encodeURIComponent(uid);
  let res;
  try {
    res = await timedFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + idToken },
      body: JSON.stringify({ fields: { username: { stringValue: username }, email: { stringValue: email } } })
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw timeoutError();
    throw new Error("Couldn't reach Blox to save your profile — check your connection and try again.");
  }
  if (!res.ok) {
    let body = null;
    try { body = await res.json(); } catch (e) { /* non-JSON error body */ }
    const code = body && body.error && body.error.message;
    if (typeof code === 'string' && code.indexOf('PERMISSION_DENIED') !== -1) {
      throw new Error('Blox refused to save the profile — sign in on the Blox website and it will finish setting it up.');
    }
    throw new Error("Couldn't save your profile — check your connection and try again.");
  }
  return true;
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
// Returns { uid, email, displayName, idToken, refreshToken, photoURL,
// emailVerified, providerData, createdAt, lastLoginAt } or null when
// the value is missing, half-written, or has no usable uid/token.
// The extra fields (refreshToken onward) are what v2.3 single
// sign-on needs from a Google sign-in — they ride along for free
// here and change nothing for existing callers.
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
      idToken: idToken,
      refreshToken: (u.stsTokenManager && typeof u.stsTokenManager.refreshToken === 'string')
        ? u.stsTokenManager.refreshToken : null,
      photoURL: typeof u.photoURL === 'string' ? u.photoURL : null,
      emailVerified: u.emailVerified === true,
      providerData: Array.isArray(u.providerData) ? u.providerData : null,
      createdAt: typeof u.createdAt === 'string' ? u.createdAt : null,
      lastLoginAt: typeof u.lastLoginAt === 'string' ? u.lastLoginAt : null
    };
  } catch (e) {
    return null;
  }
}

// --- Single sign-on (v2.3): refresh-token storage ---
// The record is the refresh token plus the non-secret profile facts
// needed to rebuild the SDK's localStorage user JSON at Play
// (provider, names, timestamps). The password is never in it.
function tokenFilePath(userDataDir) {
  return path.join(userDataDir, TOKEN_FILE);
}

function saveRefreshToken(userDataDir, record) {
  const file = tokenFilePath(userDataDir);
  try {
    fs.mkdirSync(userDataDir, { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(record), 'utf8');
    try { fs.chmodSync(tmp, 0o600); } catch (e) { /* Windows: best effort */ }
    fs.renameSync(tmp, file);
    return true;
  } catch (e) {
    try { fs.unlinkSync(file + '.tmp'); } catch (ignored) { /* no partial file */ }
    return false;
  }
}

function loadRefreshToken(userDataDir) {
  try {
    const raw = fs.readFileSync(tokenFilePath(userDataDir), 'utf8');
    const r = JSON.parse(raw);
    if (!r || typeof r.refreshToken !== 'string' || !r.refreshToken) return null;
    if (typeof r.uid !== 'string' || !r.uid) return null;
    return {
      refreshToken: r.refreshToken,
      uid: r.uid,
      email: typeof r.email === 'string' ? r.email : '',
      displayName: typeof r.displayName === 'string' ? r.displayName : '',
      photoURL: typeof r.photoURL === 'string' ? r.photoURL : null,
      emailVerified: r.emailVerified === true,
      providerId: typeof r.providerId === 'string' && r.providerId ? r.providerId : 'password',
      providerData: Array.isArray(r.providerData) ? r.providerData : null,
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : null,
      lastLoginAt: typeof r.lastLoginAt === 'string' ? r.lastLoginAt : null,
      savedAt: typeof r.savedAt === 'number' ? r.savedAt : 0
    };
  } catch (e) {
    return null;
  }
}

function clearRefreshToken(userDataDir) {
  try { fs.unlinkSync(tokenFilePath(userDataDir)); } catch (e) { /* already gone */ }
  try { fs.unlinkSync(tokenFilePath(userDataDir) + '.tmp'); } catch (e) { /* no partial file */ }
}

// Exchange a refresh token for a fresh ID token (the same endpoint
// the Firebase SDK itself uses when it refreshes: POST
// securetoken.googleapis.com/v1/token, grant_type=refresh_token,
// form-encoded, 10 s timeout).
// Resolves { idToken, refreshToken, expiresIn, userId }. The reply
// may carry a ROTATED refresh token — the caller must persist it in
// place of the old one, or the next Play will use a dead token.
// Throws an Error with .code 'revoked' when the saved sign-in is
// dead (TOKEN_EXPIRED / INVALID_REFRESH_TOKEN / USER_DISABLED /
// INVALID_GRANT — only a fresh sign-in fixes it) or .code 'network'
// for timeouts, unreachable hosts and anything else.
async function exchangeRefreshToken(refreshToken) {
  let res;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TOKEN_TIMEOUT_MS);
    try {
      res = await fetch(SECURETOKEN_BASE + '/v1/token?key=' + API_KEY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(refreshToken),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (e) {
    const err = new Error("Couldn't refresh your sign-in — check your connection and try again.");
    err.code = 'network';
    throw err;
  }
  let body = null;
  try { body = await res.json(); } catch (e) { /* non-JSON error body */ }
  if (!res.ok) {
    const msg = body && body.error && body.error.message;
    const code = typeof msg === 'string' ? msg : '';
    const err = new Error('Sign-in refresh failed.');
    // These mean the saved sign-in is dead — a fresh sign-in is the
    // only fix. Anything else is treated as a transient failure.
    if (code === 'TOKEN_EXPIRED' || code === 'INVALID_REFRESH_TOKEN' || code === 'USER_DISABLED' || code === 'INVALID_GRANT') {
      err.code = 'revoked';
      err.message = 'Your saved sign-in no longer works — sign in again.';
    } else {
      err.code = 'network';
      err.message = "Couldn't refresh your sign-in — check your connection and try again.";
    }
    throw err;
  }
  if (!body || typeof body.access_token !== 'string' || !body.access_token) {
    const err = new Error("Couldn't refresh your sign-in — the reply was missing your sign-in. Try again.");
    err.code = 'network';
    throw err;
  }
  return {
    idToken: body.access_token,
    refreshToken: (typeof body.refresh_token === 'string' && body.refresh_token) ? body.refresh_token : refreshToken,
    expiresIn: parseInt(body.expires_in || '3600', 10) || 3600,
    userId: typeof body.user_id === 'string' ? body.user_id : ''
  };
}

// Build the exact localStorage JSON the Firebase JS SDK v10.12.2
// compat persists for a signed-in user — the value the game window's
// preload writes under firebase:authUser:<apiKey>:[DEFAULT] before
// the page's scripts run, so the page's SDK restores the session at
// init (its PersistenceUserManager checks every persistence store
// for the key, and the first store that has it wins).
// The SDK's UserImpl._fromJSON REQUIRES: uid (a non-empty string),
// stsTokenManager present, emailVerified + isAnonymous booleans.
// The optional string fields are string-or-undefined (the SDK
// converts nulls, so null is safe); expirationTime is a number of
// ms since the epoch and must be in the future, or the SDK treats
// the token as expired and tries to refresh it at once. providerData
// mirrors the SDK's own shape: { providerId, uid, displayName,
// email, phoneNumber, photoURL }.
// Throws when uid / accessToken / refreshToken are missing — a
// half-built user would be dropped silently by the SDK, so fail
// loudly here instead.
function buildAuthUserJSON(opts) {
  const o = opts || {};
  if (typeof o.uid !== 'string' || !o.uid) throw new Error('Cannot build a Blox sign-in: no account id.');
  if (typeof o.accessToken !== 'string' || !o.accessToken) throw new Error('Cannot build a Blox sign-in: no fresh sign-in token.');
  if (typeof o.refreshToken !== 'string' || !o.refreshToken) throw new Error('Cannot build a Blox sign-in: no saved sign-in to keep.');
  const now = Date.now();
  const expiresInSec = (typeof o.expiresInSec === 'number' && o.expiresInSec > 0) ? o.expiresInSec : 3600;
  const providerId = (typeof o.providerId === 'string' && o.providerId) ? o.providerId : 'password';
  let providerData = (Array.isArray(o.providerData) && o.providerData.length > 0) ? o.providerData : null;
  if (!providerData) {
    providerData = [{
      providerId: providerId,
      uid: (typeof o.email === 'string' && o.email) ? o.email : o.uid,
      displayName: (typeof o.displayName === 'string') ? o.displayName : null,
      email: (typeof o.email === 'string') ? o.email : null,
      phoneNumber: null,
      photoURL: (typeof o.photoURL === 'string') ? o.photoURL : null
    }];
  }
  const user = {
    uid: o.uid,
    email: (typeof o.email === 'string') ? o.email : null,
    emailVerified: o.emailVerified === true,
    displayName: (typeof o.displayName === 'string') ? o.displayName : null,
    photoURL: (typeof o.photoURL === 'string') ? o.photoURL : null,
    phoneNumber: null,
    isAnonymous: false,
    providerData: providerData,
    stsTokenManager: {
      apiKey: API_KEY,
      refreshToken: o.refreshToken,
      accessToken: o.accessToken,
      expirationTime: now + expiresInSec * 1000
    },
    createdAt: (typeof o.createdAt === 'string') ? o.createdAt : undefined,
    lastLoginAt: (typeof o.lastLoginAt === 'string') ? o.lastLoginAt : undefined,
    apiKey: API_KEY,
    appName: '[DEFAULT]'
  };
  return JSON.stringify(user);
}

// --- Account Settings (v2.5): edit username + email against the real backend ---
//
// USERNAME — how Blox enforces uniqueness (checked Dec 5 against the
// .87 page source + the published .87 Firestore rules):
//   * There is NO server-side uniqueness. No `usernames/` claim
//     collection exists, no rules check covers it, and the page has
//     no changeUsername function at all.
//   * The page enforces it client-side at sign-up only:
//     `usernameTaken(name)` = a `profiles` query
//     `where("username", "==", name).limit(1)`, and `uniqueUsername`
//     appends a number when taken. The launcher follows EXACTLY that
//     same pattern — query first, refuse when taken, offer a numbered
//     suggestion — and says so honestly: two people claiming the same
//     name at the same instant could still collide, exactly as on
//     the Blox website. The Firestore rules DO allow the write: an
//     owner may update profiles/{uid} (admin fields — banned,
//     verified87, … — are the only locked ones; `username` is not
//     among them), so a PATCH with updateMask=username is accepted.
//   * Cleaning mirrors the page: strip anything but [a-zA-Z0-9_ ],
//     trim, max 16 chars, min 3. The page pads short generated names
//     with "_blox"; an explicit rename REFUSES a short name instead
//     of silently changing what he typed.
function validateUsername(name) {
  if (typeof name !== 'string') return { ok: false, error: 'Enter a username.' };
  const cleaned = name.replace(/[^a-zA-Z0-9_ ]/g, '').trim().slice(0, 16);
  if (!cleaned) return { ok: false, error: 'Usernames can only use letters, numbers, spaces and underscores.' };
  if (cleaned.length < 3) return { ok: false, error: 'Usernames need at least 3 characters.' };
  return { ok: true, name: cleaned };
}

// The same availability query the Blox page uses at sign-up.
// Returns true (taken) / false (free) / null (couldn't check — the
// caller must refuse to proceed rather than guess). Profiles are
// publicly readable (rules: allow read: if true), so no token is
// strictly needed; one is sent when available.
async function isUsernameTaken(name, idToken) {
  const url = FIRESTORE_BASE + '/v1/projects/' + PROJECT_ID + '/databases/(default)/documents:runQuery';
  const headers = { 'Content-Type': 'application/json' };
  if (idToken) headers['Authorization'] = 'Bearer ' + idToken;
  let res;
  try {
    res = await timedFetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'profiles' }],
          where: { fieldFilter: { field: { fieldPath: 'username' }, op: 'EQUAL', value: { stringValue: name } } },
          limit: 1
        }
      })
    });
  } catch (e) {
    return null;
  }
  if (!res.ok) return null;
  let body = null;
  try { body = await res.json(); } catch (e) { return null; }
  const rows = Array.isArray(body) ? body : [body];
  for (const row of rows) {
    if (row && typeof row === 'object' && row.document) return true;
  }
  return false;
}

// First free numbered variant of a taken name ("BLOX_2", "BLOX_3",
// …), mirroring the page's uniqueUsername numbering. Returns null
// when none of the first 5 is free or the check itself fails.
async function suggestUsername(base, idToken) {
  for (let n = 2; n <= 6; n++) {
    const candidate = (base + '_' + n).slice(0, 16);
    const taken = await isUsernameTaken(candidate, idToken);
    if (taken === false) return candidate;
    if (taken === null) return null;
  }
  return null;
}

// Write the new username into the owner's own Firestore profile.
// PATCH with updateMask=username touches ONLY that field — coins and
// the admin-locked fields are never in the write, so the .87 rules
// (owner update + coinsNonNegative + adminFieldsUnchanged) accept it.
// Throws an Error with an honest message on any refusal.
async function updateProfileUsername(uid, idToken, newName) {
  if (!uid || !idToken) throw new Error('Sign in again to change your username.');
  const url = FIRESTORE_BASE + '/v1/projects/' + PROJECT_ID + '/databases/(default)/documents/profiles/' +
    encodeURIComponent(uid) + '?updateMask.fieldPaths=username';
  let res;
  try {
    res = await timedFetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + idToken },
      body: JSON.stringify({ fields: { username: { stringValue: newName } } })
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw timeoutError();
    throw new Error("Couldn't reach Blox to change your username — check your connection and try again.");
  }
  if (!res.ok) {
    let body = null;
    try { body = await res.json(); } catch (e) { /* non-JSON error body */ }
    const code = body && body.error && body.error.message;
    if (typeof code === 'string' && code.indexOf('PERMISSION_DENIED') !== -1) {
      throw new Error('Blox refused the username change — sign out and sign in again, then try once more.');
    }
    throw new Error("Couldn't change your username — check your connection and try again.");
  }
  return true;
}

// --- Email change (v2.5) ---
// Firebase Auth REST `accounts:update` with the fresh ID token.
// Changing an email is a SENSITIVE operation: Firebase requires a
// RECENT login. When the session is too old it answers
// CREDENTIAL_TOO_OLD_LOGIN_AGAIN — the caller must prompt a fresh
// sign-in, never fail silently and never pretend the change worked.
// The reply carries ROTATED tokens (returnSecureToken: true) — the
// caller must persist the new refresh token, or the next Play would
// use a dead one. The verification email is sent separately
// (sendOobCode VERIFY_EMAIL); if that send fails, the email is still
// changed — the caller reports the warning honestly instead of
// rolling anything back.
function mapUpdateEmailError(code) {
  if (code === 'CREDENTIAL_TOO_OLD_LOGIN_AGAIN') return 'needs-reauth';
  if (code === 'EMAIL_EXISTS') return 'email-exists';
  if (code === 'INVALID_EMAIL') return 'invalid';
  if (code === 'USER_DISABLED') return 'disabled';
  return 'other';
}

async function updateEmail(idToken, newEmail) {
  if (!idToken) {
    const err = new Error('Sign in again to change your email.');
    err.code = 'needs-reauth';
    throw err;
  }
  let res;
  try {
    res = await timedFetch(IDENTITY_BASE + '/v1/accounts:update?key=' + API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: idToken, email: newEmail, returnSecureToken: true })
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw timeoutError();
    throw new Error("Couldn't reach Blox to change your email — check your connection and try again.");
  }
  let body = null;
  try { body = await res.json(); } catch (e) { /* non-JSON error body */ }
  if (!res.ok) {
    const code = body && body.error && body.error.message;
    const kind = mapUpdateEmailError(typeof code === 'string' ? code : '');
    const err = new Error('Email change failed.');
    err.code = kind;
    if (kind === 'needs-reauth') err.message = 'For security, sign in again to change your email — your sign-in is too old for this change.';
    else if (kind === 'email-exists') err.message = 'That email is already used by another account.';
    else if (kind === 'invalid') err.message = 'Enter a valid email address.';
    else if (kind === 'disabled') err.message = 'This account is disabled.';
    else err.message = "Couldn't change your email — check your connection and try again.";
    throw err;
  }
  return {
    email: typeof body.email === 'string' ? body.email : newEmail,
    idToken: typeof body.idToken === 'string' ? body.idToken : idToken,
    refreshToken: typeof body.refreshToken === 'string' ? body.refreshToken : null
  };
}

// Send the verification email for the (just-changed) address.
// Returns true on success, false on any failure — the email change
// itself is NOT undone when this fails; the caller says so.
async function sendEmailVerification(idToken) {
  if (!idToken) return false;
  try {
    const res = await timedFetch(IDENTITY_BASE + '/v1/accounts:sendOobCode?key=' + API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestType: 'VERIFY_EMAIL', idToken: idToken })
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

// The live Auth user record (email, verified?, photoURL,
// displayName) for the Account screen. Returns null when it can't
// be read — the caller falls back to the saved session + token
// record, which is still the linked account, just possibly stale.
async function lookupAccount(idToken) {
  if (!idToken) return null;
  let res;
  try {
    res = await timedFetch(IDENTITY_BASE + '/v1/accounts:lookup?key=' + API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: idToken })
    });
  } catch (e) {
    return null;
  }
  if (!res.ok) return null;
  let body = null;
  try { body = await res.json(); } catch (e) { return null; }
  const users = body && body.users;
  const u = Array.isArray(users) && users.length ? users[0] : null;
  if (!u || typeof u.localId !== 'string' || !u.localId) return null;
  return {
    uid: u.localId,
    email: typeof u.email === 'string' ? u.email : '',
    emailVerified: u.emailVerified === true,
    photoURL: typeof u.photoUrl === 'string' ? u.photoUrl : null,
    displayName: typeof u.displayName === 'string' ? u.displayName : ''
  };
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
  TOKEN_FILE: TOKEN_FILE,
  signInWithEmail: signInWithEmail,
  signUpWithEmail: signUpWithEmail,
  createProfileDoc: createProfileDoc,
  fetchProfileUsername: fetchProfileUsername,
  resolveUsername: resolveUsername,
  parseStoredAuthUser: parseStoredAuthUser,
  sessionFilePath: sessionFilePath,
  saveSession: saveSession,
  loadSession: loadSession,
  clearSession: clearSession,
  tokenFilePath: tokenFilePath,
  saveRefreshToken: saveRefreshToken,
  loadRefreshToken: loadRefreshToken,
  clearRefreshToken: clearRefreshToken,
  exchangeRefreshToken: exchangeRefreshToken,
  buildAuthUserJSON: buildAuthUserJSON,
  validateUsername: validateUsername,
  isUsernameTaken: isUsernameTaken,
  suggestUsername: suggestUsername,
  updateProfileUsername: updateProfileUsername,
  updateEmail: updateEmail,
  sendEmailVerification: sendEmailVerification,
  lookupAccount: lookupAccount
};
