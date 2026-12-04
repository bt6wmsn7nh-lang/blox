/* Blox .74 — service worker: cache-first app shell, offline guest play.
   - Precache the shell (index.html + manifest + icons) on install.
   - Navigations are network-first with a cached-shell fallback, so an
     installed Blox opens offline and an online launch always gets the
     newest deploy.
   - Same-origin shell assets are cache-first.
   - Firebase CDN scripts + fonts are stale-while-revalidate (opaque).
   - Firebase API traffic (Firestore / Auth / Installations) is NEVER
     cached or intercepted — it always goes to the network, so sign-in
     and saves can never serve a stale API response. Offline, those
     requests fail the way the page already handles: the cached shell
     launches, guest play works from this device, and sign-in shows the
     page's honest "go online to sign in" state.
   - Cache name is versioned (blox-v74); activate deletes only older
     blox-* caches — the origin is shared with the user's other Pages
     sites, so other apps' caches are never touched. */
var CACHE74 = "blox-v74";
var SHELL74 = ["./", "index.html", "manifest.webmanifest",
  "icon-192.png", "icon-512.png", "icon-180.png"];
var CDN74 = ["fonts.googleapis.com", "fonts.gstatic.com",
  "www.gstatic.com", "cdnjs.cloudflare.com"];

function isCdn74(h) { return CDN74.indexOf(h) !== -1; }
function isApiHost74(h) {
  if (!h) return false;
  /* Firebase API hosts live under googleapis.com (Firestore, Auth,
     token refresh, Installations). fonts.googleapis.com is a CDN
     above, not an API host — it never reaches this check. */
  return h === "googleapis.com" || /\.googleapis\.com$/.test(h);
}

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE74).then(function (c) { return c.addAll(SHELL74); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== CACHE74 && k.indexOf("blox-") === 0;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (isApiHost74(url.hostname)) return; /* Firebase API: network only */

  if (req.mode === "navigate") {
    /* Network-first: fresh deploy when online, cached shell offline. */
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE74).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          if (hit) return hit;
          return caches.match("index.html");
        });
      })
    );
    return;
  }

  if (url.origin === self.location.origin) {
    /* Same-origin shell asset: cache-first. */
    e.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE74).then(function (c) { c.put(req, copy); });
          }
          return res;
        });
      })
    );
    return;
  }

  if (isCdn74(url.hostname)) {
    /* CDN script/font: stale-while-revalidate (opaque responses OK). */
    e.respondWith(
      caches.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (res && (res.ok || res.type === "opaque")) {
            var copy = res.clone();
            caches.open(CACHE74).then(function (c) { c.put(req, copy); });
          }
          return res;
        }).catch(function () { return hit; });
        return hit || net;
      })
    );
  }
  /* Anything else: not intercepted — plain network. */
});
