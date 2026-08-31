import type { AppData, DailyTaskInstance, Project } from "@/types";

export interface ProjectActivityEntry {
  instanceId: string;
  date: string;
  title: string;
  status: DailyTaskInstance["status"];
  progress: number;
  actualDuration: number;
  updatedAt: string;
}

export interface ProjectProgressSummary {
  project: Project;
  effectiveProgress: number;
  taskCompletionProgress: number;
  timeSpentMinutes: number;
  completedTasks: number;
  totalTaskInstances: number;
  linkedTemplateCount: number;
  activities: ProjectActivityEntry[];
  lastActivityAt: string | null;
}

function taskProgress(instance: DailyTaskInstance) {
  return instance.status === "completed" ? 100 : instance.progress;
}

export function calculateProjectProgress(
  data: AppData,
  project: Project,
): ProjectProgressSummary {
  const linked = data.dailyTaskInstances.filter(
    (instance) => instance.snapshot.projectId === project.id,
  );
  const completionInstances = linked.filter(
    (instance) => instance.status !== "rescheduled",
  );
  const taskCompletionProgress = completionInstances.length
    ? Math.round(
        completionInstances.reduce(
          (sum, instance) => sum + taskProgress(instance),
          0,
        ) / completionInstances.length,
      )
    : 0;
  const activities = linked
    .map((instance) => ({
      instanceId: instance.id,
      date: instance.date,
      title: instance.snapshot.title,
      status: instance.status,
      progress: taskProgress(instance),
      actualDuration: instance.actualDuration,
      updatedAt: instance.updatedAt,
    }))
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));

  return {
    project,
    effectiveProgress:
      project.progressMode === "manual"
        ? project.manualProgress
        : taskCompletionProgress,
    taskCompletionProgress,
    timeSpentMinutes: Math.round(
      linked.reduce((sum, instance) => sum + instance.actualDuration, 0) * 100,
    ) / 100,
    completedTasks: completionInstances.filter(
      (instance) => instance.status === "completed",
    ).length,
    totalTaskInstances: completionInstances.length,
    linkedTemplateCount: data.routineTasks.filter(
      (task) => task.projectId === project.id,
    ).length,
    activities,
    lastActivityAt: activities[0]?.updatedAt ?? null,
  };
}

export function projectsNeedingProgressSync(data: AppData) {
  return data.projects
    .map((project) => calculateProjectProgress(data, project))
    .filter(
      (summary) =>
        Math.abs(summary.project.progress - summary.effectiveProgress) > 0.001,
    )
    .map((summary) => summary.project.id);
}

export function synchronizeProjectProgressInData(
  data: AppData,
  projectIds: string[] = data.projects.map((project) => project.id),
  now = new Date(),
) {
  const ids = new Set(projectIds);
  for (const project of data.projects) {
    if (!ids.has(project.id)) continue;
    const summary = calculateProjectProgress(data, project);
    if (Math.abs(project.progress - summary.effectiveProgress) <= 0.001) continue;
    project.progress = summary.effectiveProgress;
    project.updatedAt = now.toISOString();
  }
}
