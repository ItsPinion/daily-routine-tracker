# Daily OS — Current release verification

**Verified:** 2026-12-06
**Application version:** 1.0.0 (stable release)
**Storage schema:** v9
**Next.js:** 16.5.0
**Verification scope:** completed v1.0.0 release, hosted CI, GitHub publication, Vercel production deployment, public routes, PWA/offline behavior, and production data portability

## Release-gate result

A clean dependency install and all local release gates completed successfully:

| Gate | Result |
| --- | --- |
| `npm ci` | Pass |
| `npm audit --audit-level=moderate` | Pass — 0 vulnerabilities |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm test` | Pass — 22 test files, 96 tests |
| E2E suite | Pass — 84 passed, 44 intentional opposite-project skips, 0 failed |
| `npm run build` | Pass — 19 static pages generated; service worker generated with 57 precached URLs |
| `npm run test:pwa` | Pass — 1 production offline/PWA workflow |
| `git diff --check` | Pass |

The E2E skips are opposite-project exclusions: desktop-only tests are not repeated in the mobile project, and mobile-only tests are not repeated in the desktop project. They are intentional and not failed tests. The expanded suite includes About, Help, Privacy, first-run onboarding, feedback links, and accessibility checks for all three new routes on desktop and mobile.

## Product and release preparation covered

- Added About, Privacy, and Help routes, and included them in route preloading and PWA precaching.
- Added a first-run Today state that explains creating a routine, scheduling it, and executing the daily plan.
- Added a public user guide and privacy/data-ownership documentation.
- Added repository contribution, security-reporting, and community-conduct policies. The project license is GNU AGPL-3.0-or-later; review covered-work and network-source obligations before publishing.
- Added CHANGELOG.md, a release-readiness audit, and a release/tag/deployment/rollback runbook.
- Updated README with the live product URL, installation guidance, documentation links, and actual application screenshots.
- Replaced the Settings roadmap phase label with application release status and visible product/support links.
- Final release metadata updated to 1.0.0 / Stable; package manifest and lockfile are kept in sync.
- The PWA manifest now uses the central product name and description. It intentionally has no invented version field because the Web App Manifest standard has no application-version property.

## Dependency security

The initial dependency audit reported 17 findings, including two critical. The critical direct dependency was the exact-pinned Next.js 16.3.3 release. Compatible dependency updates removed the transitive findings, and Next.js was updated to 16.5.0. A fresh `npm ci` and `npm audit --audit-level=moderate` now report zero vulnerabilities.

The install still prints a package deprecation warning for ESLint 9.39.5 and an npm install-script approval notice for esbuild/unrs-resolver. Neither produced a test, lint, build, or audit failure; review the ESLint major-version compatibility before a separate tooling upgrade.

## Specific corrections retained

- The data-model migration history documents the complete schema v0→v9 chain, including the v8→v9 notification-preferences migration.
- The August 27, 2026 Phase 0–18 verification report is explicitly historical and continues to describe schema v8 as of that date.
- Notification delivery tests cover unsupported/default permission, granted permission, already-delivered suppression, concurrent in-flight suppression, marking delivery only after success, and retry after a display failure. The scheduler uses `BrowserStorageAdapter` for its delivery ledger.
- Notification-click tests cover closing the notification, focusing and navigating an existing client, opening a new client when no window exists, and safe fallback for absent or unsafe targets.
- The v8→v9 migration has a dedicated test for carrying forward task reminders and the legacy daily-review preference while defaulting new reminder types and times.
- E2E uses a dedicated disposable demo-data fixture; production routine recurrence and weekday unit tests remain unchanged.
- The PWA test runs against a separate production `next start` server. It checks the generated service worker, cache, manifest, click handler, offline navigation, and local write persistence.

## Architecture and runtime limitations

Daily OS remains frontend-only and local-first. No account, hosted database, remote notification service, or cloud synchronization was introduced.

Notifications remain best-effort while the application is open. Delivery depends on browser permission and in-page timers; a suspended page, device sleep, or closed application can delay or prevent a reminder. The service worker handles clicks for notifications that have been displayed, but it does not independently schedule future notifications after the page closes.

The PWA workflow was run in Playwright Chromium against the local production build. A separate post-deployment browser smoke test verified service-worker control and offline navigation on the public production site. These checks are not certification across every physical device or browser. See the production smoke-test results below.

## Publication and production status

- Release commit: d84d50915d5193848bedefe19db0c97e252a7d5e
- Annotated tag: v1.0.0, pointing to the release commit above
- Tag-triggered GitHub Actions CI: successful; all configured gates passed
- GitHub Release: [Daily OS 1.0 — Stable Release](https://github.com/ItsPinion/daily-routine-tracker/releases/tag/v1.0.0)
- Automated Publish GitHub Release workflow: successful; it published only after tag CI passed
- Vercel production deployment: dpl_DFepXD5qHA82WhpuZjJqFNEWyJax, READY, serving the exact release commit
- Stable URL: https://itspinions-daily-routine-tracker.vercel.app
- Rollback target: dpl_C9irkFusfawhau1hsQ3pxoW7N6BP, READY, previous commit 5338638

## Production smoke tests

The stable production URL was checked after deployment:

| Check | Result |
| --- | --- |
| Today, Routines, Data, About, Help, Privacy | HTTP 200 |
| Web app manifest and service worker | HTTP 200 |
| 192 px, 512 px, and SVG icons | HTTP 200 |
| Browser service-worker registration/control | Pass |
| Offline navigation to Help after installation/cache | Pass |
| About shows Daily OS 1.0 and Stable | Pass |
| Production export and import/merge | Pass; schema v9 and synthetic routine restored |
| Browser page errors during production offline smoke | 0 |
| Vercel runtime errors in the selected post-deploy hour | None found |

The production export/import and offline checks used isolated temporary browser contexts with synthetic data. They did not access or modify a real user's browser profile. The previous READY Vercel deployment remains available as the rollback candidate.

## Reproduction

```bash
npm ci
npm audit --audit-level=moderate
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run test:pwa
git diff --check
```
