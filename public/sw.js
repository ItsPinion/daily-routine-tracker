/* Generated after build. Do not edit manually. */
const CACHE_PREFIX = "daily-os-shell-";
const CACHE_NAME = CACHE_PREFIX + "8cd243553cef";
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [
  "/",
  "/_next/static/chunks/0an62658corpo.js",
  "/_next/static/chunks/0cz1d0mv5g_q7.js",
  "/_next/static/chunks/0dag5l5u4-e-0.js",
  "/_next/static/chunks/0ebqal8bp7ehe.js",
  "/_next/static/chunks/0fwsn7qc6n5c8.js",
  "/_next/static/chunks/0g8duur3l8bi5.js",
  "/_next/static/chunks/0i54abk9w7e7z.js",
  "/_next/static/chunks/0wti99ln_14u4.js",
  "/_next/static/chunks/0yojtalkcl2j4.js",
  "/_next/static/chunks/1-5ayhsvjcgtl.js",
  "/_next/static/chunks/1211ipwbuiixt.js",
  "/_next/static/chunks/1u0w5qv7n3jbh.js",
  "/_next/static/chunks/1xhch5oqaxv04.js",
  "/_next/static/chunks/21qfucvvyr61y.css",
  "/_next/static/chunks/228zj287cfotq.js",
  "/_next/static/chunks/238b_do-a8hzm.js",
  "/_next/static/chunks/26evtfu8v1tn6.js",
  "/_next/static/chunks/2i51e627rllld.js",
  "/_next/static/chunks/2qi5hkyt7dsew.js",
  "/_next/static/chunks/2ztonmz8t0q7k.js",
  "/_next/static/chunks/31oma-86w5fqk.js",
  "/_next/static/chunks/3byuobrkyz9bj.js",
  "/_next/static/chunks/3fntmmi971322.js",
  "/_next/static/chunks/3le81yv4yinhb.js",
  "/_next/static/chunks/3mc6dra1m0098.js",
  "/_next/static/chunks/3qlm0iewdlg0j.js",
  "/_next/static/chunks/turbopack-04msm49j-xsx_.js",
  "/_next/static/i9f7A6Oym51zeWhrbrw8A/_buildManifest.js",
  "/_next/static/i9f7A6Oym51zeWhrbrw8A/_clientMiddlewareManifest.js",
  "/_next/static/i9f7A6Oym51zeWhrbrw8A/_ssgManifest.js",
  "/_next/static/media/favicon.2vob68tjqpejf.ico",
  "/analytics",
  "/analytics/planned-vs-actual",
  "/data",
  "/experiments",
  "/file.svg",
  "/globe.svg",
  "/goals",
  "/icons/apple-touch-icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/icon.svg",
  "/insights",
  "/manifest.webmanifest",
  "/next.svg",
  "/offline.html",
  "/projects",
  "/routines",
  "/settings",
  "/timeline",
  "/vercel.svg",
  "/weekly-review",
  "/window.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(PRECACHE_URLS.map(async (url) => {
      const response = await fetch(new Request(url, { cache: "reload" }));
      if (response.ok) await cache.put(url, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map((name) => caches.delete(name)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

async function navigationResponse(request, event) {
  const url = new URL(request.url);
  try {
    const preload = await event.preloadResponse;
    const response = preload || await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(url.pathname, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(url.pathname) || await caches.match(request) || await caches.match("/");
    return cached || await caches.match(OFFLINE_URL);
  }
}

async function assetResponse(request) {
  const cached = await caches.match(request, { ignoreSearch: false });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response("Offline asset unavailable", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

async function rscResponse(request) {
  try {
    return await fetch(request);
  } catch {
    return new Response(null, {
      status: 204,
      headers: {
        "Content-Type": "text/x-component",
        "X-Daily-OS-Offline": "prefetch-skipped",
      },
    });
  }
}

async function connectivityResponse(request) {
  try {
    await fetch(request);
    return new Response(null, {
      status: 204,
      headers: { "X-Daily-OS-Network": "online" },
    });
  } catch {
    return new Response(null, {
      status: 204,
      headers: { "X-Daily-OS-Network": "offline" },
    });
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.searchParams.has("connectivity-probe") && (request.method === "HEAD" || request.method === "GET")) {
    event.respondWith(connectivityResponse(request));
    return;
  }
  if (request.method !== "GET") return;
  if (url.searchParams.has("_rsc") || request.headers.get("RSC") === "1") {
    event.respondWith(rscResponse(request));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(navigationResponse(request, event));
    return;
  }
  event.respondWith(assetResponse(request));
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
