import { writeFile } from "node:fs/promises";
import { z } from "zod";
import {
  completeDailyTaskInData,
  materializeDailyPlanInData,
  missDailyTaskInData,
  postponeDailyTaskInData,
  saveTaskProgressInData,
  skipDailyTaskInData,
} from "../src/lib/daily";
import { createRoutineVersionInData } from "../src/lib/experiments";
import { recalculateDailyScoreInData } from "../src/lib/scoring";
import { APPLICATION_ID, appDataSchema, createDemoData } from "../src/lib/storage";

const outputRoot = "/home/user";
const exportedAt = "2026-08-27T10:00:00.000Z";
let idNumber = 0;
const createId = (prefix: string) => `${prefix}_large_demo_${String(++idNumber).padStart(6, "0")}`;

function createWeekdays(start: string, count: number) {
  const result: string[] = [];
  const cursor = new Date(`${start}T12:00:00`);
  while (result.length < count) {
    if (cursor.getDay() >= 1 && cursor.getDay() <= 5) {
      result.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`);
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return result;
}

async function main() {
  const data = createDemoData(new Date("2026-04-27T08:00:00.000Z"));
  const dates = createWeekdays("2026-05-04", 60);
  const routine = data.routines[0];
  createRoutineVersionInData(data, routine.id, { name: "Semester baseline", notes: "Initial demonstration version", activeFrom: dates[0] }, { now: new Date(`${dates[0]}T06:00:00Z`), createId });

  dates.forEach((date, dayIndex) => {
    if (dayIndex === 20 || dayIndex === 40) {
      const coding = data.routineTasks.find((task) => task.title === "Coding practice")!;
      coding.estimatedDuration = (coding.estimatedDuration ?? 0) + 15;
      coding.updatedAt = `${date}T06:00:00.000Z`;
      createRoutineVersionInData(data, routine.id, { name: dayIndex === 20 ? "Longer coding block" : "Balanced evening", notes: "Demonstration routine adjustment", activeFrom: date }, { now: new Date(`${date}T06:00:00Z`), createId });
    }

    const actionTime = new Date(`${date}T20:30:00Z`);
    materializeDailyPlanInData(data, date, { now: actionTime, createId });
    const plan = data.dailyPlans.find((candidate) => candidate.date === date)!;
    const instances = plan.taskInstanceIds.map((id) => data.dailyTaskInstances.find((instance) => instance.id === id)!);

    instances.forEach((instance, taskIndex) => {
      const selector = (dayIndex * 5 + taskIndex) % 12;
      const estimate = instance.snapshot.estimatedDuration ?? 20;
      if (instance.snapshot.title === "Coding practice" && dayIndex % 5 === 0) {
        postponeDailyTaskInData(data, instance.id, "18:30", "20:00", { now: actionTime, createId });
      }
      if (selector <= 7) {
        completeDailyTaskInData(data, instance.id, { now: actionTime, createId });
        instance.actualDuration = Math.round(estimate * (0.82 + ((dayIndex + taskIndex) % 5) * 0.11));
        if (instance.snapshot.type === "quantity") instance.actualValue = 8 + ((dayIndex + taskIndex) % 8);
      } else if (selector <= 9) {
        const progress = selector === 8 ? 40 : 65;
        saveTaskProgressInData(data, instance.id, {
          progress,
          actualValue: instance.snapshot.type === "quantity" ? Math.round(((instance.snapshot.targetValue ?? 10) * progress) / 100) : null,
          actualDuration: Math.round((estimate * progress) / 100),
          notes: "Partial result in the large demonstration backup.",
        }, { now: actionTime, createId });
      } else if (selector === 10) {
        skipDailyTaskInData(data, instance.id, "Demonstration schedule conflict", { now: actionTime, createId });
      } else {
        missDailyTaskInData(data, instance.id, { now: actionTime, createId });
      }
    });

    recalculateDailyScoreInData(data, date, { now: actionTime, createId });
    const log = data.dailyLogs.find((candidate) => candidate.date === date)!;
    log.energy = 2 + (dayIndex % 4);
    log.focus = 2 + ((dayIndex + 1) % 4);
    log.stress = 1 + ((dayIndex + 2) % 5);
    log.notes = `Demonstration reflection for ${date}.`;
  });

  data.meta.updatedAt = exportedAt;
  const validated = appDataSchema.parse(data);
  const validBackup = { application: APPLICATION_ID, exportedAt, data: validated };
  const invalidBackup = {
    application: APPLICATION_ID,
    exportedAt,
    data: {
      schemaVersion: 999,
      meta: "INVALID: expected object",
      routines: "INVALID: expected array",
      routineTasks: [],
      routineVersions: [],
      dailyPlans: [{ id: "bad-plan", date: "not-a-date" }],
      dailyTaskInstances: [],
      dailyLogs: [],
      focusTimer: { status: "flying" },
      projects: [],
      goals: [],
      settings: null,
    },
  };

  const generated = z.toJSONSchema(appDataSchema);
  const { $schema: _nested, ...dataSchema } = generated;
  void _nested;
  const backupSchema = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "https://daily-os.local/schema/backup-v8.json",
    title: "Daily OS backup schema v8",
    $comment: "The app additionally validates cross-record relationships and non-overlapping ranges.",
    oneOf: [
      dataSchema,
      {
        type: "object",
        additionalProperties: false,
        required: ["application", "exportedAt", "data"],
        properties: {
          application: { const: APPLICATION_ID },
          exportedAt: { type: "string", format: "date-time" },
          data: dataSchema,
        },
      },
    ],
  };

  await Promise.all([
    writeFile(`${outputRoot}/DEMO_IMPORT_VALID_LARGE.json`, JSON.stringify(validBackup, null, 2)),
    writeFile(`${outputRoot}/DEMO_IMPORT_INVALID.json`, JSON.stringify(invalidBackup, null, 2)),
    writeFile(`${outputRoot}/DEMO_IMPORT_SCHEMA_V8.json`, JSON.stringify(backupSchema, null, 2)),
  ]);
  console.log(JSON.stringify({ schema: validated.schemaVersion, plans: validated.dailyPlans.length, instances: validated.dailyTaskInstances.length, logs: validated.dailyLogs.length }));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
