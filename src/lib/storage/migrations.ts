import { CURRENT_SCHEMA_VERSION } from "./constants";
import { createEmptyData, DEFAULT_SETTINGS } from "./defaults";
import { UnsupportedSchemaVersionError } from "./errors";

interface MigrationResult {
  candidate: unknown;
  migratedFrom: number | null;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asRecordArray(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function getString(value: unknown, fallback: string) {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

function detectVersion(candidate: unknown) {
  if (!isRecord(candidate) || !("schemaVersion" in candidate)) return 0;
  return typeof candidate.schemaVersion === "number" ? candidate.schemaVersion : 0;
}

/**
 * Version 0 represents the pre-versioned development shape. Recognized data is
 * retained and the final current-version validator remains the source of truth.
 */
function migrateV0ToV1(candidate: unknown, now: Date): unknown {
  if (!isRecord(candidate)) return candidate;

  const empty = createEmptyData(now);
  const settings = isRecord(candidate.settings)
    ? {
        ...DEFAULT_SETTINGS,
        ...candidate.settings,
        notifications: isRecord(candidate.settings.notifications)
          ? { ...DEFAULT_SETTINGS.notifications, ...candidate.settings.notifications }
          : DEFAULT_SETTINGS.notifications,
      }
    : DEFAULT_SETTINGS;

  return {
    ...empty,
    ...candidate,
    schemaVersion: 1,
    meta: isRecord(candidate.meta) ? { ...empty.meta, ...candidate.meta } : empty.meta,
    routines: Array.isArray(candidate.routines) ? candidate.routines : [],
    routineTasks: Array.isArray(candidate.routineTasks) ? candidate.routineTasks : [],
    dailyTaskInstances: Array.isArray(candidate.dailyTaskInstances) ? candidate.dailyTaskInstances : [],
    dailyLogs: Array.isArray(candidate.dailyLogs) ? candidate.dailyLogs : [],
    projects: Array.isArray(candidate.projects) ? candidate.projects : [],
    goals: Array.isArray(candidate.goals) ? candidate.goals : [],
    settings,
  };
}

/**
 * v2 makes daily task history independently readable and auditable. Existing
 * v1 records receive source labels, quantity progress, reschedule links, and a
 * status-history baseline. Legacy scores are preserved with an explicit legacy
 * component instead of being silently discarded.
 */
function migrateV1ToV2(candidate: unknown, now: Date): unknown {
  if (!isRecord(candidate)) return candidate;

  const routines = asRecordArray(candidate.routines).filter(isRecord);
  const tasks = asRecordArray(candidate.routineTasks).filter(isRecord);
  const projects = asRecordArray(candidate.projects).filter(isRecord);
  const goals = asRecordArray(candidate.goals).filter(isRecord);

  const routineNames = new Map(
    routines.map((routine) => [routine.id, getString(routine.name, "Deleted routine")]),
  );
  const projectNames = new Map(
    projects.map((project) => [project.id, getString(project.name, "Deleted project")]),
  );
  const goalTitles = new Map(goals.map((goal) => [goal.id, getString(goal.title, "Deleted goal")]));
  const tasksById = new Map(tasks.map((task) => [task.id, task]));

  const dailyTaskInstances = asRecordArray(candidate.dailyTaskInstances).map((value) => {
    if (!isRecord(value)) return value;

    const snapshot = isRecord(value.snapshot) ? value.snapshot : {};
    const sourceTask = tasksById.get(value.taskId);
    const routineId = snapshot.routineId;
    const projectId = snapshot.projectId;
    const goalId = snapshot.goalId;
    const changedAt = getString(value.updatedAt, now.toISOString());
    const instanceId = getString(value.id, "legacy_instance");
    const statusHistory = Array.isArray(value.statusHistory)
      ? value.statusHistory
      : [
          {
            id: `${instanceId}:migration:status`,
            fromStatus: null,
            toStatus: value.status,
            changedAt,
            reason: "Initial status retained during schema v2 migration.",
          },
        ];

    return {
      ...value,
      actualValue: "actualValue" in value ? value.actualValue : null,
      rescheduledFromInstanceId:
        "rescheduledFromInstanceId" in value ? value.rescheduledFromInstanceId : null,
      statusHistory,
      snapshot: {
        ...snapshot,
        routineName:
          "routineName" in snapshot
            ? snapshot.routineName
            : routineNames.get(routineId) ?? "Deleted routine",
        sourceTaskUpdatedAt:
          "sourceTaskUpdatedAt" in snapshot
            ? snapshot.sourceTaskUpdatedAt
            : sourceTask?.updatedAt ?? changedAt,
        order: "order" in snapshot ? snapshot.order : sourceTask?.order ?? 0,
        projectName:
          "projectName" in snapshot
            ? snapshot.projectName
            : projectId === null || projectId === undefined
              ? null
              : projectNames.get(projectId) ?? "Deleted project",
        goalTitle:
          "goalTitle" in snapshot
            ? snapshot.goalTitle
            : goalId === null || goalId === undefined
              ? null
              : goalTitles.get(goalId) ?? "Deleted goal",
      },
    };
  });

  const dailyLogs = asRecordArray(candidate.dailyLogs).map((value) => {
    if (!isRecord(value)) return value;
    if ("scoreBreakdown" in value) return value;

    const score = value.dailyScore;
    if (typeof score !== "number") return { ...value, scoreBreakdown: null };

    return {
      ...value,
      scoreBreakdown: {
        algorithmVersion: 1,
        calculatedAt: getString(value.updatedAt, now.toISOString()),
        total: score,
        components: [
          {
            key: "legacy",
            label: "Legacy score",
            score,
            weight: 1,
            explanation:
              "This score was retained from schema v1, which did not store component details.",
          },
        ],
      },
    };
  });

  return {
    ...candidate,
    schemaVersion: 2,
    dailyTaskInstances,
    dailyLogs,
  };
}

/** v3 groups every historical daily instance into one immutable plan per date. */
function migrateV2ToV3(candidate: unknown, now: Date): unknown {
  if (!isRecord(candidate)) return candidate;

  const grouped = new Map<string, UnknownRecord[]>();
  for (const value of asRecordArray(candidate.dailyTaskInstances)) {
    if (!isRecord(value)) continue;
    const date = getString(value.date, "");
    const items = grouped.get(date) ?? [];
    items.push(value);
    grouped.set(date, items);
  }

  const dailyPlans = [...grouped.entries()].map(([date, instances]) => {
    const snapshots = instances
      .map((instance) => instance.snapshot)
      .filter(isRecord);
    const routineIds = new Set(
      snapshots
        .map((snapshot) => snapshot.routineId)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    );
    const routineNames = new Set(
      snapshots
        .map((snapshot) => snapshot.routineName)
        .filter((name): name is string => typeof name === "string" && name.length > 0),
    );
    const source = routineIds.size === 1 ? "routine" : routineIds.size > 1 ? "mixed" : "manual";
    const firstInstance = instances[0];
    const firstSnapshot = snapshots[0];
    const generatedAt = getString(firstInstance?.createdAt, now.toISOString());

    return {
      id: `daily-plan:migrated:${date}`,
      date,
      source,
      routineId: source === "routine" ? [...routineIds][0] : null,
      routineName:
        source === "routine"
          ? [...routineNames][0] ?? "Deleted routine"
          : source === "mixed"
            ? "Mixed routines"
            : null,
      routineUpdatedAt:
        source === "routine"
          ? getString(firstSnapshot?.sourceTaskUpdatedAt, generatedAt)
          : null,
      generatedAt,
      taskInstanceIds: instances.map((instance) => instance.id),
      createdAt: generatedAt,
      updatedAt: getString(firstInstance?.updatedAt, generatedAt),
    };
  });

  return {
    ...candidate,
    schemaVersion: 3,
    dailyPlans,
  };
}

/** v4 separates operational schedule changes from immutable planned times. */
function migrateV3ToV4(candidate: unknown): unknown {
  if (!isRecord(candidate)) return candidate;

  const dailyTaskInstances = asRecordArray(candidate.dailyTaskInstances).map((value) => {
    if (!isRecord(value)) return value;
    const fallbackTimestamp = getString(value.updatedAt, new Date(0).toISOString());
    return {
      ...value,
      startedAt:
        value.status === "in_progress" && !value.startedAt ? fallbackTimestamp : value.startedAt,
      completedAt:
        value.status === "completed" && !value.completedAt ? fallbackTimestamp : value.completedAt,
      skipReason:
        value.status === "skipped" && !getString(value.skipReason, "")
          ? "Skipped before reason tracking was introduced."
          : value.skipReason,
      scheduledStartOverride:
        "scheduledStartOverride" in value ? value.scheduledStartOverride : null,
      scheduledEndOverride:
        "scheduledEndOverride" in value ? value.scheduledEndOverride : null,
    };
  });

  return {
    ...candidate,
    schemaVersion: 4,
    dailyTaskInstances,
  };
}

/** v5 separates manual goal progress from task-derived contribution modes. */
function migrateV4ToV5(candidate: unknown): unknown {
  if (!isRecord(candidate)) return candidate;

  const goals = asRecordArray(candidate.goals).map((value) => {
    if (!isRecord(value)) return value;
    return {
      ...value,
      manualValue: "manualValue" in value ? value.manualValue : value.currentValue ?? 0,
      progressMode: "progressMode" in value ? value.progressMode : "manual",
    };
  });

  return {
    ...candidate,
    schemaVersion: 5,
    goals,
  };
}

/** v6 adds explicit project progress modes without inferring old progress. */
function migrateV5ToV6(candidate: unknown): unknown {
  if (!isRecord(candidate)) return candidate;

  const projects = asRecordArray(candidate.projects).map((value) => {
    if (!isRecord(value)) return value;
    const existingProgress =
      typeof value.progress === "number" && Number.isFinite(value.progress)
        ? value.progress
        : 0;
    return {
      ...value,
      progressMode: "progressMode" in value ? value.progressMode : "manual",
      manualProgress:
        "manualProgress" in value ? value.manualProgress : existingProgress,
      progress: existingProgress,
    };
  });

  return {
    ...candidate,
    schemaVersion: 6,
    projects,
  };
}

/** v7 adds a single persistent global focus timer. */
function migrateV6ToV7(candidate: unknown): unknown {
  if (!isRecord(candidate)) return candidate;
  let focusTimer = "focusTimer" in candidate ? candidate.focusTimer : null;

  if (!("focusTimer" in candidate)) {
    const running = asRecordArray(candidate.dailyTaskInstances)
      .filter(isRecord)
      .filter((instance) => instance.status === "in_progress")
      .sort((left, right) =>
        getString(right.updatedAt, "").localeCompare(getString(left.updatedAt, "")),
      )[0];
    if (running) {
      const history = asRecordArray(running.statusHistory).filter(isRecord);
      const latestStart = [...history]
        .reverse()
        .find((change) => change.toStatus === "in_progress");
      const segmentStartedAt = getString(
        latestStart?.changedAt,
        getString(running.startedAt, getString(running.updatedAt, new Date(0).toISOString())),
      );
      const instanceId = getString(running.id, "legacy_focus_task");
      focusTimer = {
        id: `focus-timer:migrated:${instanceId}`,
        instanceId,
        status: "running",
        accumulatedSeconds: 0,
        segmentStartedAt,
        createdAt: segmentStartedAt,
        updatedAt: getString(running.updatedAt, segmentStartedAt),
      };
    }
  }

  return {
    ...candidate,
    schemaVersion: 7,
    focusTimer,
  };
}

/** v8 introduces explicit routine experiment versions and plan attribution. */
function migrateV7ToV8(candidate: unknown): unknown {
  if (!isRecord(candidate)) return candidate;
  const dailyPlans = asRecordArray(candidate.dailyPlans).map((value) => {
    if (!isRecord(value)) return value;
    return {
      ...value,
      routineVersionId:
        "routineVersionId" in value ? value.routineVersionId : null,
      routineVersionNumber:
        "routineVersionNumber" in value ? value.routineVersionNumber : null,
      routineVersionName:
        "routineVersionName" in value ? value.routineVersionName : null,
    };
  });
  return {
    ...candidate,
    schemaVersion: 8,
    routineVersions: Array.isArray(candidate.routineVersions)
      ? candidate.routineVersions
      : [],
    dailyPlans,
  };
}

/** v9 adds independently configurable notification types and schedule times. */
function migrateV8ToV9(candidate: unknown): unknown {
  if (!isRecord(candidate)) return candidate;
  const settings = isRecord(candidate.settings) ? candidate.settings : {};
  const oldNotifications = isRecord(settings.notifications) ? settings.notifications : {};
  const notifications = {
    taskReminders: oldNotifications.taskReminders === true,
    routineReminders: false,
    dailyPlanning: oldNotifications.dailyReview === true,
    weeklyReview: false,
    dailyPlanningTime: "08:00",
    weeklyReviewDay: 0,
    weeklyReviewTime: "18:00",
  };
  return {
    ...candidate,
    schemaVersion: 9,
    settings: { ...settings, notifications },
  };
}

export function migrateToCurrent(candidate: unknown, now = new Date()): MigrationResult {
  const initialVersion = detectVersion(candidate);

  if (initialVersion > CURRENT_SCHEMA_VERSION) {
    throw new UnsupportedSchemaVersionError(initialVersion);
  }

  let version = initialVersion;
  let migrated = candidate;

  while (version < CURRENT_SCHEMA_VERSION) {
    if (version === 0) {
      migrated = migrateV0ToV1(migrated, now);
      version = 1;
      continue;
    }

    if (version === 1) {
      migrated = migrateV1ToV2(migrated, now);
      version = 2;
      continue;
    }

    if (version === 2) {
      migrated = migrateV2ToV3(migrated, now);
      version = 3;
      continue;
    }

    if (version === 3) {
      migrated = migrateV3ToV4(migrated);
      version = 4;
      continue;
    }

    if (version === 4) {
      migrated = migrateV4ToV5(migrated);
      version = 5;
      continue;
    }

    if (version === 5) {
      migrated = migrateV5ToV6(migrated);
      version = 6;
      continue;
    }

    if (version === 6) {
      migrated = migrateV6ToV7(migrated);
      version = 7;
      continue;
    }

    if (version === 7) {
      migrated = migrateV7ToV8(migrated);
      version = 8;
      continue;
    }

    if (version === 8) {
      migrated = migrateV8ToV9(migrated);
      version = 9;
      continue;
    }

    throw new Error(`No migration is registered from schema version ${version}.`);
  }

  return {
    candidate: migrated,
    migratedFrom: initialVersion === CURRENT_SCHEMA_VERSION ? null : initialVersion,
  };
}
