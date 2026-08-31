# Daily score — algorithm v2

The Daily OS score is a descriptive planning metric, not a judgment of the user. It is calculated locally from persisted task records and stored with its complete component breakdown in the matching `DailyLog`.

## Components

| Component | Base weight | Availability requirement |
| --- | ---: | --- |
| Task completion | 40% | At least one task in the daily plan |
| Priority completion | 20% | At least one high or critical task |
| Time adherence | 15% | At least one task with planned and recorded start times |
| Planning accuracy | 15% | At least one task with planned and recorded duration |
| Consistency | 10% | At least three recorded plan days in the previous seven days |

Partial task progress contributes proportionally to completion and priority completion.

### Task completion

The score is the average 0–100 progress of all task instances in the daily plan. Completed tasks contribute 100; partial tasks contribute their saved percentage.

### Priority completion

The same calculation is applied only to high and critical priority tasks.

### Time adherence

For tasks with both a planned start and an actual `startedAt` timestamp:

```text
score = max(0, 100 - absoluteStartDifferenceMinutes / 60 × 100)
```

Starting at the planned time scores 100. A difference of 60 minutes or more scores 0.

### Planning accuracy

For tasks with both an estimated and recorded duration:

```text
score = max(0, 100 - |actual - planned| / planned × 100)
```

Task scores are averaged, so overestimation and underestimation are treated symmetrically.

### Consistency

Consistency is the average completion percentage of recorded plan days in the previous seven calendar days. It is omitted until at least three prior plan days exist.

## Missing factors and weight normalization

Unavailable factors are omitted; they are never filled with arbitrary neutral or zero values. Remaining base weights are normalized to sum to 1.

Example: if only completion and priority are available, their base weights of 40% and 20% become effective weights of approximately 67% and 33%.

```text
daily score = round(Σ component score × normalized component weight)
```

Every stored breakdown contains:

- Algorithm version
- Calculation timestamp
- Total score
- Component key and label
- Component score
- Effective normalized weight
- Plain-language explanation

## Synchronization

A client-side synchronizer recalculates scores when:

- A plan has no score breakdown
- The stored algorithm version is outdated
- A task or plan used by the date has changed
- A prior day relevant to the seven-day consistency window has changed

Existing reflection fields such as energy, focus, stress, and notes are preserved when the score is updated.
