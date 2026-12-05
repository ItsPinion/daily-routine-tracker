# Daily OS user guide

Daily OS turns reusable routines into daily plans. It records what you planned and what actually happened, then uses those records for timelines, reviews, goals, projects, and insights.

## Start here

1. Open **Routines** and create a routine from a template or choose a custom routine.
2. Add tasks. Give each task a title, optional time and duration, category, and recurrence.
3. Activate the routine and select the days it should run. Set it as your default when appropriate.
4. Open **Today**. Daily OS creates one plan for the current local date.
5. Start tasks as you work. Record partial progress, notes, time, completion, skips, or schedule changes.
6. Use **Timeline** and **Weekly Review** to compare plans with recorded activity.

A daily plan contains task snapshots. Editing a reusable routine changes future plans; it does not rewrite historical task records.

## Workspaces

- **Today:** execute the current daily plan and use the focus timer.
- **Routines:** create schedules and reusable task templates.
- **Timeline:** inspect planned, adjusted, and actual activity.
- **Analytics:** review daily, weekly, and monthly records.
- **Insights:** inspect deterministic patterns when enough evidence exists.
- **Goals:** track manually entered or task-linked outcomes.
- **Projects:** follow progress and recorded effort.
- **Weekly Review:** review the previous completed week.
- **Experiments:** capture immutable routine versions and compare date ranges.
- **Data:** export, validate, import, merge, replace, and clear the local application document.
- **Settings:** configure appearance, calendar conventions, time format, reminders, and PWA installation.

## Install the PWA

Installation is optional. Daily OS can be used in a supported browser; the service worker provides reliable offline shell navigation.

1. Open the site using HTTPS or `localhost`.
2. Open **Settings → Offline app**.
3. Choose **Install Daily OS** when offered, or use the browser's Install app / Add to Home Screen menu.
4. Keep the app open until the offline cache reports **Ready**.

Install prompts vary by browser. Embedded previews and private-browsing modes may restrict installation or persistent storage.

## Back up your data

1. Open **Data → Export data**.
2. Download the JSON backup.
3. Store it outside the browser profile, preferably in more than one location you control.
4. Export again before clearing site data, changing browser profiles, reinstalling a device, or moving to another device.

Recovery keys are stored in the same browser storage area as the active document. They can be deleted when browser site data is cleared, so they are not a replacement for an exported backup.

## Restore or move data

1. Open **Data** on the destination browser.
2. Select the JSON backup.
3. Review validation, schema migration, record counts, and ID collisions.
4. Choose **Merge** to combine records or **Replace** to use the backup as the complete active document.
5. Confirm the operation.

Daily OS validates the incoming document before writing it and attempts to create a local recovery copy of the current document first. Keep the original backup file until you have confirmed the restored workspace is correct.

## Storage and troubleshooting

### Storage is unavailable

Check that the browser permits site storage, use a normal browser profile rather than a restricted private session, and ensure the browser has not exhausted its storage quota. Do not clear site data before exporting a backup.

### Stored data is reported as corrupt

Daily OS protects the original value from ordinary writes and attempts to create a recovery copy. Do not repeatedly refresh, clear, or overwrite storage. Use the Data workflow to inspect available recovery information and restore a known-good export. An explicit reset should be a last resort.

### An import is rejected

The selected file must be valid JSON, within the 20 MB limit, and contain a supported Daily OS data shape. Backups using a newer schema cannot be imported by an older application. Keep the original file and use the same or a newer Daily OS release.

### Notifications do not appear

Notifications require browser support and permission. The app must have been opened so local reminder timers can be scheduled. Browser suspension, device sleep, and closing the app can delay or prevent delivery. Reminders are best-effort, not guaranteed alarms.

### An old app shell appears after an update

Refresh once or close and reopen the installed app so the service worker can activate the new cache. Do not clear site data unless you have an exported backup.

## Related pages

- [Privacy and data ownership](privacy.md)
- [Backup and restore details](data-backups.md)
- [Offline and PWA architecture](offline-pwa.md)
- [Release verification](release-verification.md)
