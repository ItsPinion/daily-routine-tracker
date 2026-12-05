# Daily OS — Current release verification

**Verified:** 2026-12-06
**Application version:** 1.0.0 (stable release)
**Storage schema:** v9
**Next.js:** 16.5.0
**Verification scope:** local 1.0.0 preparation, including product pages, first-run guidance, PWA route precaching, repository policy/docs, and dependency security updates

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

The PWA check was performed in Playwright Chromium on the local production server. It is not a certification across all physical devices or browsers. The release candidate is now versioned 1.0.0 / Stable. Production deployment is still pending publication of the verified commit and tag.

## GitHub Actions and production status

The CI workflow runs on pushes to main, pull requests targeting main, manual dispatch, and version tags matching v*. It uses Node.js 22 and runs a clean dependency install, dependency audit, typecheck, lint, unit tests, desktop/mobile E2E tests, production build, and PWA workflow.

The Publish GitHub Release workflow starts on version-tag pushes. It waits for the CI run associated with that exact commit to succeed before creating the GitHub Release from the versioned release notes. A failed or timed-out CI run prevents publication.

The previous Vercel production deployment for commit 5338638 is marked READY and retained as the rollback candidate. The stable Vercel HTTPS domain https://itspinions-daily-routine-tracker.vercel.app is verified and the root page returned HTTP 200 during the audit. The 1.0.0 commit still needs publication, production deployment, and public-route/PWA smoke tests.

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
