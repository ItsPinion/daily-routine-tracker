/* Generated after build. Do not edit manually. */
const CACHE_PREFIX = "daily-os-shell-";
const CACHE_NAME = CACHE_PREFIX + "c4fc579427f2";
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [
  "/",
  "/_next/static/5eSi-iQSqfE4lrKtakbop/_buildManifest.js",
  "/_next/static/5eSi-iQSqfE4lrKtakbop/_clientMiddlewareManifest.js",
  "/_next/static/5eSi-iQSqfE4lrKtakbop/_ssgManifest.js",
  "/_next/static/chunks/03op7n4k93s17.css",
  "/_next/static/chunks/05e7amji--_5a.js",
  "/_next/static/chunks/0cz1d0mv5g_q7.js",
  "/_next/static/chunks/0ebl1s2-6ojco.js",
  "/_next/static/chunks/0g8duur3l8bi5.js",
  "/_next/static/chunks/0i54abk9w7e7z.js",
  "/_next/static/chunks/0i_ujapqvd96q.js",
  "/_next/static/chunks/0xq9i3aj5y4lr.js",
  "/_next/static/chunks/0yojtalkcl2j4.js",
  "/_next/static/chunks/0z4a7zmbmy97r.js",
  "/_next/static/chunks/1ciu_ro0r9sk6.js",
  "/_next/static/chunks/1g3wm5of6zard.js",
  "/_next/static/chunks/1p6s-tm_lufv4.js",
  "/_next/static/chunks/1sc5r_mu_e6kt.js",
  "/_next/static/chunks/1vod3h5unwdvx.js",
  "/_next/static/chunks/1xhch5oqaxv04.js",
  "/_next/static/chunks/228zj287cfotq.js",
  "/_next/static/chunks/26evtfu8v1tn6.js",
  "/_next/static/chunks/2fm_dw43ders-.js",
  "/_next/static/chunks/2i51e627rllld.js",
  "/_next/static/chunks/3byuobrkyz9bj.js",
  "/_next/static/chunks/3fntmmi971322.js",
  "/_next/static/chunks/3le81yv4yinhb.js",
  "/_next/static/chunks/3mc6dra1m0098.js",
  "/_next/static/chunks/3p3if39433mdg.js",
  "/_next/static/chunks/3qlm0iewdlg0j.js",
  "/_next/static/chunks/turbopack-04msm49j-xsx_.js",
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

function notificationTarget(data) {
  const url = data && typeof data.url === "string" ? data.url : "/";
  return url.startsWith("/") && !url.startsWith("//") && !url.includes(String.fromCharCode(92)) ? url : "/";
}

async function handleNotificationClick(data, close, clients) {
  close();
  const target = notificationTarget(data);
  const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
  const client = windows.find((candidate) => "focus" in candidate);
  if (client) {
    await client.focus();
    if ("navigate" in client) await client.navigate(target);
    return "focused";
  }
  if (clients.openWindow) await clients.openWindow(target);
  return "opened";
}

self.addEventListener("notificationclick", (event) => {
  event.waitUntil(handleNotificationClick(
    event.notification.data,
    () => event.notification.close(),
    self.clients,
  ));
});
