# Data backup and restore behavior

All data management runs in the browser through the isolated `DataRepository`.

## Export format

Exports are JSON envelopes:

```json
{
  "application": "daily-routine-tracker",
  "exportedAt": "ISO-8601 timestamp",
  "data": {
    "schemaVersion": 8
  }
}
```

The `data` object contains the complete application document: routines, task templates, routine versions, daily plans, task instances, logs, focus timer, projects, goals, and settings.

Files use this pattern:

```text
routine-tracker-backup-YYYY-MM-DD.json
```

Export uses a browser Blob URL. No file is uploaded or transmitted. The Blob URL remains alive while the Data workspace is open, providing a persistent **Download again** link. If an embedded/sandboxed host blocks downloads, **View JSON** exposes the complete backup for manual copy/save.

## Import staging

Selecting a file does not change application data. Before import actions are enabled, the repository:

1. Parses JSON.
2. Recognizes either a backup envelope or raw application document.
3. Rejects unsupported future schema versions.
4. Runs every registered migration required by an older version.
5. Validates the complete current schema.
6. Displays entity counts and stable-ID collisions.

The UI applies a 20 MB file-size safety limit.

## Merge

Merge keeps unique current and imported records. When stable IDs match, the imported record is used and the collision count is disclosed before confirmation.

The complete merged document must pass schema and relationship validation before it is persisted. A failed merge does not replace the main application document.

## Replace

Replace uses the validated imported document as the complete active state. It is available only after staging and requires explicit confirmation.

## Recovery guarantees

Before merge, replace, or clear, the current raw document is copied to a timestamped recovery key:

```text
routine-tracker:recovery:pre-import:TIMESTAMP
routine-tracker:recovery:pre-clear:TIMESTAMP
```

Corrupt input is never silently written over current data.

## Clear all data

The user must type:

```text
CLEAR ALL DATA
```

The action then creates a recovery copy and replaces the active document with a valid empty schema document. Development seeding does not rerun because the main storage key still exists.
