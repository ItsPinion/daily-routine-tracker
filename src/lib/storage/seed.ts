import { toLocalDateKey } from "@/lib/dates";
import type { AppData, RoutineTask } from "@/types";
import { createEmptyData } from "./defaults";

const DEMO_ROUTINE_ID = "demo_college_day";
const DEMO_PROJECT_ID = "demo_project_portfolio";
const DEMO_GOAL_ID = "demo_goal_deep_work";

export function createDemoData(now = new Date()): AppData {
  const data = createEmptyData(now);
  const timestamp = now.toISOString();
  const startDate = toLocalDateKey(now);

  data.routines.push({
    id: DEMO_ROUTINE_ID,
    name: "College day",
    description: "A balanced weekday for classes, focused study, and an intentional shutdown.",
    dayType: "weekday",
    customDays: [],
    isActive: true,
    color: "#5050c5",
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  data.projects.push({
    id: DEMO_PROJECT_ID,
    name: "Portfolio refresh",
    description: "A focused portfolio redesign project.",
    category: "Projects",
    status: "active",
    progressMode: "manual",
    manualProgress: 41,
    progress: 41,
    color: "#d97757",
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  data.goals.push({
    id: DEMO_GOAL_ID,
    title: "Build a deep-work habit",
    description: "Accumulate deliberate, distraction-free work.",
    targetValue: 30,
    currentValue: 8.5,
    manualValue: 8.5,
    progressMode: "manual",
    unit: "hours",
    deadline: null,
    status: "in_progress",
    projectId: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  const taskDefinitions: Array<
    Pick<
      RoutineTask,
      | "id"
      | "title"
      | "category"
      | "priority"
      | "type"
      | "scheduledStart"
      | "scheduledEnd"
      | "estimatedDuration"
      | "projectId"
      | "goalId"
    >
  > = [
    {
      id: "demo_task_wake",
      title: "Wake up & reset",
      category: "Wellbeing",
      priority: "medium",
      type: "time_block",
      scheduledStart: "07:00",
      scheduledEnd: "07:20",
      estimatedDuration: 20,
      projectId: null,
      goalId: null,
    },
    {
      id: "demo_task_breakfast",
      title: "Breakfast",
      category: "Wellbeing",
      priority: "medium",
      type: "time_block",
      scheduledStart: "07:30",
      scheduledEnd: "08:00",
      estimatedDuration: 30,
      projectId: null,
      goalId: null,
    },
    {
      id: "demo_task_college",
      title: "College",
      category: "Study",
      priority: "high",
      type: "time_block",
      scheduledStart: "08:30",
      scheduledEnd: "14:00",
      estimatedDuration: 330,
      projectId: null,
      goalId: null,
    },
    {
      id: "demo_task_coding",
      title: "Coding practice",
      category: "Coding",
      priority: "high",
      type: "duration",
      scheduledStart: "17:00",
      scheduledEnd: "18:15",
      estimatedDuration: 75,
      projectId: null,
      goalId: DEMO_GOAL_ID,
    },
    {
      id: "demo_task_dsa",
      title: "DSA practice",
      category: "Study",
      priority: "high",
      type: "quantity",
      scheduledStart: "19:00",
      scheduledEnd: "20:00",
      estimatedDuration: 60,
      projectId: null,
      goalId: DEMO_GOAL_ID,
    },
    {
      id: "demo_task_project",
      title: "Portfolio project",
      category: "Projects",
      priority: "critical",
      type: "duration",
      scheduledStart: "21:00",
      scheduledEnd: "22:15",
      estimatedDuration: 75,
      projectId: DEMO_PROJECT_ID,
      goalId: DEMO_GOAL_ID,
    },
    {
      id: "demo_task_review",
      title: "Daily review",
      category: "Planning",
      priority: "medium",
      type: "checklist",
      scheduledStart: "22:30",
      scheduledEnd: "22:45",
      estimatedDuration: 15,
      projectId: null,
      goalId: null,
    },
  ];

  data.routineTasks = taskDefinitions.map((task, order) => ({
    ...task,
    routineId: DEMO_ROUTINE_ID,
    description: "",
    targetValue: task.type === "quantity" ? 10 : null,
    targetUnit: task.type === "quantity" ? "problems" : null,
    order,
    isRecurring: true,
    recurrence: {
      frequency: "weekly",
      interval: 1,
      daysOfWeek: [1, 2, 3, 4, 5],
      startDate,
      endDate: null,
    },
    createdAt: timestamp,
    updatedAt: timestamp,
  }));

  data.settings.defaultRoutineId = DEMO_ROUTINE_ID;
  return data;
}
