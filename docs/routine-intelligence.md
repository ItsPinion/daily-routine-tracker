# Routine intelligence methodology

Routine Intelligence is a deterministic, local analysis layer. It does not call an AI service, mutate a routine, or generate causal claims.

## Evidence labels

- **Recorded fact:** direct count or sum of persisted records.
- **Calculated metric:** deterministic aggregate such as a mean or median; it may use a small sample but is not called a pattern.
- **Statistical pattern:** repeated difference that passes fixed sample and magnitude thresholds.
- **Suggestion:** a cautious experiment derived only from a qualifying pattern.

Every displayed item includes its sample size and evidence description.

## Duration analysis

A duration sample requires a completed task instance with both positive planned and actual duration.

- Calculated average appears after 3 observations of the same stable task ID.
- A duration pattern requires at least 5 observations.
- The average difference must be at least 15% and at least 10 minutes.
- The adaptive estimate uses the median actual duration plus a 10% buffer, rounded up to five-minute increments. It is surfaced after at least 5 timed completions and only when it differs from the historical planned average by at least 10%.
- Estimates are suggestions only; they never change task templates automatically.

## Postponement-window analysis

Tasks are grouped by their original planned start into two-hour windows.

A postponement pattern requires:
- At least 8 scheduled task instances in the window
- At least 4 postponed instances
- A postponement rate of at least 40%

A task counts as postponed only when its persisted operational start override differs from its original snapshot start.

## Workload-size analysis

Plan days are divided into:
- **Lighter:** fewer than 8 tasks
- **Fuller:** 8 or more tasks

A comparison requires at least 4 recorded days in each group. A pattern is shown only when average completion differs by at least 15 percentage points.

The “consider planning fewer than 8 tasks” suggestion appears only when the lighter group has the qualifying higher completion rate.

## Adaptive historical analysis

- **Weekday productivity:** compares average plan completion by weekday. Each weekday needs at least 3 recorded plans, and the best-to-worst gap must be at least 15 percentage points. A suggestion may recommend protecting stronger days for demanding work.
- **Frequently unfinished tasks:** groups historical occurrences by stable task ID. At least 3 occurrences, 2 unfinished outcomes, and a 40% unfinished rate are required. Missed, skipped, and still-open tasks after their scheduled day count as unfinished; rescheduled source instances do not.
- **Schedule adjustment:** groups task outcomes by original scheduled start in two-hour windows. A window needs at least 6 observations and must trail the overall completion rate by at least 15 percentage points.
- **Duration recommendation:** uses the median rather than the mean to reduce the influence of unusually long sessions, then adds a 10% buffer. No recommendation is applied automatically.

## Limitations

- Correlation does not establish causation.
- No personal trait, motivation, or health state is inferred.
- Dates without a generated plan are excluded rather than treated as failed days.
- Future task instances are excluded.
- Historical samples may be biased by missing or inaccurate duration tracking.
- Routine-version experiments remain a separate feature.

## Privacy

All calculations operate on the local `AppData` document. No record or aggregate is sent over a network.
