<div align="center">
  <img src="./public/icons/icon.svg" width="96" height="96" alt="Daily OS application icon" />
  <h1>Daily OS</h1>
  <p><strong>A private, offline-first workspace for planning routines, executing daily work, and learning from real activity.</strong></p>
  <p>Frontend only · Local-first · Installable PWA · No account · No cloud · No API dependency</p>
  <p><a href="https://itspinions-daily-routine-tracker.vercel.app">Open the live app</a> · <a href="https://github.com/ItsPinion/daily-routine-tracker">Source code</a> · <a href="https://github.com/ItsPinion/daily-routine-tracker/issues">Report a bug</a></p>
  <p><img src="https://github.com/ItsPinion/daily-routine-tracker/actions/workflows/ci.yml/badge.svg" alt="CI status" /></p>
</div>

---

Daily OS turns reusable routines into frozen daily plans, provides practical task-execution controls, and derives timelines, scores, reviews, goals, project progress, and routine insights from records stored only in the browser.

It is designed as a serious personal productivity application rather than a collection of mock dashboards. Actions persist, charts use stored records, historical task snapshots remain reproducible, and the interface continues working offline after installation.

## Contents

- [Why Daily OS](#why-daily-os)
- [Live product](#live-product)
- [Screenshots](#screenshots)
- [Key capabilities](#key-capabilities)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Production and PWA usage](#production-and-pwa-usage)
- [Application workspaces](#application-workspaces)
- [Data ownership and recovery](#data-ownership-and-recovery)
- [Privacy and support](#privacy-and-support)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Technology](#technology)
- [Testing and quality](#testing-and-quality)
- [Available scripts](#available-scripts)
- [Documentation](#documentation)
- [Repository policies](#repository-policies)
- [Known limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)
- [Release information](#release-information)

## Why Daily OS

Many routine applications either store only a mutable checklist or require an account and hosted service. Daily OS follows a different model:

- **Plan once, materialize safely.** Reusable routine templates generate one immutable daily plan for a date.
- **Preserve history.** Editing a routine changes future days without rewriting past task instances.
- **Record what actually happened.** Partial progress, time, notes, postponements, skips, missed work, and reschedules remain explicit.
- **Calculate from evidence.** Scores, charts, patterns, goals, and reviews come from persisted local records.
- **Stay private and portable.** The complete application document can be exported, validated, merged, replaced, or cleared by the user.
- **Keep working offline.** Application routes and local assets are precached for installed use without an internet connection.

## Live product

Use Daily OS at **[itspinions-daily-routine-tracker.vercel.app](https://itspinions-daily-routine-tracker.vercel.app)**. The hosted app is served over HTTPS and can be installed as a PWA in supported browsers.

Daily OS is local-first: the hosted site delivers application code, while your routines and activity records remain in the browser profile where you use it. Export a backup before clearing browser site data or moving to another device.

## Screenshots

**Today — first-run guidance**

![Daily OS Today workspace](docs/images/daily-os-dashboard.png)

**Routine builder**

![Daily OS routine builder](docs/images/daily-os-routines.png)

## Key capabilities

### Plan

- Create routines from College Day, Weekend, Exam Day, Project Day, or Custom templates.
- Configure task times, durations, priorities, categories, recurrence, quantities, and descriptions.
- Link routine tasks to projects and goals.
- Activate, deactivate, reorder, version, or safely delete routines.
- Select a default routine and calendar week convention.

### Execute

- Generate one recurrence-aware daily plan per local date.
- Start, pause, resume, complete, reopen, skip, miss, postpone, or reschedule work.
- Record percentage or quantity progress, actual duration, and notes.
- Use a single refresh-safe focus timer that remains available across navigation.
- Keep original planned times separate from operational schedule adjustments.

### Understand

- Compare planned and actual activity on a chronological daily timeline.
- Review daily, weekly, and monthly completion, time, consistency, and accuracy.
- Inspect a transparent daily score with evidence-aware component weights.
- Review the previous completed week with honest insufficient-data states.
- Separate estimation error from execution shortfall by category.

### Improve

- Track manual, linked-task, or combined goal progress.
- Follow project completion, recorded effort, task counts, and activity history.
- Capture immutable routine versions and compare attributed date ranges.
- Surface deterministic routine patterns only after fixed evidence thresholds are met.
- Label recorded facts, calculated metrics, statistical patterns, and suggestions separately.

### Own the data

- Export the complete application document as JSON.
- Stage imports through parsing, migration, validation, record counts, and collision preview.
- Merge or replace only after explicit confirmation.
- Create recovery copies before imports, migrations, and destructive clearing.
- Detect corrupt storage without silently overwriting the original value.

### Personalize and navigate

- Choose light, dark, or system-following appearance.
- Select 12-hour or 24-hour time display.
- Configure task, routine, daily-planning, and weekly-review notifications with local delivery and explicit browser permission.
- Navigate on mobile with a floating curved camera-style dock.
- Swipe the dock horizontally; when an icon snaps into the center, its page opens automatically.
- Use client-side desktop navigation after startup, without remounting the application or preload screen.

## How it works

```text
Routine templates
       │
       │ generate once for a local date
       ▼
Daily plan ── owns ──► immutable daily task snapshots
       │                         │
       │                         ├─ status history
       │                         ├─ actual time and quantity
       │                         ├─ notes and schedule changes
       │                         └─ project/goal labels at generation time
       │
       ├─► Today dashboard and focus timer
       ├─► planned-versus-actual timeline
       ├─► daily score and analytics
       ├─► weekly review and routine intelligence
       └─► project, goal, and experiment contributions
```

Routine tasks are mutable templates. Daily task instances contain frozen snapshots. This distinction allows the application to evolve future routines while keeping historical reports reproducible.

All business calculations run in the browser. Next.js performs build-time prerendering, but no runtime backend performs scheduling, scoring, analytics, storage, authentication, or synchronization.

## Getting started

### Requirements

- Node.js 22 or newer (same major version used by CI)
- npm 10 or newer
- A modern browser with `localStorage`

### Install and run in development

```bash
git clone https://github.com/ItsPinion/daily-routine-tracker.git
cd daily-routine-tracker
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Development mode creates demo data when storage is empty: one routine, seven routine tasks, one project, and one goal. Production starts with a valid empty workspace.

### Create a production build

```bash
npm run build
npm run start
```

`npm run build` also runs the post-build service-worker generator. The generated worker contains a content-derived cache name and an exact list of local routes and hashed assets.

## Production and PWA usage

On initial production startup, Daily OS displays a progress screen while it:

1. Requests every same-origin application route.
2. Asks the Next.js router to prefetch client navigation payloads.
3. Waits for the initial route set to be ready.
4. Reveals the workspace for immediate client-side switching.

The loading screen does **not** reappear during normal online sidebar or camera-dock navigation. It appears again only after a real document reload, such as a manual browser refresh.

### Install the application

1. Serve the production build from `localhost` or HTTPS.
2. Open **Settings → Offline app**.
3. Use the install action when offered, or the browser’s install/Add to Home Screen command.
4. Wait until the offline cache reports ready.

Install prompts are controlled by the browser and may be suppressed inside embedded previews. Installation is not required for local persistence, but the service worker is required for reliable offline startup and cross-route navigation.

### Offline behavior

- Every application route, local icon, public asset, and hashed build asset is precached.
- Page navigation uses a cached route when the network is unavailable.
- A service-worker-managed connectivity probe selects client routing online and native cached navigation offline.
- Personal records remain in `localStorage`; the service worker caches application code, not user data.
- Mobile scroll-settled navigation falls back to cached full-document navigation when offline.

## Application workspaces

| Workspace | Route | Purpose |
| --- | --- | --- |
| Today | `/` | Generate and execute the current daily plan |
| Routines | `/routines` | Build reusable routines and task templates |
| Timeline | `/timeline` | Compare original plans with actual and adjusted activity |
| Analytics | `/analytics` | Inspect daily, weekly, and monthly metrics |
| Planned vs actual | `/analytics/planned-vs-actual` | Separate time-estimation error from delivery |
| Weekly review | `/weekly-review` | Review the previous completed week |
| Goals | `/goals` | Track manual and task-linked outcomes |
| Projects | `/projects` | Follow project progress, effort, and activity |
| Insights | `/insights` | View evidence-thresholded routine patterns |
| Experiments | `/experiments` | Compare immutable routine versions by date range |
| Data | `/data` | Export, import, recover, or clear local data |
| Settings | `/settings` | Configure appearance, planning, time, and offline behavior |
| About | `/about` | Product identity, release information, and credits |
| Help | `/help` | First routine, daily workflow, installation, backups, and troubleshooting |
| Privacy | `/privacy` | Local data ownership, network behavior, and browser permissions |

## Data ownership and recovery

### Storage contract

| Item | Value |
| --- | --- |
| Primary storage key | `routine-tracker:data` |
| Current schema | `9` |
| Format | JSON-compatible application document |
| Runtime validation | Zod schemas plus relationship checks |
| Direct `localStorage` access | Isolated to `BrowserStorageAdapter` |
| Cloud copy | None |
| Account or authentication | None |

### Historical integrity

Daily OS enforces the following rules:

- Existing daily task instances are never rewritten when a routine changes.
- A daily plan freezes the task-instance IDs for its date.
- Historical snapshots retain routine, project, and goal labels.
- Routine version date ranges cannot overlap.
- Live relationships are validated; historical soft references may outlive deleted entities.
- Displayed metrics are derived from stored plans, instances, logs, goals, projects, and versions.

### Recovery copies

Recovery values use timestamped keys such as:

```text
routine-tracker:recovery:corrupt:TIMESTAMP
routine-tracker:recovery:migration:TIMESTAMP
routine-tracker:recovery:pre-import:TIMESTAMP
routine-tracker:recovery:pre-clear:TIMESTAMP
```

Corrupt primary data is left untouched whenever possible. The repository becomes write-protected and the interface displays a storage-health warning instead of silently resetting the document.

### Back up before clearing browser data

Browser site-data controls remove the main document and recovery keys together. Export a JSON backup from the **Data** workspace before clearing site data, changing browser profiles, or moving to another device.

## Privacy and support

Daily OS stores personal records in browser `localStorage`. It does not require an account, operate a cloud database for user records, or synchronize between devices. Read the [privacy explanation](docs/privacy.md) for storage, network, permission, and data deletion details.

For practical instructions, use the in-app [Help guide](/help) or the [public user guide](docs/user-guide.md). To report a reproducible bug or request a feature, use [GitHub Issues](https://github.com/ItsPinion/daily-routine-tracker/issues). Contributions should follow [CONTRIBUTING.md](CONTRIBUTING.md), security issues should follow [SECURITY.md](SECURITY.md), and project participation follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Architecture

Daily OS uses a layered frontend architecture:

```text
Next.js routes and React components
                │
                ▼
        feature hooks/actions
                │
                ▼
  deterministic domain calculations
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

### Important boundaries

- UI components do not access `localStorage` directly.
- The repository validates documents before reads and writes.
- Migrations run sequentially and retain pre-migration recovery copies.
- Feature calculations are deterministic and have no API dependency.
- Derived scores and goal/project progress are synchronized without rewriting immutable snapshots.
- Native same-origin links remain available as service-worker offline fallbacks.
- Online shell navigation uses the preloaded Next.js client router.

## Project structure

```text
.
├── docs/                       # Architecture and feature methodology
├── e2e/                        # Desktop and mobile Playwright workflows
├── examples/import/            # Valid, invalid, and schema import examples
├── public/                     # Icons, offline fallback, generated service worker
├── pwa-e2e/                    # Production offline/PWA verification
├── scripts/                    # Service worker, icon, and example generators
└── src/
    ├── app/                    # Statically prerendered application routes
    ├── components/
    │   ├── analytics/          # Analytics, reviews, and insights
    │   ├── dashboard/          # Today and score surfaces
    │   ├── goals/              # Goal workspace and forms
    │   ├── layout/             # Desktop shell and mobile camera dock
    │   ├── navigation/         # Initial all-route preload gate
    │   ├── projects/           # Project workspace and forms
    │   ├── pwa/                # Service-worker and connectivity manager
    │   ├── routine/            # Routine builder and experiments
    │   ├── settings/           # Settings and data management
    │   ├── storage/            # React storage boundary and effects
    │   ├── tasks/              # Execution, timer, and timeline UI
    │   └── ui/                 # Reusable accessible primitives
    ├── hooks/                  # UI-facing feature hooks
    ├── lib/                    # Domain logic, storage, migrations, analytics
    └── types/                  # Application and storage contracts
```

## Technology

| Area | Technology |
| --- | --- |
| Application | Next.js 16 App Router, React 19 |
| Language | Strict TypeScript 5 |
| Styling | Tailwind CSS 4 and local design tokens |
| Validation | Zod 4 |
| Accessible primitives | Radix UI |
| Charts | Recharts |
| Icons | Lucide React |
| Unit/integration testing | Vitest |
| Browser/PWA testing | Playwright |
| Accessibility automation | axe-core for Playwright |
| Persistence | Browser `localStorage` |
| Offline shell | Generated service worker and web app manifest |

No external font, image, analytics, AI, authentication, database, or cloud synchronization service is required during normal operation.

## Testing and quality

The project includes automated coverage for:

- Storage validation, migrations, corruption handling, and import examples
- Immutable daily snapshots and relationship integrity
- Routine, task, goal, project, timer, experiment, and settings actions
- Analytics, scoring, reviews, intelligence, and planned-versus-actual calculations
- Desktop and mobile user workflows
- Client-side shell navigation without document reloads
- Horizontal scroll-settled mobile navigation
- WCAG A/AA route scans in light and dark themes
- 320 px overflow and focus behavior
- Production manifest, service worker, route preloading, offline writes, reloads, and navigation

Run the complete release gate:

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run test:pwa
```

The current release-gate record is available in [`docs/release-verification.md`](docs/release-verification.md). The [Phase 0–18 report](docs/phase-0-18-verification.md) is retained as a historical August 27, 2026 record and does not describe the current schema-v9 release.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create the optimized static build and generate `public/sw.js` |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm run lint` | Run ESLint |
| `npm test` | Run all Vitest suites once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run desktop and mobile Playwright workflows |
| `npm run test:pwa` | Run the production offline/PWA workflow |
| `npm run generate:import-examples` | Regenerate import examples |
| `npm run generate:pwa-icons` | Regenerate local PWA icons |

## Documentation

| Document | Subject |
| --- | --- |
| [`data-model.md`](docs/data-model.md) | Schema v9 entities, relationships, and lifecycle rules |
| [`daily-score.md`](docs/daily-score.md) | Daily score evidence, weights, and calculations |
| [`weekly-review.md`](docs/weekly-review.md) | Weekly review methodology and thresholds |
| [`goals.md`](docs/goals.md) | Goal modes and linked contribution rules |
| [`projects.md`](docs/projects.md) | Project progress and activity calculations |
| [`focus-timer.md`](docs/focus-timer.md) | Persistent timer semantics |
| [`routine-intelligence.md`](docs/routine-intelligence.md) | Pattern thresholds and deterministic suggestions |
| [`routine-experiments.md`](docs/routine-experiments.md) | Routine version attribution and comparison |
| [`planned-vs-actual.md`](docs/planned-vs-actual.md) | Estimation and delivery analysis |
| [`data-backups.md`](docs/data-backups.md) | Export, import, merge, replace, and recovery |
| [`settings.md`](docs/settings.md) | Local preferences and display behavior |
| [`offline-pwa.md`](docs/offline-pwa.md) | Manifest, caching, connectivity, and preload architecture |
| [`final-polish.md`](docs/final-polish.md) | Accessibility and responsive interaction behavior |
| [`release-verification.md`](docs/release-verification.md) | Current release-gate results and known verification limitations |
| [`user-guide.md`](docs/user-guide.md) | First routine, daily workflow, installation, backup, restore, and troubleshooting |
| [`privacy.md`](docs/privacy.md) | Local storage, network behavior, permissions, and data ownership |
| [`release-readiness-audit.md`](docs/release-readiness-audit.md) | 1.0.0 baseline audit and remaining launch work |
| [`release-process.md`](docs/release-process.md) | Repeatable prepare, verify, tag, publish, deploy, and rollback process |
| [`phase-0-18-verification.md`](docs/phase-0-18-verification.md) | Historical August 27, 2026 Phase 0–18 verification (schema v8) |
| [`release-history.md`](docs/release-history.md) | Detailed implementation milestones |

## Repository policies

- [Contributing guidelines](CONTRIBUTING.md)
- [Security vulnerability reporting](SECURITY.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Changelog](CHANGELOG.md)

**License:** [GNU Affero General Public License v3.0 or later](LICENSE) (AGPL-3.0-or-later). Commercial use is permitted, but distributed modified or derivative works covered by the license must be released under the same license, and modified network-hosted versions must offer users access to the corresponding source. See the [official license text](https://www.gnu.org/licenses/agpl-3.0.en.html). This applies to covered works incorporating this code; it does not automatically relicense independent software merely because it interoperates with Daily OS or is inspired by it.

## Known limitations

- There is no cloud synchronization or automatic transfer between browsers or devices.
- Clearing browser site data removes active data and local recovery copies.
- Notifications are best-effort browser notifications. They require explicit permission and the app to have been opened; browser timers may be delayed while the page is suspended, the device sleeps, or the app is closed.
- PWA installation UI varies by browser and may be hidden in embedded previews.
- Automated browser coverage currently targets Chromium desktop and mobile profiles.
- Routine intelligence uses fixed local statistical rules. It is not an AI service and does not make causal claims.
- Very large histories remain constrained by the browser’s `localStorage` quota.

## Troubleshooting

### The old interface still appears after an update

The installed service worker may still be replacing the previous cache. Refresh once or close and reopen the installed application. Avoid clearing site data unless you have exported a backup.

### The loading screen appears during every navigation

Use the current production build and service worker. Normal online shell navigation is client-side after the initial route preload. A manual browser refresh intentionally performs the preload gate again.

### The install button is unavailable

Use `localhost` or HTTPS and check the browser’s own install/Add to Home Screen menu. Embedded previews commonly suppress install prompts.

### Local data reports corruption

Do not repeatedly overwrite or clear the browser storage. Daily OS preserves the original value, creates a recovery copy when possible, and enables write protection. Export or inspect recovery data before destructive action.

### Playwright cannot find Chromium

```bash
npx playwright install chromium
npx playwright install-deps chromium
```

## Release information

| Item | Value |
| --- | --- |
| Application version | 1.0.0 |
| Release status | Stable |
| Release title | Daily OS 1.0 — Stable Release |
| Stable release | `1.0.0` |
| Git tag | `v1.0.0` |
| Storage schema | `9` |
| Score algorithm | `v2` |
| Runtime model | Frontend-only, local-first PWA |

Release notes are available in [`docs/releases/v1.0.0.md`](docs/releases/v1.0.0.md). Detailed milestone history is available in [`docs/release-history.md`](docs/release-history.md). For release and rollback procedures, see [`docs/release-process.md`](docs/release-process.md).
