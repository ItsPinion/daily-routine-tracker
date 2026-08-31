"use client";

import { useCallback, useMemo } from "react";
import { useAppData } from "@/hooks/use-app-data";
import {
  calculateProjectProgress,
  createProjectInData,
  deleteProjectInData,
  updateProjectInData,
  type ProjectInput,
} from "@/lib/projects";

export function useProjects() {
  const { data, updateData } = useAppData();
  const summaries = useMemo(
    () => data?.projects.map((project) => calculateProjectProgress(data, project)) ?? [],
    [data],
  );

  const createProject = useCallback(
    (input: ProjectInput) => {
      let createdId = "";
      updateData((draft) => {
        createdId = createProjectInData(draft, input).id;
      });
      return createdId;
    },
    [updateData],
  );

  const updateProject = useCallback(
    (projectId: string, input: ProjectInput) => {
      updateData((draft) => {
        updateProjectInData(draft, projectId, input);
      });
    },
    [updateData],
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      updateData((draft) => {
        deleteProjectInData(draft, projectId);
      });
    },
    [updateData],
  );

  return {
    summaries,
    goals: data?.goals ?? [],
    createProject,
    updateProject,
    deleteProject,
  };
}
