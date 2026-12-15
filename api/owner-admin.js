"use strict";

/**
 * Blox owner-admin backend — a single Vercel serverless function.
 *
 * What this is: the server side of the owner-only Admin Menu for Jeffery's
 * own Blox platform (Firebase project "blox-b273c"). A web page can never
 * safely hold a Firebase service-account key, so the account actions
 * that need admin rights (set a password, disable/enable, delete a login,
 * and login-as) happen here instead, on Vercel's server.
 *
 * How it stays safe:
 *   1. The service-account key exists ONLY in the Vercel environment
 *      variable BLOX_SERVICE_ACCOUNT_JSON. It is never in this file, never
 *      sent to a browser, never logged, and never put in a response.
 *   2. Every caller must send a real Firebase ID token. The token's RS256
 *      signature is verified here against Google's published securetoken
 *      certificates, and its expiry, audience and issuer are checked.
 *      Nothing the browser merely *claims* (a uid in the body, a flag, a
 *      header) is trusted for identity.
 *   3. Exactly one uid — the Blox owner account — is authorized. A valid
 *      token for any other Blox player gets 403.
 *   4. The owner account itself cannot be deleted or disabled here, so a
 *      misclick (or a stolen session) cannot lock Jeffery out of Blox.
 *   5. Passwords are only ever *set*. Firebase stores one-way hashes; no
 *      API, and nothing in this file, can read a password back. Hashes,
 *      salts and the key are never returned or logged.
 *   6. Login-as mints a short-lived (10 minute) Firebase custom token for
 *      the target account, signed here with the service-account key. The
 *      token is returned ONLY in the authenticated owner response (over
 *      HTTPS, Cache-Control: no-store, never in a URL, never logged), and
 *      the page exchanges it immediately via signInWithCustomToken. That
 *      exchange is a plain REST call, not a redirect or popup, so it works
 *      the same from the Google Sites embed as from the Blox site. Every
 *      successful login-as also writes a best-effort audit record
 *      (owner uid, target uid, action, timestamp — never the token) to the
 *      Firestore "ownerAudit" collection; an audit failure never blocks
 *      or fakes the login. Login-as has its own tighter rate cap.
 *
 * Zero dependencies: Node's built-in crypto + the global fetch (Node 18+,
 * which is what Vercel runs). No package.json change is needed; dropping
 * this file at api/owner-admin.js in the Vercel project is enough.
 *
 * Google APIs used (least privilege):
 *   - OAuth2 scope: https://www.googleapis.com/auth/identitytoolkit for the
 *     account actions. Google's Identity Platform REST reference lists
 *     that scope (or the much broader cloud-platform) for
 *     projects.accounts:lookup, :update and :delete, so cloud-platform is
 *     deliberately NOT requested.
 *   - One extra scope, https://www.googleapis.com/auth/datastore, is
 *     requested ONLY for the login-as audit write to Firestore (a separate
 *     access token, minted only on that action). Nothing else uses it.
 *   - POST https://identitytoolkit.googleapis.com/v1/projects/blox-b273c/accounts:lookup
 *         { localId: [uid] }                       -> { users: [...] }
 *   - POST .../accounts:update
 *         { localId, password, validSince }        (change password)
 *         { localId, disableUser, validSince? }    (disable / enable)
 *     "validSince" is documented as a string int64: "the minimum timestamp
 *     in seconds for an ID token to be considered valid". Setting it to
 *     now is how the Firebase Admin SDK implements revokeRefreshTokens(),
 *     so it is sent in the SAME update as a password change or a disable:
 *     old sessions stop being accepted instead of living on until their
 *     refresh token happens to expire. One atomic call, rather than a
 *     second call that could fail after the password already changed.
 *   - POST .../accounts:delete { localId }
 *
 * Contract (the Admin Menu UI is built to exactly this):
 *   POST JSON, header "Authorization: Bearer <Firebase ID token>"
 *     { action: "changePassword", uid, password }
 *     { action: "deleteAccount",  uid, confirm }  // confirm = the target's
 *                                                  // email (any case, trimmed)
 *                                                  // or the target's uid
 *     { action: "setDisabled",    uid, disabled: true|false }
 *     { action: "loginAs",        uid }
 *   Success: 200 { ok: true, action, uid }
 *            loginAs adds customToken (exchange via signInWithCustomToken;
 *            expires 10 minutes after issue — use it immediately, never
 *            store it). Logging into the owner account itself is allowed
 *            (harmless: it is the same account the caller already proved).
 *            A disabled target is refused with ACCOUNT_DISABLED — enable
 *            the account first, because custom-token sign-in would fail.
 *   Failure:     { ok: false, error, message } with error one of
 *     NOT_SET_UP 503 · UNAUTHORIZED 401 · FORBIDDEN 403 · VALIDATION 400 ·
 *     CONFIRM_MISMATCH 400 · OWNER_PROTECTED 400 · NOT_FOUND 404 ·
 *     ACCOUNT_DISABLED 403 · METHOD 405 · RATE_LIMITED 429 · UPSTREAM 502
 *
 * Honest limits:
 *   - This endpoint only exists on the Vercel deployment. When Blox is
 *     opened from GitHub Pages the page still calls the Vercel URL
 *     (that is what the CORS allow-list below is for).
 *   - The Blox Launcher / PC app can also play a DOWNLOADED copy of the
 *     page from disk (Electron loadFile, a file:// page). Such a page has
 *     no web origin to allow-list: Chromium gives file pages an opaque
 *     origin, so the Origin header arrives as the literal string "null"
 *     (some builds send "file://" instead; Electron 38.8.6 on Linux was
 *     probe-tested Dec 11, 2026 sending no Origin header and no preflight
 *     at all from loadFile, which this handler already accepted). Both
 *     spellings are allow-listed below so the Admin Menu works from the
 *     launcher however the runtime labels the page. See the comment on
 *     ALLOWED_ORIGINS for why that does not weaken anything.
 *   - Blox can also run inside a Google Sites "Embed code" block
 *     (~/workspace/blox-google-sites-embed.html fetches the page from
 *     raw.githubusercontent.com and document.writes it). Google Sites runs
 *     that code in a sandboxed iframe whose origin is a per-site
 *     subdomain of atari-embeds.googleusercontent.com — NOT
 *     sites.google.com, which is only the parent page. That suffix family
 *     is allow-listed below (exact suffix match, https only). Dec 11,
 *     2026: Jeffery tried Change password on the Google Sites copy and
 *     got the "not set up" dialog because the preflight from that origin
 *     was 403; the page treats any fetch/CORS failure as setup-missing,
 *     so the dialog was misleading — the backend was live (unauth curl
 *     returned 401, not NOT_SET_UP).
 *   - Deleting an account removes the Firebase *login*. Firestore game
 *     data stored under that uid may remain until it is cleaned up.
 *   - The rate limit is per warm serverless instance (in memory), so it
 *     slows down hammering; it is not a distributed quota.
 */

const crypto = require("node:crypto");

const PROJECT_ID = "blox-b273c";
const OWNER_UID = "EXv0LjIOjJXGydYtXxMyJLDYda42";
const CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const IDENTITY_BASE =
  "https://identitytoolkit.googleapis.com/v1/projects/" + PROJECT_ID + "/accounts";
const OAUTH_SCOPE = "https://www.googleapis.com/auth/identitytoolkit";
// Login-as audit write only (Firestore REST, service-account bearer).
const AUDIT_SCOPE = "https://www.googleapis.com/auth/datastore";
const FIRESTORE_AUDIT_URL =
  "https://firestore.googleapis.com/v1/projects/" + PROJECT_ID +
  "/databases/(default)/documents/ownerAudit";
// Firebase custom-token audience (Identity Toolkit) and lifetime. Firebase
// allows up to 3600s; 600s is plenty for the page to exchange it at once
// and shrinks the window if a token ever leaks.
const CUSTOM_TOKEN_AUD =
  "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit";
const CUSTOM_TOKEN_TTL_SECONDS = 600;
// CORS allow-list: the two Blox web origins, the Google Sites parent page,
// plus the two spellings of "this page was opened from a local file" for
// the Blox Launcher / PC app playing a downloaded copy (Electron loadFile).
// A file:// page has an opaque origin, so Chromium sends Origin: null (the
// literal string); some runtimes send Origin: file:// instead, and Electron
// 38.8.6 was probe-tested sending no Origin at all. All three arrivals are
// handled.
//
// Google Sites embeds are NOT served from sites.google.com: the pasted code
// runs in a sandboxed iframe on a per-site subdomain of
// atari-embeds.googleusercontent.com (verified Dec 11, 2026 against Google
// Sites docs/community reports of the embed sandbox). That is a SUFFIX
// family, so it cannot live in the exact-match set — see isAllowedOrigin()
// below. It is deliberately the atari-embeds subdomain only, not all of
// *.googleusercontent.com (which also hosts unrelated Drive/user content):
// the narrower the family, the fewer stranger pages may ask. As with
// "null", the token — not CORS — is the auth boundary, so a hostile page
// on any allowed origin still gets 401/403 without Jeffery's owner token.
const ALLOWED_ORIGINS = new Set([
  "https://bt6wmsn7nh-lang.github.io", // Blox on GitHub Pages (also the launcher's online play)
  "https://blox-topaz.vercel.app", //     Blox on Vercel, where this function lives
  "https://sites.google.com", //          Google Sites parent page (the embed itself runs below)
  "null", //                              downloaded copy from disk (opaque origin)
  "file://", //                           same, in runtimes that spell it this way
]);
// Google Sites "Embed code" blocks execute on per-site subdomains of this
// suffix, e.g. https://<site-id>.atari-embeds.googleusercontent.com
const GOOGLE_SITES_EMBED_SUFFIX = ".atari-embeds.googleusercontent.com";
// REAL Google Sites embed origin (Dec 14, 2026 root cause): hyphen form
// https://<digits>-atari-embeds.googleusercontent.com, digits change per
// load. Only the dot form was allowed, so preflight 403'd and Change
// password / Log in as failed on sites.google.com.
const GOOGLE_SITES_EMBED_HOST = /^[0-9]+-atari-embeds\.googleusercontent\.com$/;

function isAllowedOrigin(origin) {
  if (typeof origin !== "string" || !origin) return false;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  // Suffix family, https only, with a non-empty subdomain in front:
  // "https://x.atari-embeds.googleusercontent.com" passes;
  // "https://atari-embeds.googleusercontent.com" (no subdomain),
  // "https://evil-atari-embeds.googleusercontent.com" (the suffix must
  // start at a label boundary — the leading "." in the suffix enforces
  // this) and "http://..." do not. Dots inside the subdomain are fine:
  // any subdomain of atari-embeds is a Google Sites embed sandbox.
  if (!origin.startsWith("https://")) return false;
  const host = origin.slice("https://".length);
  if (GOOGLE_SITES_EMBED_HOST.test(host)) return true;
  if (!host.endsWith(GOOGLE_SITES_EMBED_SUFFIX)) return false;
  const label = host.slice(0, -GOOGLE_SITES_EMBED_SUFFIX.length);
  return label.length > 0;
}

// Why allowing "null" / "file://" / the Google Sites embed family is safe
// HERE, when it often is not:
//   - CORS is not the auth boundary in this file; the Firebase ID token
//     is. Every POST, from every origin including these, must carry a
//     token whose RS256 signature verifies against Google's certificates
//     and whose uid is exactly the owner. A stranger's page in a
//     sandboxed iframe also has Origin "null" — and still gets 401/403,
//     because it does not have Jeffery's owner token and cannot mint one.
//   - The token travels in an Authorization header the page sets itself,
//     never in a cookie, and no Access-Control-Allow-Credentials header
//     is ever sent. So there is no ambient credential for a hostile
//     page to ride on (no CSRF shape): without the token string itself,
//     a request from anywhere is just an unauthenticated POST, exactly
//     like curl.
//   - The grant is still exact-match reflection (plus the one narrow
//     atari-embeds suffix), never "*": named https origins that are not
//     Blox keep getting no CORS grant and no service, which keeps other
//     websites from using this endpoint as a free oracle from their
//     visitors' browsers.
// In short, this widens which pages may ASK; it changes nothing about
// who is ANSWERED. That is decided below, by the verified owner token.
const MAX_BODY_BYTES = 16 * 1024;
const CLOCK_SKEW_SECONDS = 60;
const FETCH_TIMEOUT_MS = 10000;

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const notSetUp = () =>
  new ApiError(
    503,
    "NOT_SET_UP",
    "Owner admin backend is not set up yet. The BLOX_SERVICE_ACCOUNT_JSON " +
      "environment variable is missing or invalid in Vercel. See OWNER-ADMIN-SETUP.md."
  );
const unauthorized = () =>
  new ApiError(401, "UNAUTHORIZED", "Sign in again and retry. Your session could not be verified.");
const validation = (message) => new ApiError(400, "VALIDATION", message);
const upstream = () =>
  new ApiError(502, "UPSTREAM", "Google's account service did not complete that. Nothing was changed by this request; try again in a minute.");

/* ------------------------------------------------------------------ */
/* small helpers                                                       */
/* ------------------------------------------------------------------ */

function base64urlJson(value) {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

function decodeJsonSegment(segment) {
  // Throws on anything malformed; callers turn that into 401.
  const parsed = JSON.parse(Buffer.from(segment, "base64url").toString("utf8"));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("bad segment");
  return parsed;
}

function publicKeyFromPem(pem) {
  if (typeof pem !== "string") throw new Error("bad key");
  if (pem.includes("BEGIN CERTIFICATE")) {
    return new crypto.X509Certificate(pem).publicKey;
  }
  return crypto.createPublicKey(pem); // plain public-key PEM (also used by tests)
}

async function fetchWithTimeout(fetchImpl, url, options, timeoutMs) {
  const opts = Object.assign({}, options || {});
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
    opts.signal = AbortSignal.timeout(timeoutMs || FETCH_TIMEOUT_MS);
  }
  return fetchImpl(url, opts);
}

async function readJsonResponse(response) {
  try {
    return await response.json();
  } catch (_) {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* service account (environment only)                                  */
/* ------------------------------------------------------------------ */

function loadServiceAccount(env) {
  const raw = env && env.BLOX_SERVICE_ACCOUNT_JSON;
  if (typeof raw !== "string" || !raw.trim()) throw notSetUp();
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (_) {
    throw notSetUp();
  }
  if (!parsed || typeof parsed !== "object") throw notSetUp();
  // Refuse a key for some other project rather than silently acting on it.
  if (parsed.project_id && parsed.project_id !== PROJECT_ID) throw notSetUp();
  if (parsed.type && parsed.type !== "service_account") throw notSetUp();
  const clientEmail = parsed.client_email;
  let privateKey = parsed.private_key;
  if (typeof clientEmail !== "string" || !clientEmail.includes("@")) throw notSetUp();
  if (typeof privateKey !== "string" || !privateKey.includes("PRIVATE KEY")) throw notSetUp();
  // Vercel env values are sometimes pasted with the newlines double-escaped.
  privateKey = privateKey.replace(/\\n/g, "\n");
  try {
    crypto.createPrivateKey(privateKey); // fail here as NOT_SET_UP, not later as 502
  } catch (_) {
    throw notSetUp();
  }
  return {
    clientEmail,
    privateKey,
    privateKeyId: typeof parsed.private_key_id === "string" ? parsed.private_key_id : undefined,
  };
}

/* ------------------------------------------------------------------ */
/* Firebase ID token verification                                      */
/* ------------------------------------------------------------------ */

function verifyIdTokenWithCerts(token, certsByKid, nowMs) {
  if (typeof token !== "string" || token.length > 8192) throw unauthorized();
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((p) => !p)) throw unauthorized();

  let header, payload;
  try {
    header = decodeJsonSegment(parts[0]);
    payload = decodeJsonSegment(parts[1]);
  } catch (_) {
    throw unauthorized();
  }
  if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) throw unauthorized();
  const pem = certsByKid && certsByKid[header.kid];
  if (!pem) throw unauthorized();

  let signatureOk = false;
  try {
    signatureOk = crypto.verify(
      "RSA-SHA256",
      Buffer.from(parts[0] + "." + parts[1], "utf8"),
      publicKeyFromPem(pem),
      Buffer.from(parts[2], "base64url")
    );
  } catch (_) {
    signatureOk = false;
  }
  if (!signatureOk) throw unauthorized();

  const now = Math.floor(nowMs / 1000);
  if (payload.aud !== PROJECT_ID) throw unauthorized();
  if (payload.iss !== "https://securetoken.google.com/" + PROJECT_ID) throw unauthorized();
  if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 128) throw unauthorized();
  if (payload.user_id !== undefined && payload.user_id !== payload.sub) throw unauthorized();
  if (typeof payload.exp !== "number" || payload.exp <= now - CLOCK_SKEW_SECONDS) throw unauthorized();
  if (typeof payload.iat !== "number" || payload.iat > now + CLOCK_SKEW_SECONDS) throw unauthorized();
  if (payload.auth_time !== undefined &&
      (typeof payload.auth_time !== "number" || payload.auth_time > now + CLOCK_SKEW_SECONDS)) {
    throw unauthorized();
  }
  return payload.sub;
}

/* ------------------------------------------------------------------ */
/* handler factory (fetch / env / clock injectable for tests)          */
/* ------------------------------------------------------------------ */

function createHandler(deps) {
  deps = deps || {};
  const fetchImpl = deps.fetch || ((url, opts) => fetch(url, opts));
  const env = deps.env || process.env;
  const now = deps.now || (() => Date.now());
  const rateLimitMax = deps.rateLimitMax || 30;
  const rateLimitWindowMs = deps.rateLimitWindowMs || 60 * 1000;
  // Login-as mints a session for another account, so it gets a tighter
  // cap than the general admin limit (still per warm instance).
  const loginAsRateLimitMax = deps.loginAsRateLimitMax || 10;

  // Per-instance caches. `deps.certificates` (a kid -> PEM map) is a test
  // seam only; production always fetches Google's published certificates.
  let certCache = deps.certificates ? { certs: deps.certificates, expiresAt: Infinity } : null;
  const accessTokenCache = new Map(); // scope -> { token, expiresAt, fingerprint }
  const rateBuckets = new Map(); // key -> [timestamps]

  async function getCertificates(forceRefresh) {
    if (!forceRefresh && certCache && certCache.expiresAt > now()) return certCache.certs;
    let response;
    try {
      response = await fetchWithTimeout(fetchImpl, CERTS_URL, { method: "GET" });
    } catch (_) {
      if (certCache) return certCache.certs; // stale Google certs beat no certs
      throw upstream();
    }
    if (!response.ok) {
      if (certCache) return certCache.certs;
      throw upstream();
    }
    const certs = await readJsonResponse(response);
    if (!certs || typeof certs !== "object" || !Object.keys(certs).length) throw upstream();
    let maxAge = 3600;
    try {
      const header =
        response.headers && typeof response.headers.get === "function"
          ? response.headers.get("cache-control") || ""
          : "";
      const match = /max-age=(\d+)/.exec(header);
      if (match) maxAge = Number(match[1]);
    } catch (_) { /* keep the default */ }
    maxAge = Math.min(Math.max(maxAge, 60), 24 * 3600);
    certCache = { certs, expiresAt: now() + maxAge * 1000 };
    return certs;
  }

  async function verifyCaller(req) {
    const header = req.headers && (req.headers.authorization || req.headers.Authorization);
    const match = typeof header === "string" && /^Bearer\s+(\S+)$/i.exec(header.trim());
    if (!match) throw unauthorized();
    const token = match[1];
    let certs = await getCertificates(false);
    try {
      return verifyIdTokenWithCerts(token, certs, now());
    } catch (err) {
      // Google rotates signing keys. If the kid is simply unknown to a
      // cached set, refresh once before giving up — but never refresh on
      // a bad signature for a kid we do know.
      if (!(err instanceof ApiError) || err.code !== "UNAUTHORIZED" || deps.certificates) throw err;
      let kid = null;
      try { kid = decodeJsonSegment(token.split(".")[0]).kid; } catch (_) { kid = null; }
      if (!kid || certs[kid]) throw err;
      certs = await getCertificates(true);
      return verifyIdTokenWithCerts(token, certs, now());
    }
  }

  async function getAccessToken(serviceAccount, scope) {
    scope = scope || OAUTH_SCOPE;
    const fingerprint = crypto
      .createHash("sha256")
      .update(serviceAccount.clientEmail + "\n" + serviceAccount.privateKey)
      .digest("hex");
    const cached = accessTokenCache.get(scope);
    if (
      cached &&
      cached.fingerprint === fingerprint &&
      cached.expiresAt > now() + 60 * 1000
    ) {
      return cached.token;
    }
    const issuedAt = Math.floor(now() / 1000);
    const header = { alg: "RS256", typ: "JWT" };
    if (serviceAccount.privateKeyId) header.kid = serviceAccount.privateKeyId;
    const claims = {
      iss: serviceAccount.clientEmail,
      sub: serviceAccount.clientEmail,
      aud: TOKEN_URL,
      scope,
      iat: issuedAt,
      exp: issuedAt + 3600,
    };
    const unsigned = base64urlJson(header) + "." + base64urlJson(claims);
    let assertion;
    try {
      const signature = crypto.sign("RSA-SHA256", Buffer.from(unsigned, "utf8"), serviceAccount.privateKey);
      assertion = unsigned + "." + signature.toString("base64url");
    } catch (_) {
      throw notSetUp();
    }
    let response;
    try {
      response = await fetchWithTimeout(fetchImpl, TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion,
        }).toString(),
      });
    } catch (_) {
      throw upstream();
    }
    const data = await readJsonResponse(response);
    if (!response.ok || !data || typeof data.access_token !== "string") {
      // A rejected key (deleted, wrong project, API not enabled) lands here.
      // Say so plainly without echoing Google's response, which is not ours
      // to forward and helps nobody in the Admin Menu.
      throw new ApiError(
        503,
        "NOT_SET_UP",
        "Google did not accept the service-account key in Vercel. It may have been " +
          "deleted or replaced. Make a fresh key and update BLOX_SERVICE_ACCOUNT_JSON " +
          "(see OWNER-ADMIN-SETUP.md)."
      );
    }
    const ttlSeconds = typeof data.expires_in === "number" && data.expires_in > 0 ? data.expires_in : 3600;
    accessTokenCache.set(scope, { token: data.access_token, expiresAt: now() + ttlSeconds * 1000, fingerprint });
    return data.access_token;
  }

  async function identityCall(accessToken, verb, body) {
    let response;
    try {
      response = await fetchWithTimeout(fetchImpl, IDENTITY_BASE + ":" + verb, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + accessToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
    } catch (_) {
      throw upstream();
    }
    const data = await readJsonResponse(response);
    if (response.ok) return data || {};
    // Map only the two upstream codes the owner can act on. The upstream
    // body itself is never forwarded or logged.
    const code =
      data && data.error && typeof data.error.message === "string" ? data.error.message : "";
    if (code.includes("USER_NOT_FOUND") || code.includes("EMAIL_NOT_FOUND")) {
      throw new ApiError(404, "NOT_FOUND", "That Blox account does not exist any more.");
    }
    if (code.includes("WEAK_PASSWORD") || code.includes("INVALID_PASSWORD")) {
      throw validation("Google rejected that password. Use at least 6 characters.");
    }
    throw upstream();
  }

  // Firebase custom token for login-as, minted zero-dependency exactly as
  // the Admin SDK does: an RS256 JWT signed with the service-account key,
  // iss/sub = the service account, the Identity Toolkit audience, and the
  // target uid. The page exchanges it via signInWithCustomToken (a REST
  // call — no redirect/popup, so the Google Sites embed works too).
  function mintCustomToken(serviceAccount, uid) {
    const issuedAt = Math.floor(now() / 1000);
    const header = { alg: "RS256", typ: "JWT" };
    if (serviceAccount.privateKeyId) header.kid = serviceAccount.privateKeyId;
    const claims = {
      iss: serviceAccount.clientEmail,
      sub: serviceAccount.clientEmail,
      aud: CUSTOM_TOKEN_AUD,
      iat: issuedAt,
      exp: issuedAt + CUSTOM_TOKEN_TTL_SECONDS,
      uid,
    };
    const unsigned = base64urlJson(header) + "." + base64urlJson(claims);
    try {
      const signature = crypto.sign("RSA-SHA256", Buffer.from(unsigned, "utf8"), serviceAccount.privateKey);
      return unsigned + "." + signature.toString("base64url");
    } catch (_) {
      throw notSetUp();
    }
  }

  // Best-effort audit trail for login-as: one Firestore document per
  // successful mint (owner uid, target uid, action, timestamp — NEVER the
  // token), written with a datastore-scoped service-account token, which
  // bypasses client security rules; no client can read the collection
  // unless rules someday allow it. Any failure here (scope refused,
  // Firestore busy, timeout) is swallowed: it must not block the login,
  // and the login result never claims the audit landed.
  async function writeLoginAsAudit(serviceAccount, targetUid) {
    try {
      const accessToken = await getAccessToken(serviceAccount, AUDIT_SCOPE);
      await fetchWithTimeout(fetchImpl, FIRESTORE_AUDIT_URL, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + accessToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fields: {
            action: { stringValue: "loginAs" },
            ownerUid: { stringValue: OWNER_UID },
            targetUid: { stringValue: targetUid },
            at: { timestampValue: new Date(now()).toISOString() },
          },
        }),
      }, 3000);
    } catch (_) { /* best-effort only; see above */ }
  }

  function checkRateLimit(key, max) {
    const limit = max || rateLimitMax;
    const at = now();
    const recent = (rateBuckets.get(key) || []).filter((t) => at - t < rateLimitWindowMs);
    if (recent.length >= limit) {
      rateBuckets.set(key, recent);
      throw new ApiError(429, "RATE_LIMITED", "Too many admin requests in a minute. Wait a moment and try again.");
    }
    recent.push(at);
    rateBuckets.set(key, recent);
    if (rateBuckets.size > 1000) { // keep a warm instance from growing forever
      for (const [k, v] of rateBuckets) {
        if (!v.some((t) => at - t < rateLimitWindowMs)) rateBuckets.delete(k);
      }
    }
  }

  async function readBody(req) {
    const declared = Number(req.headers && req.headers["content-length"]);
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) throw validation("Request is too large.");
    let body = req.body;
    if (body === undefined || body === null) {
      // Raw stream (Vercel usually pre-parses JSON, but do not rely on it).
      if (typeof req.on !== "function") throw validation("Send a JSON request body.");
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) throw validation("Request is too large.");
        chunks.push(chunk);
      }
      body = Buffer.concat(chunks).toString("utf8");
    }
    if (Buffer.isBuffer(body)) body = body.toString("utf8");
    if (typeof body === "string") {
      if (Buffer.byteLength(body, "utf8") > MAX_BODY_BYTES) throw validation("Request is too large.");
      try {
        body = JSON.parse(body);
      } catch (_) {
        throw validation("Send a JSON request body.");
      }
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) throw validation("Send a JSON request body.");
    if (JSON.stringify(body).length > MAX_BODY_BYTES) throw validation("Request is too large.");
    return body;
  }

  function validateRequest(body) {
    const action = body.action;
    if (action !== "changePassword" && action !== "deleteAccount" &&
        action !== "setDisabled" && action !== "loginAs") {
      throw validation("Unknown action. Use changePassword, deleteAccount, setDisabled, or loginAs.");
    }
    const uid = body.uid;
    if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) {
      throw validation("That account id does not look like a Blox account id.");
    }
    if (action === "changePassword") {
      if (typeof body.password !== "string" || body.password.length < 6 || body.password.length > 128) {
        throw validation("The new password must be 6 to 128 characters.");
      }
      // Changing the owner's OWN password is allowed on purpose: the token
      // has been verified as the owner, and locking Jeffery out of fixing
      // his own account would be the worse failure.
      return { action, uid, password: body.password };
    }
    if (action === "loginAs") {
      // Logging into the owner account itself is allowed: the caller has
      // already proved they ARE the owner, so the minted session grants
      // nothing new. (Delete/disable of the owner stay refused below.)
      return { action, uid };
    }
    if (uid === OWNER_UID) {
      throw new ApiError(
        400,
        "OWNER_PROTECTED",
        "The owner account cannot be deleted or disabled from the Admin Menu. " +
          "That guard is there so a misclick can never lock you out of Blox."
      );
    }
    if (action === "setDisabled") {
      if (typeof body.disabled !== "boolean") throw validation("Say whether the account should be disabled (true or false).");
      return { action, uid, disabled: body.disabled };
    }
    if (typeof body.confirm !== "string" || !body.confirm.trim()) {
      throw validation("Type the account's email (or its account id) to confirm the delete.");
    }
    return { action, uid, confirm: body.confirm.trim() };
  }

  async function perform(serviceAccount, request) {
    const accessToken = await getAccessToken(serviceAccount);
    // Look the target up first, every time: a clean NOT_FOUND instead of a
    // confusing upstream error, and the real email to check a delete
    // confirmation against (never an email supplied by the browser).
    const found = await identityCall(accessToken, "lookup", { localId: [request.uid] });
    const users = Array.isArray(found.users) ? found.users : [];
    const target = users.find((u) => u && u.localId === request.uid);
    if (!target) throw new ApiError(404, "NOT_FOUND", "That Blox account does not exist any more.");

    if (request.action === "loginAs") {
      // A custom token for a disabled account mints fine but the sign-in
      // exchange then fails — refuse here with the real reason instead of
      // handing the page a token that cannot work.
      if (target.disabled === true) {
        throw new ApiError(
          403,
          "ACCOUNT_DISABLED",
          "That Blox account is disabled, so logging into it would fail. Enable it first, then use login-as."
        );
      }
      const customToken = mintCustomToken(serviceAccount, request.uid);
      await writeLoginAsAudit(serviceAccount, request.uid);
      return { ok: true, action: request.action, uid: request.uid, customToken };
    }

    const validSince = String(Math.floor(now() / 1000));
    if (request.action === "changePassword") {
      await identityCall(accessToken, "update", {
        localId: request.uid,
        password: request.password,
        validSince, // revokes existing sessions / refresh tokens
      });
    } else if (request.action === "setDisabled") {
      const update = { localId: request.uid, disableUser: request.disabled };
      if (request.disabled) update.validSince = validSince; // kick live sessions too
      await identityCall(accessToken, "update", update);
    } else {
      const email = typeof target.email === "string" ? target.email.trim() : "";
      const matchesEmail = email && request.confirm.toLowerCase() === email.toLowerCase();
      const matchesUid = request.confirm === request.uid;
      if (!matchesEmail && !matchesUid) {
        throw new ApiError(
          400,
          "CONFIRM_MISMATCH",
          "That confirmation does not match this account's email or account id, so nothing was deleted."
        );
      }
      await identityCall(accessToken, "delete", { localId: request.uid });
    }
    return { ok: true, action: request.action, uid: request.uid };
  }

  return async function handler(req, res) {
    const origin = req.headers && (req.headers.origin || req.headers.Origin);
    const originAllowed = isAllowedOrigin(origin);
    const send = (status, payload) => {
      res.statusCode = status;
      res.setHeader("Vary", "Origin");
      res.setHeader("Cache-Control", "no-store");
      if (originAllowed) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
        res.setHeader("Access-Control-Max-Age", "86400");
      }
      if (payload === null) return res.end();
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      return res.end(JSON.stringify(payload));
    };

    try {
      // A named browser origin that is not Blox gets no CORS grant and no
      // service. The local-file spellings ("null", "file://") and requests
      // with no Origin at all pass this gate and then face the real one:
      // a server-verified owner ID token below. CORS is a browser rule
      // about who may ask, not the security here (see ALLOWED_ORIGINS).
      if (origin && !originAllowed) {
        throw new ApiError(403, "FORBIDDEN", "This endpoint only answers the Blox site.");
      }
      if (req.method === "OPTIONS") return send(204, null);
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST, OPTIONS");
        throw new ApiError(405, "METHOD", "Owner admin only accepts POST requests.");
      }

      const forwarded = req.headers && req.headers["x-forwarded-for"];
      const ip =
        (typeof forwarded === "string" && forwarded.split(",")[0].trim()) ||
        (req.socket && req.socket.remoteAddress) ||
        "unknown";
      checkRateLimit("ip:" + ip);

      // Setup state first, so Jeffery gets "not set up yet" instead of a
      // mystery sign-in error while he is following the setup guide. This
      // reveals only that a variable is absent — no key, no account data.
      const serviceAccount = loadServiceAccount(env);

      const callerUid = await verifyCaller(req);
      checkRateLimit("uid:" + callerUid);
      if (callerUid !== OWNER_UID) {
        throw new ApiError(403, "FORBIDDEN", "Only the Blox owner account can use owner admin.");
      }

      const request = validateRequest(await readBody(req));
      if (request.action === "loginAs") {
        checkRateLimit("loginAs:" + callerUid, loginAsRateLimitMax);
      }
      return send(200, await perform(serviceAccount, request));
    } catch (err) {
      if (err instanceof ApiError) {
        return send(err.status, { ok: false, error: err.code, message: err.message });
      }
      // Deliberately no logging of the error object, body, headers or token:
      // an unexpected failure must not become a place secrets leak into logs.
      return send(502, { ok: false, error: "UPSTREAM", message: upstream().message });
    }
  };
}

module.exports = createHandler();
// Test seam; Vercel only calls the exported handler function itself.
module.exports._test = {
  createHandler,
  verifyIdTokenWithCerts,
  loadServiceAccount,
  isAllowedOrigin,
  OWNER_UID,
  PROJECT_ID,
  OAUTH_SCOPE,
  AUDIT_SCOPE,
  CUSTOM_TOKEN_AUD,
  CUSTOM_TOKEN_TTL_SECONDS,
};
