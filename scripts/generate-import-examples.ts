import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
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
import { createGoalInData, synchronizeGoalProgressInData } from "../src/lib/goals";
import { createProjectInData, synchronizeProjectProgressInData } from "../src/lib/projects";
import { recalculateDailyScoreInData } from "../src/lib/scoring";
import { createRoutineInData } from "../src/lib/routines";
import {
  APPLICATION_ID,
  appDataSchema,
  createDemoData,
} from "../src/lib/storage";

const outputDirectory = resolve("examples/import");
const exportedAt = "2026-08-27T10:00:00.000Z";
let sequence = 0;
const createId = (prefix: string) => `${prefix}_demo_${String(++sequence).padStart(5, "0")}`;

function weekdays(start: string, count: number) {
  const dates: string[] = [];
  const date = new Date(`${start}T12:00:00`);
  while (dates.length < count) {
    const day = date.getDay();
    if (day >= 1 && day <= 5) {
      dates.push(
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
      );
    }
    date.setDate(date.getDate() + 1);
  }
  return dates;
}

async function main() {
  await mkdir(outputDirectory, { recursive: true });
  const seedDate = new Date("2026-05-01T08:00:00.000Z");
  const data = createDemoData(seedDate);

  const learningProject = createProjectInData(
    data,
    {
      name: "Learning platform",
      description: "Build and document a local-first study platform.",
      category: "Coding",
      status: "active",
      progressMode: "task_completion",
      manualProgress: 0,
      color: "#5050c5",
    },
    { now: seedDate, createId },
  );
  const examProject = createProjectInData(
    data,
    {
      name: "Semester exam preparation",
      description: "Prepare core subjects with repeated problem practice.",
      category: "Study",
      status: "active",
      progressMode: "manual",
      manualProgress: 58,
      color: "#c46b43",
    },
    { now: seedDate, createId },
  );
  const problemGoal = createGoalInData(
    data,
    {
      title: "Solve 500 DSA problems",
      description: "Accumulate completed problems from linked DSA tasks.",
      targetValue: 500,
      manualValue: 25,
      unit: "problems",
      deadline: "2026-12-31",
      status: "in_progress",
      progressMode: "combined",
      projectId: examProject.id,
    },
    { now: seedDate, createId },
  );
  const buildGoal = createGoalInData(
    data,
    {
      title: "Ship 80 project hours",
      description: "Track focused project execution time.",
      targetValue: 80,
      manualValue: 5,
      unit: "hours",
      deadline: "2026-11-30",
      status: "in_progress",
      progressMode: "combined",
      projectId: learningProject.id,
    },
    { now: seedDate, createId },
  );

  const codingTask = data.routineTasks.find((task) => task.title === "Coding practice")!;
  const dsaTask = data.routineTasks.find((task) => task.title === "DSA practice")!;
  const portfolioTask = data.routineTasks.find((task) => task.title === "Portfolio project")!;
  codingTask.projectId = learningProject.id;
  codingTask.goalId = buildGoal.id;
  dsaTask.projectId = examProject.id;
  dsaTask.goalId = problemGoal.id;
  portfolioTask.projectId = learningProject.id;
  portfolioTask.goalId = buildGoal.id;

  createRoutineInData(
    data,
    {
      templateId: "weekend",
      name: "Weekend reset",
      description: "Recovery, personal projects, and weekly planning.",
      dayType: "weekend",
      customDays: [],
      isActive: true,
      color: "#216b57",
    },
    { now: seedDate, createId },
  );
  createRoutineInData(
    data,
    {
      templateId: "project",
      name: "Deep project day",
      description: "Protected build sessions and delivery review.",
      dayType: "custom",
      customDays: [6],
      isActive: true,
      color: "#3d7bb6",
    },
    { now: seedDate, createId },
  );

  const dates = weekdays("2026-05-04", 60);
  const collegeRoutine = data.routines.find((routine) => routine.id === "demo_college_day")!;
  createRoutineVersionInData(
    data,
    collegeRoutine.id,
    {
      name: "Baseline semester",
      notes: "Original college-day structure.",
      activeFrom: dates[0],
    },
    { now: seedDate, createId },
  );

  dates.forEach((date, dayIndex) => {
    if (dayIndex === 20) {
      codingTask.estimatedDuration = 90;
      codingTask.updatedAt = `${date}T06:00:00.000Z`;
      createRoutineVersionInData(
        data,
        collegeRoutine.id,
        {
          name: "Longer coding block",
          notes: "Increased coding estimate after observing regular overruns.",
          activeFrom: date,
        },
        { now: new Date(`${date}T06:00:00.000Z`), createId },
      );
    }
    if (dayIndex === 40) {
      dsaTask.estimatedDuration = 75;
      dsaTask.updatedAt = `${date}T06:00:00.000Z`;
      createRoutineVersionInData(
        data,
        collegeRoutine.id,
        {
          name: "Balanced evening",
          notes: "Extended DSA and retained the longer coding estimate.",
          activeFrom: date,
        },
        { now: new Date(`${date}T06:00:00.000Z`), createId },
      );
    }

    const executionTime = new Date(`${date}T22:30:00.000Z`);
    materializeDailyPlanInData(data, date, {
      now: executionTime,
      createId,
    });
    const plan = data.dailyPlans.find((candidate) => candidate.date === date)!;
    const instances = plan.taskInstanceIds.map(
      (id) => data.dailyTaskInstances.find((instance) => instance.id === id)!,
    );

    instances.forEach((instance, taskIndex) => {
      const selector = (dayIndex * 3 + taskIndex) % 11;
      const estimated = instance.snapshot.estimatedDuration ?? 20;
      if (instance.snapshot.title === "Coding practice" && dayIndex % 4 === 0) {
        postponeDailyTaskInData(data, instance.id, "18:30", "20:00", {
          now: executionTime,
          createId,
        });
      }

      if (selector <= 6) {
        completeDailyTaskInData(data, instance.id, {
          now: executionTime,
          createId,
        });
        instance.actualDuration = Math.round(
          estimated * (0.8 + ((dayIndex + taskIndex) % 5) * 0.12),
        );
        if (instance.snapshot.type === "quantity") {
          instance.actualValue = 8 + ((dayIndex + taskIndex) % 8);
        }
      } else if (selector === 7 || selector === 8) {
        const progress = selector === 7 ? 40 : 65;
        saveTaskProgressInData(
          data,
          instance.id,
          {
            progress,
            actualValue:
              instance.snapshot.type === "quantity"
                ? Math.round(((instance.snapshot.targetValue ?? 10) * progress) / 100)
                : null,
            actualDuration: Math.round((estimated * progress) / 100),
            notes: "Partial completion recorded in the demonstration backup.",
          },
          { now: executionTime, createId },
        );
      } else if (selector === 9) {
        skipDailyTaskInData(
          data,
          instance.id,
          "Lower priority during this demonstration day.",
          { now: executionTime, createId },
        );
      } else {
        missDailyTaskInData(data, instance.id, {
          now: executionTime,
          createId,
        });
      }
    });

    recalculateDailyScoreInData(data, date, {
      now: executionTime,
      createId,
    });
    const log = data.dailyLogs.find((candidate) => candidate.date === date)!;
    log.energy = 2 + (dayIndex % 4);
    log.focus = 2 + ((dayIndex + 1) % 4);
    log.stress = 1 + ((dayIndex + 2) % 5);
    log.notes = `Demonstration reflection for ${date}.`;
  });

  synchronizeGoalProgressInData(data, undefined, new Date(exportedAt));
  synchronizeProjectProgressInData(data, undefined, new Date(exportedAt));
  data.meta.updatedAt = exportedAt;
  const validated = appDataSchema.parse(data);
  const validEnvelope = {
    application: APPLICATION_ID,
    exportedAt,
    data: validated,
  };
  const invalidEnvelope = {
    application: APPLICATION_ID,
    exportedAt,
    data: {
      schemaVersion: 999,
      meta: "must be an object, not a string",
      routines: "must be an array",
      routineTasks: [],
      dailyPlans: [{ id: "broken-plan", date: "not-a-date" }],
      dailyTaskInstances: [],
      projects: [],
      goals: [],
      settings: null,
    },
  };

  const generatedDataSchema = z.toJSONSchema(appDataSchema);
  const { $schema: _nestedSchema, ...dataSchema } = generatedDataSchema;
  void _nestedSchema;
  const backupSchema = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "https://daily-os.local/schemas/routine-tracker-backup-v8.json",
    title: "Daily OS backup or raw application document (schema v8)",
    $comment:
      "Cross-record ID relationships, non-overlapping version ranges, and timer/task status agreement are additionally checked by the application validator.",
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
    writeFile(
      resolve(outputDirectory, "routine-tracker-backup-valid-large-v8.json"),
      JSON.stringify(validEnvelope, null, 2),
    ),
    writeFile(
      resolve(outputDirectory, "routine-tracker-backup-invalid.json"),
      JSON.stringify(invalidEnvelope, null, 2),
    ),
    writeFile(
      resolve(outputDirectory, "routine-tracker-backup-schema-v8.json"),
      JSON.stringify(backupSchema, null, 2),
    ),
  ]);

  console.log(
    JSON.stringify({
      schemaVersion: validated.schemaVersion,
      routines: validated.routines.length,
      routineTasks: validated.routineTasks.length,
      routineVersions: validated.routineVersions.length,
      dailyPlans: validated.dailyPlans.length,
      dailyTaskInstances: validated.dailyTaskInstances.length,
      dailyLogs: validated.dailyLogs.length,
      projects: validated.projects.length,
      goals: validated.goals.length,
    }),
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
