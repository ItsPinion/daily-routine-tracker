# Daily OS privacy and data ownership

**Product model:** local-first, browser-only application.

## Data location

Daily OS stores its application document in the browser's `localStorage`, scoped to the website origin and browser profile. This includes routines, task templates, daily plans, task history, goals, projects, scores, and preferences.

Daily OS does not create user accounts, operate a cloud database for personal records, or synchronize data between browsers or devices. The service worker caches application code and static assets for offline use; it does not store a cloud copy of personal records.

## Network requests

Normal application operations and calculations run in the browser. The application does not include built-in analytics or advertising trackers. Visiting the hosted website necessarily sends ordinary requests for application code and assets to the hosting provider. Those hosting requests are separate from the local personal-data store.

Notifications are optional. The browser's notification permission is requested only after the user chooses to enable reminders. Reminder scheduling is local and best-effort; it is not a background push-notification service.

## Export and import

The Data workspace exports the complete application document as a JSON file using a browser-generated download. The file is not uploaded by Daily OS.

Import validates the selected file, applies supported schema migrations, and previews record counts and collisions before the user chooses merge or replace. The application attempts to retain a local recovery copy before import or clearing.

## Deletion and recovery

The user can clear the active document from the Data workspace after explicit typed confirmation. Browser site-data deletion, profile deletion, device loss, or storage eviction can remove both active records and local recovery copies. Daily OS cannot recover deleted browser data from a server because it does not keep a remote copy.

For portability, export a backup and store it outside the browser profile. To move devices, import that file in the destination browser.

## Device access

Anyone with access to an unlocked browser profile may be able to access that profile's Daily OS data. Protect the device and browser profile with the operating-system and browser security controls available to you.

## Notifications

Notifications require browser support and permission. Delivery may be delayed or missed if the page is suspended, the device sleeps, or the app is closed. Permission can be revoked in browser settings.

## Scope

This page describes the behavior of the Daily OS application. Hosting providers may process ordinary request metadata under their own service terms and privacy policies.
