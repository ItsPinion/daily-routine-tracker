import { createId } from "@/lib/ids";
import { calculateProjectProgress } from "./progress";
import type {
  AppData,
  Project,
  ProjectProgressMode,
  ProjectStatus,
} from "@/types";

export interface ProjectInput {
  name: string;
  description: string;
  category: string;
  status: ProjectStatus;
  progressMode: ProjectProgressMode;
  manualProgress: number;
  color: string;
}

interface ProjectActionOptions {
  now?: Date;
  createId?: (prefix: string) => string;
}

function validateInput(input: ProjectInput) {
  if (!input.name.trim()) throw new Error("Give this project a name.");
  if (!input.category.trim()) throw new Error("Add a project category.");
  if (
    !Number.isFinite(input.manualProgress) ||
    input.manualProgress < 0 ||
    input.manualProgress > 100
  ) {
    throw new Error("Manual progress must be between 0 and 100.");
  }
  if (!input.color.trim()) throw new Error("Choose a project color.");
}

export function createProjectInData(
  data: AppData,
  input: ProjectInput,
  options: ProjectActionOptions = {},
) {
  validateInput(input);
  const timestamp = (options.now ?? new Date()).toISOString();
  const idFactory = options.createId ?? createId;
  const project: Project = {
    id: idFactory("project"),
    name: input.name.trim(),
    description: input.description.trim(),
    category: input.category.trim(),
    status: input.status,
    progressMode: input.progressMode,
    manualProgress: input.manualProgress,
    progress: input.progressMode === "manual" ? input.manualProgress : 0,
    color: input.color,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  data.projects.push(project);
  return project;
}

export function updateProjectInData(
  data: AppData,
  projectId: string,
  input: ProjectInput,
  options: ProjectActionOptions = {},
) {
  validateInput(input);
  const project = data.projects.find((candidate) => candidate.id === projectId);
  if (!project) throw new Error("Project not found.");
  project.name = input.name.trim();
  project.description = input.description.trim();
  project.category = input.category.trim();
  project.status = input.status;
  project.progressMode = input.progressMode;
  project.manualProgress = input.manualProgress;
  project.color = input.color;
  project.updatedAt = (options.now ?? new Date()).toISOString();
  project.progress = calculateProjectProgress(data, project).effectiveProgress;
  return project;
}

export function deleteProjectInData(
  data: AppData,
  projectId: string,
  options: ProjectActionOptions = {},
) {
  const exists = data.projects.some((project) => project.id === projectId);
  if (!exists) return false;
  const timestamp = (options.now ?? new Date()).toISOString();
  data.projects = data.projects.filter((project) => project.id !== projectId);
  for (const task of data.routineTasks) {
    if (task.projectId === projectId) {
      task.projectId = null;
      task.updatedAt = timestamp;
    }
  }
  for (const goal of data.goals) {
    if (goal.projectId === projectId) {
      goal.projectId = null;
      goal.updatedAt = timestamp;
    }
  }
  return true;
}
