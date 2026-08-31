# Routine experiment methodology

Routine experiments capture immutable versions of a routine configuration and compare daily plans attributed to each version.

## Version snapshot

Each `RoutineVersion` stores:

- Routine ID and sequential version number
- Version name and notes
- Effective start and end dates
- Routine name, description, day type, custom days, and color
- Frozen task templates including schedule, duration, quantity, priority, recurrence, project, and goal links

Editing the live routine never changes an existing version snapshot.

## Date ranges

Versions for the same routine cannot overlap.

- The first version can start on a user-selected date.
- A new version must start after the latest version’s start date.
- Capturing a new version closes the previous version the day before.
- The latest version has no end date.
- Deleting the latest version reopens the previous version through the present.

Daily plans are attributed to the version whose effective range contains the plan date. Attribution metadata can change when the user explicitly changes version boundaries, but daily task snapshots are never rewritten.

## Performance metrics

For each version, the application calculates from attributed daily plans:

- Recorded day count
- Average completion
- Consistency: percentage of recorded days reaching 80% completion
- Productive time
- Aggregate planning accuracy
- Average transparent daily score
- Completed and total tasks
- Planned duration per version day

## Comparison verdict

A verdict requires at least three recorded days for both versions.

- **Improved:** completion increases by at least 5 percentage points and consistency does not decline.
- **Declined:** completion decreases by at least 5 points and consistency does not improve.
- **Mixed:** metrics move in different directions or do not meet the 5-point threshold.
- **Insufficient:** either version has fewer than three recorded days.

The result is described as an association, not causation. Workload, deadlines, environment, and other context may also affect performance.

## Schema v8 migration

Existing v7 data migrates with:

- An empty `routineVersions` collection
- `null` routine-version attribution on existing daily plans

No historical plan is assigned to an invented version. Attribution begins only after the user explicitly captures a version and chooses its effective date.
