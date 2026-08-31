# Routine intelligence methodology

Routine Intelligence is a deterministic local analysis layer. It does not call an AI service and does not generate causal claims.

## Evidence labels

- **Recorded fact:** direct count or sum of persisted records.
- **Calculated metric:** deterministic aggregate such as a mean; it may use a small sample but is not called a pattern.
- **Statistical pattern:** repeated difference that passes fixed sample and magnitude thresholds.
- **Suggestion:** a cautious experiment derived only from a qualifying statistical pattern.

Every displayed item includes its sample size and evidence description.

## Duration analysis

A duration sample requires a completed task instance with both positive planned and actual duration.

- Calculated average appears after 3 observations of the same stable task ID.
- A duration pattern requires at least 5 observations.
- The average difference must be at least 15% and at least 10 minutes.
- Suggestions use the recorded average as a possible future estimate.

## Postponement-window analysis

Tasks are grouped by their original planned start into two-hour windows.

A window pattern requires:

- At least 8 scheduled task instances in the window
- At least 4 postponed instances
- A postponement rate of at least 40%

A task counts as postponed only when its persisted operational start override differs from its original snapshot start.

## Workload-size analysis

Plan days are divided into:

- **Lighter:** fewer than 8 tasks
- **Fuller:** 8 or more tasks

A comparison requires at least 4 recorded days in each group. A pattern is shown only when average completion differs by at least 15 percentage points.

The “consider fewer than 8 tasks” suggestion appears only when the lighter group has the qualifying higher completion rate.

## Limitations

- Correlation does not establish causation.
- No personal trait, motivation, or health state is inferred.
- Dates without a generated plan are excluded rather than treated as failed days.
- Future task instances are excluded.
- Routine-version experiments remain a separate Phase 13 feature.

## Privacy

All calculations operate on the local `AppData` document. No record or aggregate is sent over a network.
