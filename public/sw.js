/**
 * ALCON Scale — Service Worker
 *
 * Estrategia de cache:
 * - Assets estáticos de Next (/_next/static/*) → CacheFirst (immutable hashes).
 * - Navegaciones HTML → NetworkFirst con fallback a cache → offline fallback.
 * - API Supabase (*.supabase.co) → NetworkFirst con fallback a cache.
 * - Íconos y manifest → StaleWhileRevalidate.
 *
 * La cola de mutaciones offline (crear pedido, etc) NO vive acá; la maneja
 * Dexie + Zustand desde el Paso 13.
 */

const VERSION = "v1";
const CACHE_STATIC = `alcon-static-${VERSION}`;
const CACHE_RUNTIME = `alcon-runtime-${VERSION}`;
const CACHE_API = `alcon-api-${VERSION}`;
const OFFLINE_URL = "/offline";

const PRECACHE_URLS = [
  "/offline",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/icons/icon-192.svg",
  "/icons/icon-512.svg",
];

// ------------------------------------------------------------
// Install / Activate
// ------------------------------------------------------------
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_STATIC);
      // addAll puede fallar si alguna URL 404ea en dev. Tolerante.
      await Promise.all(
        PRECACHE_URLS.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "reload" });
            if (res.ok) await cache.put(url, res);
          } catch {
            /* noop */
          }
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (k) =>
              k.startsWith("alcon-") &&
              k !== CACHE_STATIC &&
              k !== CACHE_RUNTIME &&
              k !== CACHE_API
          )
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

// ------------------------------------------------------------
// Messages (para forzar update desde el cliente)
// ------------------------------------------------------------
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// ------------------------------------------------------------
// Fetch
// ------------------------------------------------------------
self.addEventListener("fetch", (event) => {
  const req = event.request;

  // Sólo GET, esquemas http(s)
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (!url.protocol.startsWith("http")) return;

  // No interferir con endpoints HMR de Next en dev
  if (url.pathname.startsWith("/_next/webpack-hmr")) return;
  if (url.pathname.startsWith("/_next/hmr")) return;
  if (url.pathname.startsWith("/__nextjs_original-stack-frames")) return;

  // Supabase API → NetworkFirst con cache fallback
  if (url.hostname.endsWith(".supabase.co")) {
    event.respondWith(networkFirst(req, CACHE_API));
    return;
  }

  // Navegaciones (documento HTML) → NetworkFirst + offline fallback
  if (req.mode === "navigate") {
    event.respondWith(navigationHandler(req));
    return;
  }

  // Estáticos de Next con hash inmutable → CacheFirst
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(req, CACHE_STATIC));
    return;
  }

  // Íconos / manifest → StaleWhileRevalidate
  if (
    url.pathname === "/manifest.json" ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/favicon.ico"
  ) {
    event.respondWith(staleWhileRevalidate(req, CACHE_STATIC));
    return;
  }

  // Otros assets del mismo origen → StaleWhileRevalidate best-effort
  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(req, CACHE_RUNTIME));
  }
});

// ------------------------------------------------------------
// Strategies
// ------------------------------------------------------------
async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    return new Response("Offline", { status: 503 });
  }
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    return new Response(
      JSON.stringify({ error: "offline", message: "Sin conexión" }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const networkPromise = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);
  return cached ?? networkPromise;
}

async function navigationHandler(request) {
  const cache = await caches.open(CACHE_RUNTIME);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    const offline = await caches.match(OFFLINE_URL);
    if (offline) return offline;
    return new Response(
      "<h1>Sin conexión</h1><p>Abrí la app de nuevo cuando recuperes red.</p>",
      { status: 503, headers: { "Content-Type": "text/html" } }
    );
  }
}
