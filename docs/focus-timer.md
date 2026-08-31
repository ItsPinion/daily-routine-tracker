# Focus timer behavior

The focus timer is a single persistent local timer stored in `AppData.focusTimer`. It requires no worker, API, backend, or external clock service.

## Timer state

A timer stores:

- Stable timer ID
- Daily task instance ID
- `running` or `paused` status
- Accumulated completed segment seconds
- Current running-segment start timestamp
- Created and updated timestamps

Only one global focus timer can exist at a time.

## Duration recording

While running, elapsed session time is calculated from the persisted segment start and the current browser clock. This means the timer continues correctly through:

- React rerenders
- Route navigation
- Page refresh
- Browser inactivity while the page is not visible

When paused, stopped, or completed, the active segment is settled into the task instance’s `actualDuration` in decimal minutes.

## Controls

- **Start:** starts a new focus session for a task. Another running task is paused first.
- **Pause:** settles the active segment, marks the task paused, and retains the global timer.
- **Resume:** starts a new segment on the same timer.
- **Stop:** settles active time, returns the task to pending while preserving saved progress, and clears the timer.
- **Complete:** settles active time, completes the task at 100%, and clears the timer.

Manual actual-duration editing remains available and is compatible with timer-recorded time.

## Cross-navigation UI

`FocusTimerBar` is rendered by `AppShell`, so the active timer and controls remain available on Today, Routines, Timeline, Analytics, Weekly Review, Goals, and Projects.

## Schema v7 migration

- New installs initialize `focusTimer` as `null`.
- Existing v6 data with no running task migrates to `null`.
- If a v6 task is already `in_progress`, migration adopts the most recently updated active task into a running focus timer using its latest in-progress status timestamp.

This preserves an already-running task rather than silently stopping it during upgrade.
