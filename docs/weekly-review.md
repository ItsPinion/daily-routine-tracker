# Weekly review methodology

The weekly review is calculated locally and defaults to the most recent fully completed calendar week, using the configured week-start day.

## Summary metrics

- **Average completion:** mean completion percentage across days that have a daily plan. Dates without a plan are not converted into zero-performance days.
- **Tasks completed:** count of persisted `completed` task instances versus all task instances in the week.
- **Productive time:** sum of recorded `actualDuration` for all task instances.
- **Deep work:** recorded duration for high or critical tasks whose tracking type is `duration` or `quantity`. This is a transparent proxy based on stored task attributes, not an inferred psychological state.
- **Planning accuracy:** aggregate planned-versus-recorded duration accuracy from weekly analytics.
- **Average daily score:** average of days that contain a versioned transparent score breakdown.

## Category highlights

A category must appear on at least two recorded plan days before it can be considered for a weekly category highlight.

- **Best category:** eligible category with the highest completion rate.
- **Needs attention:** lowest eligible category, shown only when at least two categories qualify.
- A category-gap observation is shown only when best and lowest categories differ by at least 10 percentage points.

## Observation provenance

Every generated statement is labeled as one of:

- **Recorded fact:** direct counts or stored outcomes.
- **Calculated metric:** deterministic aggregation such as average score or planning accuracy.
- **Observation:** a comparison supported by minimum sample thresholds.

No recommendation or causal explanation is generated in Phase 8.

## Minimum evidence

- Weekly summary observations require at least two recorded plan days.
- Category highlights require a category on at least two recorded days.
- Planning-accuracy commentary requires at least three task instances with both planned and actual duration.
- Average-score commentary requires at least two scored days.

When a threshold is not met, the interface states what additional evidence is required instead of fabricating a conclusion.
