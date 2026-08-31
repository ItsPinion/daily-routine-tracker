# Offline and PWA architecture

Daily OS is an installable frontend-only Progressive Web App. No backend, API, or cloud service is required for normal operation.

## Manifest

`/manifest.webmanifest` defines:

- Standalone display mode
- Root start URL and scope
- Application name and short name
- Theme/background colors
- Productivity/lifestyle categories
- 192×192 and 512×512 PNG icons
- 512×512 maskable icon

An Apple touch icon and `appleWebApp` metadata are included.

## Build-aware service worker

After every production build, `scripts/generate-service-worker.mjs` scans `.next/static` and local public assets. It generates `public/sw.js` with a content-derived cache version and an exact precache list.

The current shell includes:

- Every implemented application route
- The manifest
- Offline fallback page
- All hashed JavaScript/CSS build assets
- All local icons and public assets

No external resource is required.

## Caching strategies

- **Page navigation:** network first; on failure use the exact cached route, cached request, cached Today page, or offline fallback.
- **Hashed/static assets:** cache first, then network and runtime cache.
- **Next RSC prefetch while offline:** return a non-error empty response. Persistent app-shell links use full-page navigation so the worker serves cached HTML rather than requiring an RSC payload.

## Updates

- The worker script is served with `no-cache, no-store, must-revalidate`.
- Each build receives a content-derived cache name.
- Installation precaches the new shell and calls `skipWaiting`.
- Activation claims clients and deletes older Daily OS shell caches.

## Runtime manager

`PwaProvider`:

- Registers the worker only in production
- Tracks online/offline state
- Captures browser install prompts
- Tracks standalone installation
- Exposes worker readiness and registration errors
- Forces full cached navigation for same-origin links while offline

## Offline data

Application state remains in `localStorage` under `routine-tracker:data`. The service worker caches only application code and shell assets; it does not copy or transmit personal records.

## Verification

`npm run test:pwa` starts the production build and verifies:

1. Worker registration and control
2. Versioned shell cache with more than 40 entries
3. Standalone manifest and icons
4. Settings reload with the browser network disabled
5. Offline navigation to Routines
6. Routine creation while offline
7. Offline reload with data persistence
8. Offline navigation to Analytics
9. Zero browser console/page errors

## Route preloading and instant mobile switching

The production root layout displays a progress loading screen while it requests every same-origin application route and asks the Next.js router to prefetch each client navigation payload. These requests warm only local application resources. Once the preload gate completes, the unified mobile camera rail can switch pages automatically after horizontal scrolling settles.

When the browser reports offline, automatic rail navigation uses a full same-origin document navigation so the service worker can serve the precached route without an RSC network dependency.

## Connectivity-aware shell routing

Desktop shell links preserve native same-origin `href` values for offline fallback, but reachable-origin clicks are intercepted by the Next.js router so the preloaded root layout is reused without displaying the startup loader again. Connectivity is verified through a service-worker-handled manifest probe; offline probe failures are caught inside the worker and returned as an explicit header, avoiding noisy RSC and network console errors.
