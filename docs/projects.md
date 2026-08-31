# Project progress methodology

Projects support two progress modes:

- **Manual:** the effective project progress equals `manualProgress`.
- **Linked task completion:** the effective progress is the average saved progress of historical daily task instances whose immutable snapshot contains the project ID.

The effective result is cached in `Project.progress` for reproducible exports and analytics. A client-side synchronizer updates only projects whose cached value differs from the calculated value.

## Linked task metrics

For each project, the application derives:

- Recorded time from the sum of `actualDuration`
- Completed task count
- Total non-rescheduled task instances
- Average task completion progress
- Number of linked live routine templates
- Last activity timestamp
- Chronological activity history

A completed task contributes 100% to linked completion. A partially completed task contributes its saved percentage.

Rescheduled source records are excluded from the task-completion denominator to avoid counting both the source and replacement as separate planned work. Any duration recorded before rescheduling still remains in project time and activity history.

## Historical integrity

Project activity uses `DailyTaskInstance.snapshot.projectId` and `projectName`:

- Editing or unlinking a routine template does not rewrite project history.
- Deleting a project unlinks live routine tasks and current goal associations.
- Historical task snapshots remain unchanged after project deletion.

## Schema v6 migration

Schema-v5 projects had no explicit progress model. Migration to v6:

- Sets `progressMode` to `manual`
- Sets `manualProgress` to an existing numeric project progress when present, otherwise 0
- Sets cached `progress` to the same preserved value

No existing project is silently switched to task-derived progress.
