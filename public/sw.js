// Jokko Business Service Worker
// Stratégie volontairement stricte pour un logiciel de caisse & gestion :
// - JAMAIS de mise en cache des appels /api/* (zéro risque de solde/stock périmé)
// - Cache-First sur les assets hashés Vite (/assets/*) et icônes statiques
// - Network-First avec fallback /offline.html sur la navigation HTML

const CACHE_VERSION = "jokko-pwa-v1";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PRECACHE_URLS = [
  "/offline.html",
  "/site.webmanifest",
  "/android-chrome-192x192.png",
  "/android-chrome-512x512.png",
  "/apple-touch-icon.png",
  "/favicon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {
        // Ne bloque jamais l'installation si un asset optionnel échoue
      }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("jokko-pwa-") && key !== STATIC_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // 1. Ne jamais intercepter les mutations (POST/PUT/PATCH/DELETE) ni les schémas non-HTTP
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 2. Ne JAMAIS cacher les routes API ou SSE
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname === "/sw.js" ||
    request.headers.get("accept")?.includes("text/event-stream")
  ) {
    return;
  }

  // 3. Navigation SPA (documents HTML) : Network-First, fallback offline.html
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(STATIC_CACHE);
        const offlinePage = await cache.match("/offline.html");
        return offlinePage || Response.error();
      }),
    );
    return;
  }

  // 4. Assets hashés Vite (/assets/*) et fichiers statiques : Cache-First
  const isImmutableAsset =
    url.pathname.startsWith("/assets/") ||
    /\.(?:png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(url.pathname);

  if (isImmutableAsset) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;

        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok) {
          cache.put(request, networkResponse.clone());
        }
        return networkResponse;
      }),
    );
  }
});
