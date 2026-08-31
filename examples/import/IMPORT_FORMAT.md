# Daily OS import format — storage schema v8

## Files in this folder

- `routine-tracker-backup-valid-large-v8.json` — valid 962 KB backup generated through the real application model and validated by the repository. It contains 3 routines, 19 task templates, 3 routine versions, 60 daily plans, 420 daily task instances, 60 daily logs, 3 projects, and 3 goals.
- `routine-tracker-backup-invalid.json` — syntactically valid JSON that intentionally fails import validation. It declares unsupported schema version 999 and contains incorrect field types/missing fields.
- `routine-tracker-backup-schema-v8.json` — JSON Schema Draft 2020-12 describing the accepted structural format.

## Accepted top-level forms

The importer accepts either an export envelope or the raw `AppData` object.

### Recommended export envelope

```json
{
  "application": "daily-routine-tracker",
  "exportedAt": "2026-08-27T10:00:00.000Z",
  "data": {
    "schemaVersion": 8,
    "meta": {},
    "routines": [],
    "routineTasks": [],
    "routineVersions": [],
    "dailyPlans": [],
    "dailyTaskInstances": [],
    "dailyLogs": [],
    "focusTimer": null,
    "projects": [],
    "goals": [],
    "settings": {}
  }
}
```

### Raw application document

The object inside `data` can also be imported directly.

## AppData fields

| Field | Type | Purpose |
| --- | --- | --- |
| `schemaVersion` | integer | Current value is `8` |
| `meta` | object | Document timestamps and last export time |
| `routines` | array | Live reusable routine definitions |
| `routineTasks` | array | Mutable task templates used for future days |
| `routineVersions` | array | Immutable experiment snapshots and date ranges |
| `dailyPlans` | array | One materialized plan per calendar date |
| `dailyTaskInstances` | array | Immutable historical plan snapshots plus execution state |
| `dailyLogs` | array | Reflection values and transparent daily score breakdowns |
| `focusTimer` | object or null | Single running/paused global focus timer |
| `projects` | array | Project definitions and cached progress |
| `goals` | array | Goal definitions and cached/manual progress |
| `settings` | object | Theme, default routine, week start, time format, notifications |

## Date, time, and duration conventions

- Calendar date: `YYYY-MM-DD`
- Timestamp: ISO-8601 date-time with timezone, usually UTC
- Scheduled time: 24-hour `HH:mm`
- Duration: decimal minutes
- Progress and scores: numbers from 0 through 100
- Weekday: Sunday `0` through Saturday `6`

## Important integrity rules

The application performs additional cross-record validation beyond the JSON Schema:

- IDs must be unique within each collection.
- Live routine tasks must reference existing routines/projects/goals.
- Historical snapshot references may outlive deleted live objects.
- One daily plan and one daily log are allowed per date.
- Every daily task instance must belong to one daily plan with the same date.
- Focus timer and task execution statuses must agree.
- Routine-version date ranges cannot overlap.
- Daily-plan routine-version labels must match the referenced version.
- Daily score component weights must sum to 1.
- Completed and partial task statuses must agree with progress values.

Use the application’s exported envelope whenever possible instead of hand-authoring data.

## Minimal raw document

```json
{
  "schemaVersion": 8,
  "meta": {
    "createdAt": "2026-08-27T10:00:00.000Z",
    "updatedAt": "2026-08-27T10:00:00.000Z",
    "lastExportedAt": null
  },
  "routines": [],
  "routineTasks": [],
  "routineVersions": [],
  "dailyPlans": [],
  "dailyTaskInstances": [],
  "dailyLogs": [],
  "focusTimer": null,
  "projects": [],
  "goals": [],
  "settings": {
    "theme": "system",
    "defaultRoutineId": null,
    "weekStartsOn": 1,
    "timeFormat": "12h",
    "notifications": {
      "taskReminders": false,
      "dailyReview": false
    }
  }
}
```
