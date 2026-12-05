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

## Notifications

Notification preferences are part of the versioned settings object (schema v9). Browser permission is requested only after the user explicitly enables notifications. The four independently configurable reminder types are task reminders, routine reminders, daily planning, and weekly review. Task reminders fire five minutes before scheduled tasks; routine reminders fire fifteen minutes before the first pending task; daily planning and weekly review use their configured local times.

The local scheduler reconciles when the app starts, receives updated data, regains focus, or becomes visible. Pending timers are cleared and rebuilt when preferences or plans change. Notification delivery uses the service worker when available and opens the relevant route when clicked. Browser timers are best-effort: browsers can suspend a page or delay timers while the device sleeps, so this implementation does not promise OS-level delivery when the app is fully closed.

## Data controls

Settings links to the canonical `/data` sections:

- `/data#export`
- `/data#import`
- `/data#clear`

Export/import/clear logic remains centralized in the Data Management workspace.

## Storage and application information

The Settings page shows approximate encoded JSON size, entity-record count, storage schema version, namespace, creation/update/export timestamps, application version, and release status. Links to About, Help, Privacy, and GitHub feedback are available at the bottom of the page.
