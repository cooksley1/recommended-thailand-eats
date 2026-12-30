/* Thailand Eating service worker.
   Offline shell: the page itself contains the checked restaurant data.
   Navigations are network-first so daily updates arrive when online,
   with the last good page as the offline fallback. Static shell files
   are stale-while-revalidate. Cross-origin search, fonts, photos and
   map requests are left alone, so no user recommendation or search
   query is cached here. */
const VERSION = "2026-12-30-saved-places-typed-price-18";
const CACHE = "thailand-eating-" + VERSION;
const SHELL = [
  "./",
  "./index.html",
  "./legal.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-maskable.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => undefined)
      /* Activate straight away. The page decides whether reloading
         is safe, and preserves its UI state first. */
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith("thailand-eating-") && key !== CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "reload" })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put("./index.html", copy));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return (await cache.match("./index.html")) ||
            (await cache.match("./")) ||
            new Response("Recommended Thailand Eats is offline and has not been saved on this device yet. Reconnect once, then it will open offline.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" }
            });
        })
    );
    return;
  }

  const placeShard = /\/places\/[a-z0-9]\.json$/.test(url.pathname);
  const shellPath = SHELL.some((path) => new URL(path, self.registration.scope).pathname === url.pathname) ||
    placeShard;
  if (!shellPath) return;
  const networkFirst = /\.(html|webmanifest)$/.test(url.pathname) || url.pathname.endsWith("/");
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      /* Shard URLs carry the index release as a query. Match ignoring
         the query so a cached shard still answers if Pages or the CDN
         is slow, while the network copy refreshes it in background. */
      const cached = await cache.match(request, { ignoreSearch: placeShard });
      const network = fetch(request, { cache: placeShard ? "no-cache" : "reload" })
        .then((response) => {
          if (response && response.ok) cache.put(request, response.clone());
          return response;
        })
        .catch(() => cached);
      return networkFirst ? network : (cached || network);
    })
  );
});
