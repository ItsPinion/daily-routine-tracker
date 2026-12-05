# Daily OS data model — schema v9

This document defines the Phase 1 persistence model and its integrity rules. The browser stores one JSON-compatible `AppData` document under `routine-tracker:data`.

## Storage conventions

| Value | Convention |
| --- | --- |
| IDs | Stable strings generated once; unique within each collection |
| Timestamps | Absolute ISO-8601 timestamps, normally UTC |
| Calendar dates | Local `YYYY-MM-DD` values |
| Scheduled times | Local 24-hour `HH:mm` values |
| Durations | Decimal minutes |
| Progress and scores | Numbers from 0 through 100 |
| Day numbers | Sunday `0` through Saturday `6` |

Calendar dates deliberately do not use UTC conversion. A task planned for August 26 remains part of August 26 in the user's daily history.

## Relationships

```text
Routine 1 ──────── * RoutineTask
                         │
                         │ generates
                         ▼
                     DailyPlan (one per date)
                         │ owns frozen instance IDs
                         ▼
                  DailyTaskInstance
                    ├── immutable RoutineTaskSnapshot
                    └── * TaskStatusChange

Project 1 ──────── * RoutineTask (optional)
Goal    1 ──────── * RoutineTask (optional)
Project 1 ──────── * Goal        (optional)

Local date 1 ───── 0..1 DailyLog
```

### Routine → routine tasks

`RoutineTask.routineId` is a required live relationship and must reference an existing routine. Routine tasks are mutable templates; edits apply only when future instances are generated.

### Routine experiment versions

`RoutineVersion` stores an immutable routine configuration and frozen task-template snapshots for an effective date range. Versions cannot overlap within one routine. Daily plans carry nullable version attribution fields; historical v7 plans remain explicitly unversioned until the user captures versions and chooses dates. Full comparison rules are documented in [`routine-experiments.md`](routine-experiments.md).

### Daily plan

There is at most one `DailyPlan` per local calendar date. Creating a plan selects the applicable active/default routine, evaluates task recurrence, creates immutable task instances, and freezes their IDs in the plan. Reopening the same date is idempotent: later routine edits cannot add, remove, or rewrite that date’s generated tasks.

`DailyPlan.routineId` is a soft historical reference. The plan retains the routine name and revision timestamp even if the live routine is later deleted.

### Routine task → daily instance

`DailyTaskInstance.taskId` is a soft source reference. It is intentionally allowed to point to a deleted template. The required `snapshot` contains the task, routine, project, and goal labels needed to reproduce history.

A generated instance stores:

- Planned title, category, priority, type, time, duration, and quantity
- Routine name and source task revision timestamp
- Project and goal names as they existed at generation time
- Status transition history
- Actual duration, quantity, progress, notes, and rescheduling links

Changing or deleting a routine, task, project, or goal must never rewrite a historical snapshot.

### Operational schedule changes

`scheduledStartOverride` and `scheduledEndOverride` record postponement or a rescheduled instance’s operational time. The original `snapshot.scheduledStart` and `snapshot.scheduledEnd` are never changed, preserving planned-vs-actual analysis.

Active duration is accumulated only when a task leaves `in_progress`. The most recent in-progress status event provides the current segment start, allowing pause/resume and refresh-safe live duration without a server timer.

### Focus timer

`AppData.focusTimer` contains at most one global timer. Its task instance reference is strict while the timer exists, and timer/task statuses must agree (`running` ↔ `in_progress`, `paused` ↔ `paused`). Completed or stopped timers are removed after their final segment is settled. Full behavior is documented in [`focus-timer.md`](focus-timer.md).

### Projects and goals

A routine task can optionally reference one project and one goal. A goal can optionally belong to a project. Project time, task completion, and activity history are derived from daily instances whose immutable snapshots contain the project ID. Projects support manual or linked-task completion progress; full rules are documented in [`projects.md`](projects.md).

Goal progress supports `manual`, `linked_tasks`, and `combined` modes. Existing user-entered progress is retained in `manualValue`; `currentValue` is the synchronized effective total. Linked contributions use immutable task snapshots and recorded duration, completed count, or matching quantity values. Full rules are documented in [`goals.md`](goals.md).

Live template references must resolve during validation. Historical snapshot references do not need to resolve because their source entities may have been removed.

### Daily logs and scores

There can be at most one `DailyLog` for a local date. A stored daily score must include a transparent `DailyScoreBreakdown` containing the algorithm version, component scores, weights, explanations, and calculation timestamp. Component weights must sum to 1.

## Lifecycle rules

### Routine edits

1. Update the routine or template and its `updatedAt` timestamp.
2. Do not touch existing daily instances.
3. Generate future instances from the updated template.

### Routine deletion

A routine-builder transaction should remove its live task templates and clear a matching default-routine setting. Historical instances remain valid through snapshots. Deactivation is preferred when the user may want to reuse the routine.

### Project or goal deletion

Archiving is preferred. A hard-delete transaction must unlink affected live templates/goals. Historical snapshots remain unchanged.

### Rescheduling

1. Mark the original instance `rescheduled` and set `rescheduledTo`.
2. Append a status-history event.
3. Create a new instance for the destination date.
4. Set the new instance's `rescheduledFromInstanceId` to the original instance ID.

### Status integrity

- Status history is never empty and its final event matches the current status.
- Completed tasks have 100% progress.
- Partially completed tasks have progress strictly between 0 and 100.
- Rescheduled tasks identify a destination date.
- Quantity completion is stored in `actualValue`; percentage remains in `progress`.

## Schema migration

The current migration chain upgrades schema v0 (unversioned legacy data) through schema v9:

- v2 adds immutable routine/project/goal labels to task snapshots
- v2 records the source task revision, original order, quantity, and reschedule source
- v2 initializes status history and preserves legacy scores with an explicit breakdown
- v3 groups existing task instances into one historical `DailyPlan` per date
- v3 preserves mixed-routine dates without inventing a single routine attribution
- v4 adds operational schedule overrides while retaining immutable planned times
- v4 backfills safe execution metadata for older skipped, active, and completed records
- v5 separates manual goal progress from task-derived progress modes while preserving all existing values
- v6 adds explicit manual/task-completion project progress modes without inventing old progress
- v7 adds a persistent global focus timer and adopts the most recent legacy in-progress task
- v8 adds routine version snapshots and nullable daily-plan attribution without inventing historical versions
- v9 replaces the legacy daily-review notification flag with independently configurable task, routine, daily-planning, and weekly-review reminders, including local schedule times and a weekly-review day

Before persisting a migrated document, the repository saves the original JSON under a timestamped `routine-tracker:recovery:migration:*` key. The migrated document must pass the current `AppData` schema and relationship validation before it is written.
