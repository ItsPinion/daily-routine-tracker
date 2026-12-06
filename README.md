<div align="center">
  <img src="./public/icons/icon.svg" width="88" height="88" alt="Daily OS icon" />
  <h1>Daily OS</h1>
  <p><strong>Plan your day. Execute with intent. Learn from your activity.</strong></p>
  <p>A private, offline-first routine and productivity workspace that runs in your browser.</p>
  <p>
    <a href="https://itspinions-daily-routine-tracker.vercel.app"><strong>Live demo</strong></a>
    · <a href="#quick-start">Quick start</a>
    · <a href="docs/user-guide.md">User guide</a>
    · <a href="https://github.com/ItsPinion/daily-routine-tracker/issues">Report a problem</a>
  </p>
  <p>
    <img src="https://github.com/ItsPinion/daily-routine-tracker/actions/workflows/ci.yml/badge.svg" alt="CI status" />
    <img src="https://img.shields.io/badge/version-1.0.0-5050c5" alt="Version 1.0.0" />
    <img src="https://img.shields.io/badge/status-stable-success" alt="Stable release" />
    <img src="https://img.shields.io/badge/license-AGPL--3.0--or--later-blue" alt="AGPL-3.0-or-later license" />
    <a href="https://github.com/ItsPinion/daily-routine-tracker/releases/tag/v1.0.0"><img src="https://img.shields.io/badge/release-v1.0.0-informational" alt="View Daily OS v1.0.0 release" /></a>
  </p>
</div>

<p align="center">
  <img src="./docs/images/daily-os-dashboard.png" alt="Daily OS Today dashboard showing the daily workspace" width="100%" />
</p>

## What is Daily OS?

Daily OS turns reusable routines into structured daily plans, gives you practical controls to execute that work, and helps you review what actually happened. It brings routines, tasks, focus time, goals, projects, timelines, and evidence-based insights into one workspace.

It is designed for personal use without accounts or cloud dependency. Your records stay in the browser profile where you use the app, and you remain in control of exporting, importing, and deleting them.

## Features

<div align="center">
  <table>
    <tr>
      <td width="50%" valign="top">
        <h3>Plan with routines</h3>
        <p>Create reusable routines, organize tasks, configure schedules and priorities, and generate a plan for each day.</p>
      </td>
      <td width="50%" valign="top">
        <h3>Execute daily work</h3>
        <p>Start, pause, complete, skip, postpone, or reschedule tasks while recording progress, actual time, and notes.</p>
      </td>
    </tr>
    <tr>
      <td width="50%" valign="top">
        <h3>Review your activity</h3>
        <p>Use chronological timelines, daily and weekly reviews, completion metrics, and planned-versus-actual analysis.</p>
      </td>
      <td width="50%" valign="top">
        <h3>Track goals and projects</h3>
        <p>Connect tasks to goals and projects, follow progress, and review recorded effort and activity history.</p>
      </td>
    </tr>
    <tr>
      <td width="50%" valign="top">
        <h3>Learn from patterns</h3>
        <p>Inspect routine experiments and deterministic insights that appear only after defined evidence thresholds are met.</p>
      </td>
      <td width="50%" valign="top">
        <h3>Work offline and own your data</h3>
        <p>Install the PWA, use cached application routes offline, and export or restore browser-local data as JSON.</p>
      </td>
    </tr>
  </table>
</div>

## Quick start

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

Development mode creates demo data when the browser storage is empty. Production starts with an empty workspace.

### Production build

```bash
npm run build
npm run start
```

The build generates the service worker used for offline application navigation. For installation and offline usage, see the [PWA guide](docs/offline-pwa.md).

## Technology stack

| Technology | Role |
| --- | --- |
| Next.js 16 and React 19 | Application routing and UI |
| TypeScript 5 | Strict application and domain types |
| Tailwind CSS 4 | Styling and design tokens |
| Zod 4 | Runtime data validation |
| Radix UI | Accessible interface primitives |
| Recharts and Lucide | Charts and icons |
| Vitest | Unit and integration tests |
| Playwright and axe-core | Browser, PWA, and accessibility tests |
| Browser localStorage | Local persistence |

## Architecture

Daily OS keeps its UI, domain rules, and persistence separate:

```text
Next.js routes and React components
                │
                ▼
          feature actions
                │
                ▼
       domain calculations
                │
                ▼
      validated local repository
                │
                ▼
       BrowserStorageAdapter
                │
                ▼
           localStorage
```

Routine templates generate daily task snapshots. Those snapshots preserve the context of the day they were created for, so changing a routine affects future plans without silently rewriting historical activity.

There is no runtime backend for accounts, scheduling, analytics, storage, or synchronization. The hosted site delivers the application; personal records remain in the local browser profile.

For the full storage contract, data lifecycle, migrations, and recovery behavior, see the [data model](docs/data-model.md) and [backup and recovery guide](docs/data-backups.md).

## Privacy and data ownership

- No account or authentication is required.
- Personal records are stored in browser `localStorage`.
- There is no cloud database or automatic cross-device synchronization.
- You can export and import your application data from the Data workspace.
- Clearing browser site data also removes local records and recovery copies. Export a backup first.

Read the complete [privacy explanation](docs/privacy.md) before using the application with important personal records.

## Testing

The project includes unit, integration, end-to-end, accessibility, and production PWA coverage.

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run test:pwa
```

The current release verification and its scope are documented in [release verification](docs/release-verification.md).

## Documentation

The README is the project overview. Detailed implementation and user documentation lives in `docs/`.

| Guide | What it covers |
| --- | --- |
| [User guide](docs/user-guide.md) | First routine, daily workflow, installation, backup, restore, and troubleshooting |
| [Privacy](docs/privacy.md) | Local storage, network behavior, permissions, and data ownership |
| [Data model](docs/data-model.md) | Schema, entities, relationships, and lifecycle rules |
| [Backups and recovery](docs/data-backups.md) | Export, import, merge, replace, and recovery |
| [Offline PWA](docs/offline-pwa.md) | Manifest, caching, connectivity, and offline navigation |
| [Daily score](docs/daily-score.md) | Score evidence, weights, and calculations |
| [Weekly review](docs/weekly-review.md) | Review methodology and evidence thresholds |
| [Goals](docs/goals.md) · [Projects](docs/projects.md) | Progress and contribution rules |
| [Routine intelligence](docs/routine-intelligence.md) | Pattern thresholds and deterministic suggestions |
| [Routine experiments](docs/routine-experiments.md) | Version attribution and comparison |
| [Planned vs actual](docs/planned-vs-actual.md) | Estimation error and execution analysis |
| [Release verification](docs/release-verification.md) · [Release process](docs/release-process.md) | Quality gates, publishing, deployment, and rollback |
| [Release notes](docs/releases/v1.0.0.md) · [Changelog](CHANGELOG.md) | Stable release details and version history |

For contributors, start with [CONTRIBUTING.md](CONTRIBUTING.md). Review the [architecture and domain docs](docs/) before changing data behavior.

## Contributing and security

Issues and pull requests are welcome. Please read:

- [Contributing guidelines](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Changelog](CHANGELOG.md)

Report bugs and request features through [GitHub Issues](https://github.com/ItsPinion/daily-routine-tracker/issues).

## License

Daily OS is licensed under the [GNU Affero General Public License v3.0 or later](LICENSE) (`AGPL-3.0-or-later`). Commercial use is permitted under the license terms. Modified network-hosted versions must offer users access to the corresponding source code. See the [official license text](https://www.gnu.org/licenses/agpl-3.0.en.html).

---

<div align="center">
  <sub><a href="https://github.com/ItsPinion/daily-routine-tracker/releases/tag/v1.0.0">View Daily OS 1.0.0 — Stable Release</a> · Built by <a href="https://github.com/ItsPinion">ItsPinion</a></sub>
</div>
