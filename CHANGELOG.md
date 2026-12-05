# Changelog

Notable changes to Daily OS are documented here.

This project follows Semantic Versioning. Application releases are independent of the browser data schema version.

## [Unreleased]

## [1.0.0] — Stable Release (2026-12-06)

Daily OS 1.0 is the first stable release.

### Added
- Complete local-first routine planning and daily execution workspaces, with first-run onboarding.
- Dedicated About, Help, and Privacy pages; user guide and privacy documentation.
- GNU AGPL-3.0-or-later licensing, contribution/security/community policies, and a documented release/rollback process.

### Changed
- Release status is now Stable and application version is 1.0.0.
- Improved first-run and empty-state guidance, product links, and release documentation.

### Security
- Updated Next.js and compatible dependencies; dependency audit reports zero known vulnerabilities at release preparation.

### Licensing
- Added GNU AGPL-3.0-or-later. Commercial use is allowed; covered modifications and derivative works remain under AGPL terms, including source availability for modified network services.

### Added
- In-app About, Privacy, and Help pages.
- First-run guidance for creating and scheduling the first routine.
- Public user guide and privacy documentation.
- Release-readiness audit and repeatable release process.
- CI verification on version tags.

### Changed
- Corrected package metadata to match the documented 0.18.0 development baseline.
- Updated Next.js to 16.5.0 and refreshed compatible dependencies; npm audit reports zero vulnerabilities.
- Added production-build screenshots for the Today and Routines workspaces.
- Replaced the Settings roadmap phase label with release status.
- Added visible product documentation and feedback links.

## [0.18.0] — Development baseline

- Local-first routine planning and daily task execution.
- Timeline, analytics, goals, projects, weekly reviews, insights, and routine experiments.
- Browser-local persistence with schema migrations and recovery copies.
- JSON export/import, merge/replace workflows, and explicit data clearing.
- Installable offline-first PWA with generated service worker.
- Automated unit, desktop/mobile E2E, accessibility, and PWA verification.
