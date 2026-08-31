# Planned-versus-actual methodology

This analysis compares category-level plans with recorded execution while keeping two different questions separate:

1. **Did recorded time match total planned time?**
2. **Were executed task durations estimated accurately?**
3. **How much of the planned task or quantity target was delivered?**

## Period scope

The user can inspect the last 7, 30, or 90 days, or all recorded history through today. Only dates with persisted daily plans contribute data.

## Category time

- Planned time is the sum of task snapshot estimates.
- Actual time is the sum of recorded task duration.
- Deviation is `actual - planned`.
- Aggregate planning accuracy is:

```text
max(0, 100 - |actual - planned| / planned × 100)
```

Rescheduled source records are excluded from planned time to avoid counting both source and replacement as separate plans. Any actual work recorded before rescheduling remains in actual time.

## Estimation patterns

Underestimation and overestimation use only tasks that contain both positive planned and actual duration. This prevents uncompleted tasks from being mislabeled as duration overestimates.

A category estimation observation requires:

- At least 3 timed task samples
- At least a 15% aggregate duration-ratio difference
- At least 10 minutes average deviation per timed task

- **Underestimated:** actual timed duration is above planned duration.
- **Overestimated:** actual timed duration is below planned duration.

## Completion delivery

Each non-rescheduled task contributes a dimensionless delivery percentage:

- Completed binary/duration tasks: 100%
- Partial tasks: saved progress percentage
- Quantity tasks: `actualValue / targetValue × 100`

Quantity work can exceed 100%, allowing genuine “more than planned” delivery.

A category delivery observation requires at least 5 task instances:

- **Less than planned:** average delivery is 80% or lower.
- **More than planned:** average delivery is 110% or higher.

## Interpretation

The cards report deterministic category observations, not causal explanations. Detailed metrics remain visible below thresholds, but no category label is generated until its evidence requirement is met.
