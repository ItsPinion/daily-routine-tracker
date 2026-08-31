"use client";

import { useCallback, useMemo } from "react";
import { useAppData } from "@/hooks/use-app-data";
import {
  calculateRoutineVersionPerformance,
  createRoutineVersionInData,
  deleteLatestRoutineVersionInData,
  updateRoutineVersionInData,
  type RoutineVersionInput,
} from "@/lib/experiments";

export function useExperiments() {
  const { data, updateData } = useAppData();
  const performances = useMemo(
    () =>
      data?.routineVersions.map((version) =>
        calculateRoutineVersionPerformance(data, version),
      ) ?? [],
    [data],
  );

  const createVersion = useCallback(
    (routineId: string, input: RoutineVersionInput) => {
      let createdId = "";
      updateData((draft) => {
        createdId = createRoutineVersionInData(draft, routineId, input).id;
      });
      return createdId;
    },
    [updateData],
  );

  const updateVersion = useCallback(
    (versionId: string, input: Pick<RoutineVersionInput, "name" | "notes">) => {
      updateData((draft) => {
        updateRoutineVersionInData(draft, versionId, input);
      });
    },
    [updateData],
  );

  const deleteVersion = useCallback(
    (versionId: string) => {
      updateData((draft) => {
        deleteLatestRoutineVersionInData(draft, versionId);
      });
    },
    [updateData],
  );

  return {
    routines: data?.routines ?? [],
    versions: data?.routineVersions ?? [],
    performances,
    createVersion,
    updateVersion,
    deleteVersion,
  };
}
