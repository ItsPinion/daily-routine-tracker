# Goal progress methodology

Goals can use one of three progress sources:

- **Manual:** `currentValue` equals the user-entered `manualValue`.
- **Linked tasks:** `currentValue` equals contributions derived from historical task instances linked through the task snapshot’s `goalId`.
- **Combined:** `currentValue` equals `manualValue + linked contribution`.

`currentValue` is synchronized and persisted so exports and analytics remain reproducible. Manual and linked values remain separately visible in the Goals UI.

## Contribution rules

| Goal unit | Linked contribution |
| --- | --- |
| `hours`, `hour`, `hr`, `hrs` | Recorded `actualDuration ÷ 60` |
| `minutes`, `minute`, `min`, `mins` | Recorded `actualDuration` |
| `tasks`, `task`, `sessions`, `session` | One for each completed linked task instance |
| Other quantity unit | `actualValue` when the task snapshot’s target unit matches the goal unit |

Unit comparison is case-insensitive and recognizes the aliases above. Unsupported units contribute zero and produce a visible warning rather than an inferred conversion.

## Historical integrity

Contributions use immutable `DailyTaskInstance.snapshot.goalId`, not the mutable routine task. Therefore:

- Editing or unlinking a routine template does not rewrite past contributions.
- A rescheduled source can retain any work already recorded before rescheduling.
- Deleting a goal unlinks current routine templates but does not alter historical snapshots.

## Synchronization

A client-side data effect compares each goal’s cached `currentValue` with its calculated effective value. Only goals with a real difference are updated, preventing write loops.

## Schema v5 migration

Existing v4 goals migrate safely as follows:

- Existing `currentValue` becomes `manualValue`.
- `progressMode` becomes `manual`.
- Existing progress is preserved exactly.

No existing goal is automatically switched to linked progress during migration.
