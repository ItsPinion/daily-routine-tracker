import { createHash } from "node:crypto";
import { readdir, stat, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";

const root = resolve(process.cwd());
const nextStatic = join(root, ".next", "static");
const publicDirectory = join(root, "public");
const output = join(publicDirectory, "sw.js");
const routes = [
  "/",
  "/routines",
  "/timeline",
  "/analytics",
  "/analytics/planned-vs-actual",
  "/data",
  "/experiments",
  "/goals",
  "/insights",
  "/projects",
  "/settings",
  "/weekly-review",
  "/manifest.webmanifest",
  "/offline.html",
];

async function files(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) result.push(...(await files(path)));
    else result.push(path);
  }
  return result;
}

const staticFiles = await files(nextStatic);
const publicFiles = (await files(publicDirectory)).filter(
  (path) => path !== output && !path.endsWith(".map"),
);
const assetUrls = [
  ...staticFiles.map(
    (path) => `/_next/static/${relative(nextStatic, path).split(sep).join("/")}`,
  ),
  ...publicFiles.map(
    (path) => `/${relative(publicDirectory, path).split(sep).join("/")}`,
  ),
];
const uniqueUrls = [...new Set([...routes, ...assetUrls])].sort();
const versionInput = await Promise.all(
  [...staticFiles, ...publicFiles].map(async (path) => {
    const metadata = await stat(path);
    return `${relative(root, path)}:${metadata.size}:${metadata.mtimeMs}`;
  }),
);
const serviceWorkerRevision = "5";
const version = createHash("sha256")
  .update(`${serviceWorkerRevision}|${versionInput.join("|")}`)
  .digest("hex")
  .slice(0, 12);

const source = `/* Generated after build. Do not edit manually. */
const CACHE_PREFIX = "daily-os-shell-";
const CACHE_NAME = CACHE_PREFIX + ${JSON.stringify(version)};
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = ${JSON.stringify(uniqueUrls, null, 2)};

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
`;

await writeFile(output, source);
console.log(
  `Generated public/sw.js (${version}) with ${uniqueUrls.length} precached URLs`,
);
