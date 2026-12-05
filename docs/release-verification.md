# Daily OS — Current release verification

**Verified:** 2026-12-05
**Application version:** 0.18.0
**Storage schema:** v9
**Verification scope:** local working tree after notification storage-adapter integration, in-flight delivery deduplication, concurrency regression coverage, and GitHub Actions workflow addition

## Release-gate result

All requested automated gates completed successfully on the local development machine:

| Gate | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm test` | Pass — 22 test files, 96 tests |
| `npm run test:e2e` | Pass — 68 passed, 44 intentional desktop/mobile project skips, 0 failed |
| `npm run build` | Pass — 16 static pages generated; service worker generated with 55 precached URLs |
| `npm run test:pwa` | Pass — 1 production offline/PWA workflow |

The E2E skips are opposite-project exclusions: desktop-only tests are not repeated in the mobile project, and mobile-only tests are not repeated in the desktop project. They are intentional and not failed tests.

## Specific corrections covered

- The data-model migration history now documents the complete schema v0→v9 chain, including the v8→v9 notification-preferences migration.
- The August 27, 2026 Phase 0–18 verification report is explicitly marked historical and continues to describe schema v8 as of that date. It is no longer presented as the latest verification.
- The README points to this report for current release-gate results.
- Notification scheduling continues to be tested independently. Delivery tests cover unsupported/default permission, granted permission, already-delivered suppression, concurrent in-flight suppression, marking delivery only after success, and retry after a display failure. The scheduler now reads and writes its delivery ledger through `BrowserStorageAdapter`; it no longer accesses `localStorage` directly.
- Notification-click tests cover closing the notification, focusing and navigating an existing client, opening a new client when no window exists, and safe fallback for absent or unsafe targets. The production PWA browser test also exercises the generated service-worker click-handler implementation.
- The v8→v9 migration has a dedicated test for carrying forward task reminders and the legacy daily-review preference while defaulting the new reminder types and times.
- E2E no longer overrides `Date.prototype.getUTCDay()`. It uses a dedicated, disposable demo-data fixture with recurrence broadened for workflow consistency; production routine recurrence and its weekday unit tests remain unchanged.
- The `test:pwa` script now points to an actual production Playwright config and runs against a separate `next start` server on port 3102. The PWA test checks the generated service worker, cache, manifest, click handler, offline navigation, and local write persistence.

## Architecture and runtime limitations

Daily OS remains frontend-only and local-first. The changes above add tests and verification wiring; they do not add a remote notification service or background scheduler.

Notifications remain best-effort while the application is open. Delivery depends on browser permission and in-page timers; a suspended page, device sleep, or closed application can delay or prevent a reminder. The service worker handles clicks for notifications that have been displayed, but it does not independently schedule future notifications after the page closes. The automated tests verify the delivery logic and click behavior; they cannot guarantee operating-system notification delivery across every browser, device, and power state.

The PWA check was performed in Playwright Chromium on the local production server. It is not a certification across all physical devices or browsers.

## GitHub Actions status

A CI workflow is now defined at `.github/workflows/ci.yml`. It runs on pushes to `main`, pull requests targeting `main`, and manual dispatch. The workflow installs Node.js 22 dependencies and Playwright Chromium, then runs the same six release gates listed above.

The preceding pushed commit `bdee824` has no associated push-triggered GitHub Actions run (queried from GitHub on 2026-12-05). The workflow was added after that commit, so a hosted CI result cannot be claimed from this local verification. A push containing `.github/workflows/ci.yml` is required to trigger the first hosted run. Until that run completes, hosted CI status remains unverified.

## Reproduction

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run test:pwa
```
