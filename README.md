<!--
  Daily OS — GitHub project landing page
  Keep this file focused on product discovery and the developer quickstart.
  Detailed implementation documentation lives in /docs.
-->

<div align="center">
  <img src="./public/icons/icon.svg" width="88" height="88" alt="Daily OS app icon" />

  <h1>Daily OS</h1>

  <p><strong>A private, offline-first workspace for planning routines, executing daily work, and learning from real activity.</strong></p>

  <p>
    <a href="https://itspinions-daily-routine-tracker.vercel.app"><strong>Live demo</strong></a>
    ·
    <a href="#getting-started">Get started</a>
    ·
    <a href="./docs/user-guide.md">User guide</a>
    ·
    <a href="https://github.com/ItsPinion/daily-routine-tracker/issues">Report an issue</a>
  </p>

  <p>
    <a href="https://github.com/ItsPinion/daily-routine-tracker/actions/workflows/ci.yml"><img src="https://github.com/ItsPinion/daily-routine-tracker/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
    <img src="https://img.shields.io/badge/version-1.0.0-blue" alt="Version 1.0.0" />
    <img src="https://img.shields.io/badge/status-stable-success" alt="Stable release" />
    <img src="https://img.shields.io/badge/license-AGPL--3.0--or--later-blue" alt="AGPL-3.0-or-later license" />
  </p>
</div>

---

<p align="center">
  <img src="./docs/images/daily-os-dashboard.png" alt="Daily OS Today dashboard showing the daily workspace" width="100%" />
</p>

## What is Daily OS?

Daily OS turns reusable routines into daily plans, helps you record what actually happened, and uses that history to show timelines, progress, reviews, and routine insights.

It is a frontend-only, local-first application. Your routines and activity records stay in your browser profile; there is no account, cloud database, or cross-device synchronization.

## Features

| Plan | Execute |
| --- | --- |
| Build reusable routines with schedules, recurrence, priorities, and categories. | Generate a daily plan and track completion, partial progress, time, notes, and schedule changes. |
| Preserve historical daily task snapshots when templates change. | Use a persistent focus timer and keep planned time separate from actual activity. |

| Understand | Improve |
| --- | --- |
| Review timelines, daily scores, analytics, and weekly summaries. | Track goals and projects, compare routine versions, and inspect evidence-based patterns. |
| Compare planned and actual activity by category. | Use deterministic insights with explicit evidence thresholds—not AI-generated claims. |

| Own your data | Work offline |
| --- | --- |
| Export JSON, validate imports, merge or replace records, and recover from mistakes. | Install the PWA and use cached application routes and assets without a connection. |
| Keep control of your browser-local data. | The service worker caches application files, not personal records. |

## Product preview

<p align="center">
  <img src="./docs/images/daily-os-routines.png" alt="Daily OS routine builder" width="100%" />
</p>

Daily OS includes dedicated workspaces for Today, Routines, Timeline, Analytics, Goals, Projects, Insights, Experiments, Data, and Settings. See the [user guide](./docs/user-guide.md) for the everyday workflow.

## Getting started

### Requirements

- Node.js 22 or newer
- npm 10 or newer

### Run locally

```bash
git clone https://github.com/ItsPinion/daily-routine-tracker.git
cd daily-routine-tracker
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Development mode seeds demo data when browser storage is empty. Production starts with an empty workspace.

### Production build

```bash
npm run build
npm run start
```

The build generates the service worker and its content-derived cache manifest.

## Technology stack

| Area | Technology |
| --- | --- |
| Application | Next.js 16 App Router, React 19 |
| Language | TypeScript 5 (strict) |
| Styling | Tailwind CSS 4 |
| Validation | Zod 4 |
| UI primitives | Radix UI |
| Charts and icons | Recharts, Lucide React |
| Unit tests | Vitest |
| Browser and PWA tests | Playwright, axe-core |
| Persistence | Browser localStorage |
| Offline support | Generated service worker and web app manifest |

## Architecture

Daily OS keeps UI, domain rules, and persistence separate. Components interact with feature hooks and actions; domain calculations remain deterministic; a validated repository owns the storage boundary.

```text
Next.js routes and React components
                |
                v
         Feature hooks/actions
                |
                v
     Deterministic domain logic
                |
                v
      Validated local repository
                |
                v
       BrowserStorageAdapter
                |
                v
            localStorage
```

Routine templates are mutable. Daily task instances contain frozen snapshots, so changing a template affects future plans without rewriting history.

The application has no runtime backend or API dependency for scheduling, scoring, analytics, storage, authentication, or synchronization. For implementation details, see [architecture and data model documentation](./docs/data-model.md).

## Privacy and data ownership

- Personal records are stored in the browser profile's `localStorage`.
- No account, cloud database, or automatic cross-device sync is provided.
- The service worker caches the application shell and assets, not personal records.
- JSON export is generated in the browser; imports are validated and previewed before confirmation.
- Clearing browser site data can remove active data and local recovery copies. Export a backup before changing browsers or devices.

Read the full [privacy and data ownership explanation](./docs/privacy.md) and [backup and restore guide](./docs/data-backups.md).

## Testing

Run the release checks locally:

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run test:pwa
```

The test suite covers storage validation and migrations, historical snapshot integrity, domain calculations, desktop/mobile workflows, accessibility checks, production builds, and offline PWA behavior.

See the [current release verification](./docs/release-verification.md) for the recorded results and scope. Browser automation targets Chromium desktop and mobile profiles; it is not certification across every browser or physical device.

## Documentation

| Guide | Covers |
| --- | --- |
| [User guide](./docs/user-guide.md) | First routine, daily workflow, installation, backup, restore, troubleshooting |
| [Privacy](./docs/privacy.md) | Local storage, network requests, permissions, deletion, data ownership |
| [Data model](./docs/data-model.md) | Schema, entities, relationships, lifecycle rules |
| [Backups and recovery](./docs/data-backups.md) | Export, import, merge, replace, recovery |
| [Offline and PWA](./docs/offline-pwa.md) | Manifest, service worker, caching, offline navigation |
| [Daily score](./docs/daily-score.md) | Score inputs, weights, and calculations |
| [Weekly review](./docs/weekly-review.md) | Review methodology and evidence thresholds |
| [Routine intelligence](./docs/routine-intelligence.md) | Deterministic pattern detection and suggestions |
| [Routine experiments](./docs/routine-experiments.md) | Version attribution and comparison methodology |
| [Release verification](./docs/release-verification.md) | CI, production checks, verification scope |
| [Release process](./docs/release-process.md) | Prepare, verify, tag, publish, deploy, and rollback |

## Contributing

Issues and pull requests are welcome. Before proposing a change, read [CONTRIBUTING.md](./CONTRIBUTING.md). Security vulnerabilities should be reported according to [SECURITY.md](./SECURITY.md). Community participation follows the [Code of Conduct](./CODE_OF_CONDUCT.md).

- [Open an issue](https://github.com/ItsPinion/daily-routine-tracker/issues)
- [Browse the source](https://github.com/ItsPinion/daily-routine-tracker)

## Release

**Daily OS 1.0.0 — Stable**

See the [v1.0.0 release notes](./docs/releases/v1.0.0.md) and [GitHub Release](https://github.com/ItsPinion/daily-routine-tracker/releases/tag/v1.0.0).

## License

Daily OS is licensed under the [GNU Affero General Public License v3.0 or later](./LICENSE) (AGPL-3.0-or-later). Commercial use is permitted subject to the license's copyleft and network-source requirements. See the license text for the complete terms.

---

<div align="center">
  <sub>Designed and developed by <a href="https://github.com/ItsPinion">ItsPinion</a>.</sub>
</div>
