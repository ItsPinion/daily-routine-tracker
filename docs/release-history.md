# Daily OS release history

Daily OS was built incrementally across nineteen roadmap milestones. This archive preserves the detailed implementation history while the main README focuses on the product, setup, architecture, and operating model.

## Release milestones

### Phase 0 — foundation

- Next.js App Router, React, and strict TypeScript
- Tailwind CSS design tokens and shadcn-style UI primitives
- Responsive application shell
- Isolated `localStorage` adapter and repository
- Runtime validation with Zod
- Corruption recovery copies and write protection
- Typed read/update/upsert/delete operations
- Validated JSON import/export and merge/replace support in the data layer
- Development-only demo seed data

### Phase 1 — data model

- Typed routines, task templates, daily instances, logs, projects, goals, and settings
- Strict live relationships between routines, tasks, projects, and goals
- Immutable daily task snapshots with historical entity labels
- Quantity progress, reschedule chains, and status audit history
- Transparent, versioned daily-score breakdown structure
- Schema v2 with a tested v1 → v2 migration
- Factories for safe daily task snapshot and instance creation
- Detailed relationship and lifecycle documentation in [`docs/data-model.md`](data-model.md)

### Phase 2 — routine builder

- Create routines from College Day, Weekend, Exam Day, Project Day, or Custom templates
- Edit, activate/deactivate, make default, and safely delete routines
- Add, edit, delete, and reorder routine tasks
- Configure schedule, estimated duration, category, priority, tracking type, and descriptions
- Configure quantity targets, recurrence rules, and optional project/goal links
- Responsive desktop and mobile builder UI with accessible dialogs and confirmations
- Browser-level persistence flows tested with Playwright

### Phase 3 — Today dashboard

- Idempotent daily-plan generation from the applicable active/default routine
- Recurrence-aware task instantiation with immutable historical snapshots
- Current date and live local clock
- Completion, remaining, partial, missed, planned-time, and tracked-time metrics
- Current-focus and upcoming-task views
- One-click start, complete, and reopen actions with status audit history
- Schema v3 with tested migration of existing history into one plan per date
- Refresh persistence and browser-runtime coverage

### Phase 4 — task execution

- Start, pause, resume, complete, reopen, skip, and mark missed
- Quantity and percentage-based partial completion
- Persisted notes and manually adjustable actual duration
- Active-segment duration accounting across pause/resume and refresh
- Same-day postponement with immutable planned times
- Cross-date rescheduling with linked source/destination records
- Destination daily-plan creation and mixed-plan handling
- Schema v4 with a tested v3 → v4 migration
- Detailed responsive task dialog with recent status history

### Phase 5 — daily timeline

- Dedicated `/timeline` route with historical date navigation
- Dual chronological lanes for original plan and actual/adjusted activity
- Recorded execution blocks, live active tasks, schedule overrides, and outcome markers
- Planned time, recorded time, completion, and schedule-change summaries
- Detailed per-task planned-vs-actual comparison and duration deviation
- Flexible/unscheduled task handling
- Responsive desktop and mobile timeline layouts

### Phase 6 — analytics

- Dedicated `/analytics` route with daily, weekly, and monthly modes
- Completion, outcome, priority, duration, deviation, and planning-accuracy metrics
- Weekly productive time, scores, best/worst days, and category consistency
- Monthly completion trends, 80%-threshold consistency, calendar heatmap, and goal progress
- Planned-vs-actual, category performance, trend, and tracked-time distribution charts
- Explicit insufficient-data handling; category consistency requires two recorded days
- All aggregations and charts use local persisted records

### Phase 7 — daily score

- Versioned local scoring algorithm with a persisted component breakdown
- Completion, priority, time-adherence, planning-accuracy, and consistency factors
- Evidence requirements for each factor; unavailable values are never invented
- Automatic weight normalization across available factors
- Automatic current and historical score synchronization
- Explanations, effective weights, and factor progress on Today and Analytics
- Existing daily reflection fields are preserved during score updates
- Full algorithm documentation in [`docs/daily-score.md`](daily-score.md)

### Phase 8 — weekly review

- Dedicated `/weekly-review` route defaulting to the previous completed week
- Average completion, completed/total tasks, productive time, deep-work proxy, score, and planning accuracy
- Best and needs-attention categories requiring at least two recorded days
- Seven-day completion/score trend and category performance chart
- Day-by-day completion, tracked time, and score details
- Recorded facts, calculated metrics, and observations labeled by evidence type
- Explicit insufficient-data reasons; no unsupported conclusions
- Historical week navigation with a latest-completed-week boundary
- Responsive desktop and mobile review layouts
- Review methodology documented in [`docs/weekly-review.md`](weekly-review.md)

### Phase 9 — goals

- Dedicated `/goals` workspace with create, edit, filter, and safe delete flows
- Manual, linked-task, and combined progress modes
- Automatic contribution from tracked hours/minutes, completed tasks/sessions, and matching quantity units
- Persisted manual/linked source breakdown and contribution history
- Deadline, status, project association, and progress visualization
- Automatic cached-progress synchronization for reproducible analytics/exports
- Safe live-template unlinking while historical snapshots remain unchanged
- Schema v5 migration preserving existing goal values as manual progress
- Contribution rules documented in [`docs/goals.md`](goals.md)

### Phase 10 — projects

- Dedicated `/projects` workspace with create, edit, filter, and safe delete flows
- Manual progress and linked task-completion progress modes
- Recorded time, completed/total tasks, linked templates, and last-activity metrics
- Immutable activity history from project-linked daily task snapshots
- Automatic cached project-progress synchronization
- Project association already available in the Routine Builder task editor
- Safe unlinking of live tasks/goals while historical project snapshots remain unchanged
- Schema v6 migration preserving any existing project progress as manual progress
- Progress methodology documented in [`docs/projects.md`](projects.md)

### Phase 11 — focus timer

- Single persistent global timer linked to a daily task instance
- Start, pause, resume, stop, and complete controls
- Automatic active-segment settlement into actual task duration
- Cross-route floating timer controls
- Refresh-safe elapsed time derived from persisted timestamps
- One-active-timer enforcement with automatic previous-task pause
- Stop preserves existing task progress; complete records 100%
- Schema v7 migration that adopts an existing in-progress task
- Desktop and mobile cross-navigation timer coverage
- Timer semantics documented in [`docs/focus-timer.md`](focus-timer.md)

### Phase 12 — routine intelligence

- Dedicated `/insights` workspace calculated entirely from local records
- Recorded facts, calculated metrics, statistical patterns, and suggestions labeled separately
- Repeated-task planned-versus-actual duration analysis
- Two-hour postponement-window analysis
- Lighter-versus-fuller workload completion comparison
- Fixed sample and meaningful-difference thresholds
- Readiness indicators showing what additional history is required
- Suggestions generated only from qualifying patterns
- Explicit no-causality and no-AI-API messaging
- Desktop and mobile evidence rendering
- Methodology documented in [`docs/routine-intelligence.md`](routine-intelligence.md)

### Phase 13 — routine experiments

- Dedicated `/experiments` workspace with routine selection
- Immutable routine and task-template version snapshots
- Non-overlapping effective date ranges and sequential version numbers
- Automatic historical and future daily-plan attribution by date
- Version capture, notes editing, and safe latest-version removal
- Completion, consistency, productive time, accuracy, score, and task metrics per version
- Baseline-versus-candidate comparison with fixed evidence thresholds
- Improved, declined, mixed, and insufficient verdicts without causal claims
- Schema v8 migration that leaves old history explicitly unversioned
- Unified horizontal mobile navigation for secondary workspaces
- Methodology documented in [`docs/routine-experiments.md`](routine-experiments.md)

### Phase 14 — planned versus actual

- Dedicated `/analytics/planned-vs-actual` view linked from Analytics
- Last 7, 30, 90 days, and all-history ranges
- Category planned time, actual time, deviation, accuracy, completion, and delivery
- Grouped planned-versus-actual chart and detailed comparison table
- Duration estimation separated from execution shortfall
- Quantity delivery can represent work above target
- Thresholded underestimation, overestimation, under-delivery, and over-delivery observations
- Rescheduled source de-duplication while retaining recorded work
- Honest no-data and below-threshold states
- Methodology documented in [`docs/planned-vs-actual.md`](planned-vs-actual.md)

### Phase 15 — data export and import

- Dedicated `/data` workspace for all local data operations
- Complete JSON backup download with dated filename
- Staged import parsing, migration, schema validation, and record counts
- Stable-ID collision preview before merge
- Explicit merge and replace confirmation dialogs
- Invalid/future/incompatible backup rejection before writes
- Pre-import and pre-clear timestamped recovery copies
- Typed `CLEAR ALL DATA` confirmation
- 20 MB import safety limit and unified mobile navigation
- Persistent download-again and view/copy-JSON fallbacks for sandboxed browsers
- Valid, invalid, and JSON Schema examples in [`examples/import/`](../examples/import/IMPORT_FORMAT.md)
- Behavior documented in [`docs/data-backups.md`](data-backups.md)

### Phase 16 — settings

- Dedicated `/settings` workspace with immediate local persistence
- Light, dark, and system-following themes using local design tokens
- Validated default routine selection
- Monday/Sunday week-start preferences
- Locale-aware 12-hour and 24-hour display modes
- Task and daily-review notification preferences without premature permission requests
- Anchored export, import, and clear-data controls through the canonical Data workspace
- Approximate storage size, record count, schema, namespace, and document timestamps
- Application version, roadmap phase, and no-cloud status
- Desktop navigation and a unified camera-style mobile rail
- Behavior documented in [`docs/settings.md`](settings.md)

### Phase 17 — offline PWA

- Installable standalone web app manifest
- 192px, 512px, maskable, and Apple touch icons bundled locally
- Production-only service-worker registration and install-prompt handling
- Post-build generator precaching every route and exact hashed asset
- Network-first page navigation with cached/offline fallback
- Cache-first static assets and versioned stale-cache cleanup
- Offline-safe native app-shell navigation without RSC dependency
- Offline reload, cross-route navigation, and local writes verified in production
- Settings install/cache/connectivity status and mobile offline indicator
- Architecture documented in [`docs/offline-pwa.md`](offline-pwa.md)

### Phase 18 — final polish

- WCAG A/AA automated coverage for every application route on desktop and mobile
- Full light- and dark-theme contrast audit with strengthened semantic color tokens
- Keyboard skip link that moves focus directly to the main workspace
- Entire mobile navigation presented as a floating curved camera dock with a raised center crest, Today centered in the route order, current-page auto-centering, touch/mouse scrolling, scroll-settled automatic page switching, and arrow-key rotation
- Complete Arrow, Home, End, Enter, and Escape keyboard behavior for suggestion comboboxes
- Visible, consistent focus treatment across form controls and switches
- Safe-area-aware mobile navigation, dialogs, and floating focus timer positioning
- Horizontal-overflow checks for every route at the 320px mobile boundary
- Accessible active-timer and open-dialog regression coverage
- Reduced-motion behavior, semantic progress values, and decorative loading-state cleanup
- Dynamic browser theme color matching the resolved application theme
- Initial production loading screen that preloads every route and client navigation payload for immediate rail switching
- Desktop shell navigation reuses the preloaded client layout online while retaining native service-worker fallbacks offline
- Final-polish architecture documented in [`docs/final-polish.md`](final-polish.md)


### Post-roadmap refinement — placeholder-free navigation

- Every loading skeleton removed, along with the shared `Skeleton` primitive
- Screens with nothing to show yet render nothing instead of a placeholder layout, so switching pages keeps the workspace calm
- The first-run progress screen remains the only loading affordance
- Shared application clock (`src/lib/clock` and `useNow`) that keeps ticking across client navigations so remounted screens have the current time on their first render
- Per-screen clock granularity (one second for timeline and focus timer, one minute elsewhere) with stable values between ticks
- Narrow-viewport regression coverage simplified to the single rendered state
