import { describe, expect, it } from "vitest";
import { createDailyTaskInstance } from "@/lib/data-model";
import {
  materializeDailyPlanInData,
  startDailyTaskInData,
} from "@/lib/daily";
import { createDemoData } from "./seed";
import { migrateToCurrent } from "./migrations";
import { appDataSchema } from "./schema";
import { UnsupportedSchemaVersionError } from "./errors";

const now = new Date("2026-08-26T10:00:00.000Z");

describe("storage migrations", () => {
  it("migrates schema v1 history through the current independently readable schema", () => {
    const current = createDemoData(now);
    const task = current.routineTasks.find((candidate) => candidate.projectId !== null)!;
    const instance = createDailyTaskInstance({
      task,
      routine: current.routines[0],
      project: current.projects[0],
      goal: current.goals[0],
      date: "2026-08-26",
      now,
      id: "legacy_instance",
    });
    current.dailyTaskInstances.push(instance);
    current.dailyLogs.push({
      id: "legacy_log",
      date: "2026-08-26",
      energy: 4,
      focus: 4,
      stress: 2,
      notes: "A productive day",
      dailyScore: 82,
      scoreBreakdown: {
        algorithmVersion: 1,
        calculatedAt: now.toISOString(),
        total: 82,
        components: [
          {
            key: "completion",
            label: "Completion",
            score: 82,
            weight: 1,
            explanation: "Test component",
          },
        ],
      },
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });

    const legacy = structuredClone(current) as unknown as {
      schemaVersion: number;
      dailyTaskInstances: Array<{
        actualValue?: unknown;
        rescheduledFromInstanceId?: unknown;
        statusHistory?: unknown;
        snapshot: Record<string, unknown>;
      }>;
      dailyLogs: Array<Record<string, unknown>>;
    };
    legacy.schemaVersion = 1;
    delete legacy.dailyTaskInstances[0].actualValue;
    delete legacy.dailyTaskInstances[0].rescheduledFromInstanceId;
    delete legacy.dailyTaskInstances[0].statusHistory;
    delete legacy.dailyTaskInstances[0].snapshot.routineName;
    delete legacy.dailyTaskInstances[0].snapshot.sourceTaskUpdatedAt;
    delete legacy.dailyTaskInstances[0].snapshot.order;
    delete legacy.dailyTaskInstances[0].snapshot.projectName;
    delete legacy.dailyTaskInstances[0].snapshot.goalTitle;
    delete legacy.dailyLogs[0].scoreBreakdown;

    const migration = migrateToCurrent(legacy, now);
    const parsed = appDataSchema.parse(migration.candidate);
    const migratedInstance = parsed.dailyTaskInstances[0];
    const migratedLog = parsed.dailyLogs[0];

    expect(migration.migratedFrom).toBe(1);
    expect(parsed.schemaVersion).toBe(9);
    expect(parsed.dailyPlans[0].taskInstanceIds).toEqual(["legacy_instance"]);
    expect(migratedInstance.snapshot.routineName).toBe("College day");
    expect(migratedInstance.snapshot.projectName).toBe("Portfolio refresh");
    expect(migratedInstance.snapshot.goalTitle).toBe("Build a deep-work habit");
    expect(migratedInstance.actualValue).toBeNull();
    expect(migratedInstance.statusHistory.at(-1)?.toStatus).toBe("pending");
    expect(migratedLog.dailyScore).toBe(82);
    expect(migratedLog.scoreBreakdown?.components[0].key).toBe("legacy");
  });

  it("migrates schema v2 instances into one frozen daily plan per date", () => {
    const current = createDemoData(now);
    let id = 0;
    materializeDailyPlanInData(current, "2026-08-26", {
      now,
      createId: (prefix) => `${prefix}_${++id}`,
    });
    const legacy = structuredClone(current) as unknown as {
      schemaVersion: number;
      dailyPlans?: unknown;
    };
    legacy.schemaVersion = 2;
    delete legacy.dailyPlans;

    const migration = migrateToCurrent(legacy, now);
    const parsed = appDataSchema.parse(migration.candidate);

    expect(migration.migratedFrom).toBe(2);
    expect(parsed.schemaVersion).toBe(9);
    expect(parsed.dailyPlans).toHaveLength(1);
    expect(parsed.dailyPlans[0].taskInstanceIds).toHaveLength(7);
  });

  it("migrates schema v3 execution records without changing planned snapshots", () => {
    const current = createDemoData(now);
    let id = 0;
    materializeDailyPlanInData(current, "2026-08-26", {
      now,
      createId: (prefix) => `${prefix}_${++id}`,
    });
    const originalPlannedStart = current.dailyTaskInstances[0].snapshot.scheduledStart;
    const legacy = structuredClone(current) as unknown as {
      schemaVersion: number;
      dailyTaskInstances: Array<Record<string, unknown>>;
    };
    legacy.schemaVersion = 3;
    for (const instance of legacy.dailyTaskInstances) {
      delete instance.scheduledStartOverride;
      delete instance.scheduledEndOverride;
    }

    const migration = migrateToCurrent(legacy, now);
    const parsed = appDataSchema.parse(migration.candidate);

    expect(migration.migratedFrom).toBe(3);
    expect(parsed.schemaVersion).toBe(9);
    expect(parsed.dailyTaskInstances[0].scheduledStartOverride).toBeNull();
    expect(parsed.dailyTaskInstances[0].snapshot.scheduledStart).toBe(originalPlannedStart);
  });

  it("migrates schema v4 goals by preserving current progress as manual progress", () => {
    const current = createDemoData(now);
    const legacy = structuredClone(current) as unknown as {
      schemaVersion: number;
      goals: Array<Record<string, unknown>>;
    };
    legacy.schemaVersion = 4;
    delete legacy.goals[0].manualValue;
    delete legacy.goals[0].progressMode;

    const migration = migrateToCurrent(legacy, now);
    const parsed = appDataSchema.parse(migration.candidate);

    expect(migration.migratedFrom).toBe(4);
    expect(parsed.schemaVersion).toBe(9);
    expect(parsed.goals[0].manualValue).toBe(8.5);
    expect(parsed.goals[0].currentValue).toBe(8.5);
    expect(parsed.goals[0].progressMode).toBe("manual");
  });

  it("migrates schema v5 projects to explicit manual progress without inventing completion", () => {
    const current = createDemoData(now);
    const legacy = structuredClone(current) as unknown as {
      schemaVersion: number;
      projects: Array<Record<string, unknown>>;
    };
    legacy.schemaVersion = 5;
    delete legacy.projects[0].progressMode;
    delete legacy.projects[0].manualProgress;
    delete legacy.projects[0].progress;

    const migration = migrateToCurrent(legacy, now);
    const parsed = appDataSchema.parse(migration.candidate);

    expect(migration.migratedFrom).toBe(5);
    expect(parsed.schemaVersion).toBe(9);
    expect(parsed.projects[0].progressMode).toBe("manual");
    expect(parsed.projects[0].manualProgress).toBe(0);
    expect(parsed.projects[0].progress).toBe(0);
  });

  it("migrates schema v6 active execution into a persistent focus timer", () => {
    const current = createDemoData(now);
    let id = 0;
    const createId = (prefix: string) => `${prefix}_${++id}`;
    materializeDailyPlanInData(current, "2026-08-26", { now, createId });
    const running = current.dailyTaskInstances[0];
    startDailyTaskInData(current, running.id, { now, createId });
    const legacy = structuredClone(current) as unknown as {
      schemaVersion: number;
      focusTimer?: unknown;
    };
    legacy.schemaVersion = 6;
    delete legacy.focusTimer;

    const migration = migrateToCurrent(legacy, now);
    const parsed = appDataSchema.parse(migration.candidate);

    expect(migration.migratedFrom).toBe(6);
    expect(parsed.schemaVersion).toBe(9);
    expect(parsed.focusTimer?.instanceId).toBe(running.id);
    expect(parsed.focusTimer?.status).toBe("running");
    expect(parsed.focusTimer?.segmentStartedAt).toBe(now.toISOString());
  });

  it("migrates schema v7 plans to unversioned experiment metadata without inventing history", () => {
    const current = createDemoData(now);
    let id = 0;
    materializeDailyPlanInData(current, "2026-08-26", {
      now,
      createId: (prefix) => `${prefix}_${++id}`,
    });
    const legacy = structuredClone(current) as unknown as {
      schemaVersion: number;
      routineVersions?: unknown;
      dailyPlans: Array<Record<string, unknown>>;
    };
    legacy.schemaVersion = 7;
    delete legacy.routineVersions;
    delete legacy.dailyPlans[0].routineVersionId;
    delete legacy.dailyPlans[0].routineVersionNumber;
    delete legacy.dailyPlans[0].routineVersionName;

    const migration = migrateToCurrent(legacy, now);
    const parsed = appDataSchema.parse(migration.candidate);

    expect(migration.migratedFrom).toBe(7);
    expect(parsed.schemaVersion).toBe(9);
    expect(parsed.routineVersions).toEqual([]);
    expect(parsed.dailyPlans[0].routineVersionId).toBeNull();
    expect(parsed.dailyPlans[0].routineVersionNumber).toBeNull();
    expect(parsed.dailyPlans[0].routineVersionName).toBeNull();
  });

  it("migrates v8 notification preferences into the independently configurable v9 model", () => {
    const current = createDemoData(now);
    const legacy = structuredClone(current) as unknown as {
      schemaVersion: number;
      settings: { notifications: Record<string, unknown> };
    };
    legacy.schemaVersion = 8;
    legacy.settings.notifications = { dailyReview: true, taskReminders: true };

    const parsed = appDataSchema.parse(migrateToCurrent(legacy, now).candidate);

    expect(parsed.schemaVersion).toBe(9);
    expect(parsed.settings.notifications).toEqual({
      taskReminders: true,
      routineReminders: false,
      dailyPlanning: true,
      weeklyReview: false,
      dailyPlanningTime: "08:00",
      weeklyReviewDay: 0,
      weeklyReviewTime: "18:00",
    });
  });

  it("refuses data created by a newer unsupported application schema", () => {
    expect(() => migrateToCurrent({ schemaVersion: 999 }, now)).toThrow(
      UnsupportedSchemaVersionError,
    );
  });
});
