# Settings behavior

Settings are stored inside the single versioned `AppData.settings` object and persist immediately through the repository.

## Appearance

- `light` always applies the light design tokens.
- `dark` always applies the dark design tokens.
- `system` listens to `prefers-color-scheme` and updates when the device preference changes.

The resolved theme is applied to `document.documentElement.dataset.theme`; no extra storage namespace is used.

## Planning defaults

- `defaultRoutineId` must reference an existing live routine or be null.
- If the default routine does not apply to a date, Today falls back to the first active applicable routine.
- `weekStartsOn` supports Monday (`1`) or Sunday (`0`) and affects weekly analytics/reviews.

## Time format

- `12h` uses locale-aware 12-hour clocks.
- `24h` uses locale-aware 24-hour clocks.
- Stored schedule values remain canonical `HH:mm`; only presentation changes.

## Notification preferences

Task reminder and daily-review switches persist preference values only. Phase 16 does not request notification permission or schedule notifications, so enabling a preference cannot create a misleading system-level promise.

## Data controls

Settings links to the canonical `/data` sections:

- `/data#export`
- `/data#import`
- `/data#clear`

Export/import/clear logic remains centralized in the Data Management workspace.

## Storage and application information

The Settings page shows approximate encoded JSON size, entity-record count, storage schema version, namespace, creation/update/export timestamps, application version, and current roadmap phase.
