/* ============================================================================
 * VESTRIO Service Worker — Security-Hardened Public Shell Only
 * - Caches ONLY static public assets (never /api, /auth, /dashboard, etc.).
 * - Never stores auth tokens, cookies, or private payloads.
 * - Uses cache-first for immutable hashed /_next/static/ chunks and
 *   stale-while-revalidate for icons/media with a bounded entry limit.
 * - Clears caches cleanly on logout broadcast message.
 * ============================================================================ */

const CACHE_VERSION = "vestrio-static-v3";
const MAX_STATIC_ENTRIES = 80;
const PUBLIC_SHELL_ASSETS = [
  "/offline.html",
  "/icons/vestrio-mark.svg",
  "/icons/icon-192.png",
];

const PRIVATE_PATH_PREFIXES = [
  "/api/",
  "/auth/",
  "/dashboard",
  "/onboarding",
  "/messages",
  "/workspaces",
  "/applications",
  "/connections",
  "/notifications",
  "/settings",
  "/admin",
  "/matches",
  "/reset-password",
  "/pitching",
  "/meetings",
  "/saved",
  "/people",
  "/startups/new",
];

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const excess = keys.length - maxEntries;
    await Promise.all(keys.slice(0, excess).map((req) => cache.delete(req)));
  } catch {
    // Non-fatal; storage quota errors must not break navigation
  }
}

async function clearAllCaches() {
  try {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  } catch {
    // Non-fatal
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PUBLIC_SHELL_ASSETS))
      .catch(() => {}),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CLEAR_CACHES") {
    event.waitUntil(clearAllCaches());
  }
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept or cache private/auth/API routes
  if (PRIVATE_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    return;
  }

  // Immutable content-hashed Next.js chunks: cache-first with safe offline fallback
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request)
            .then((response) => {
              if (response.ok && response.type === "basic") {
                const copy = response.clone();
                event.waitUntil(
                  caches
                    .open(CACHE_VERSION)
                    .then((cache) => cache.put(request, copy))
                    .then(() => trimCache(CACHE_VERSION, MAX_STATIC_ENTRIES)),
                );
              }
              return response;
            })
            .catch(() => new Response("Asset unavailable offline", { status: 503 })),
      ),
    );
    return;
  }

  // Unhashed icons/images/fonts: stale-while-revalidate so updates always propagate
  const isMutableStaticAsset =
    url.pathname.startsWith("/icons/") || /\.(svg|png|jpg|jpeg|webp|woff2|ico)$/i.test(url.pathname);

  if (isMutableStaticAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkPromise = fetch(request)
          .then((response) => {
            if (response.ok && response.type === "basic") {
              const copy = response.clone();
              event.waitUntil(
                caches
                  .open(CACHE_VERSION)
                  .then((cache) => cache.put(request, copy))
                  .then(() => trimCache(CACHE_VERSION, MAX_STATIC_ENTRIES)),
              );
            }
            return response;
          })
          .catch(() => cached || new Response("Asset unavailable offline", { status: 503 }));

        return cached || networkPromise;
      }),
    );
    return;
  }

  // Network-first for navigation with safe offline shell fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        caches
          .match("/offline.html")
          .then((offline) => offline || new Response("Offline", { status: 503 })),
      ),
    );
  }
});
