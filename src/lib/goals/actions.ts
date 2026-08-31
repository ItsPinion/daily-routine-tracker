import { createId } from "@/lib/ids";
import { calculateGoalProgress } from "./progress";
import type {
  AppData,
  Goal,
  GoalProgressMode,
  GoalStatus,
  ISODate,
} from "@/types";

export interface GoalInput {
  title: string;
  description: string;
  targetValue: number;
  manualValue: number;
  unit: string;
  deadline: ISODate | null;
  status: GoalStatus;
  progressMode: GoalProgressMode;
  projectId: string | null;
}

interface GoalActionOptions {
  now?: Date;
  createId?: (prefix: string) => string;
}

function validateInput(input: GoalInput) {
  if (!input.title.trim()) throw new Error("Give this goal a name.");
  if (!Number.isFinite(input.targetValue) || input.targetValue <= 0) {
    throw new Error("Target must be greater than zero.");
  }
  if (!Number.isFinite(input.manualValue) || input.manualValue < 0) {
    throw new Error("Manual progress cannot be negative.");
  }
  if (!input.unit.trim()) throw new Error("Add a progress unit.");
}

export function createGoalInData(
  data: AppData,
  input: GoalInput,
  options: GoalActionOptions = {},
) {
  validateInput(input);
  if (input.projectId && !data.projects.some((project) => project.id === input.projectId)) {
    throw new Error("Selected project no longer exists.");
  }
  const now = options.now ?? new Date();
  const idFactory = options.createId ?? createId;
  const timestamp = now.toISOString();
  const goal: Goal = {
    id: idFactory("goal"),
    title: input.title.trim(),
    description: input.description.trim(),
    targetValue: input.targetValue,
    currentValue: input.progressMode === "linked_tasks" ? 0 : input.manualValue,
    manualValue: input.manualValue,
    progressMode: input.progressMode,
    unit: input.unit.trim(),
    deadline: input.deadline,
    status: input.status,
    projectId: input.projectId,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  data.goals.push(goal);
  return goal;
}

export function updateGoalInData(
  data: AppData,
  goalId: string,
  input: GoalInput,
  options: GoalActionOptions = {},
) {
  validateInput(input);
  const goal = data.goals.find((candidate) => candidate.id === goalId);
  if (!goal) throw new Error("Goal not found.");
  if (input.projectId && !data.projects.some((project) => project.id === input.projectId)) {
    throw new Error("Selected project no longer exists.");
  }
  goal.title = input.title.trim();
  goal.description = input.description.trim();
  goal.targetValue = input.targetValue;
  goal.manualValue = input.manualValue;
  goal.progressMode = input.progressMode;
  goal.unit = input.unit.trim();
  goal.deadline = input.deadline;
  goal.status = input.status;
  goal.projectId = input.projectId;
  goal.updatedAt = (options.now ?? new Date()).toISOString();
  goal.currentValue = calculateGoalProgress(data, goal).effectiveValue;
  return goal;
}

export function deleteGoalInData(data: AppData, goalId: string) {
  const exists = data.goals.some((goal) => goal.id === goalId);
  if (!exists) return false;
  data.goals = data.goals.filter((goal) => goal.id !== goalId);
  for (const task of data.routineTasks) {
    if (task.goalId === goalId) {
      task.goalId = null;
      task.updatedAt = new Date().toISOString();
    }
  }
  return true;
}
