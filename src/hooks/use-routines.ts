"use client";

import { useCallback, useMemo } from "react";
import { useAppData } from "@/hooks/use-app-data";
import {
  createRoutineInData,
  createRoutineTaskInData,
  deleteRoutineInData,
  deleteRoutineTaskInData,
  moveRoutineTaskInData,
  setDefaultRoutineInData,
  setRoutineActiveInData,
  updateRoutineInData,
  updateRoutineTaskInData,
  type CreateRoutineInput,
  type RoutineInput,
  type RoutineTaskInput,
} from "@/lib/routines";

export function useRoutines() {
  const { data, updateData } = useAppData();

  const routines = useMemo(
    () => [...(data?.routines ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [data?.routines],
  );

  const createRoutine = useCallback(
    (input: CreateRoutineInput) => {
      let createdId = "";
      updateData((draft) => {
        createdId = createRoutineInData(draft, input).routine.id;
      });
      return createdId;
    },
    [updateData],
  );

  const updateRoutine = useCallback(
    (routineId: string, input: RoutineInput) => {
      updateData((draft) => {
        updateRoutineInData(draft, routineId, input);
      });
    },
    [updateData],
  );

  const deleteRoutine = useCallback(
    (routineId: string) => {
      updateData((draft) => {
        deleteRoutineInData(draft, routineId);
      });
    },
    [updateData],
  );

  const setRoutineActive = useCallback(
    (routineId: string, isActive: boolean) => {
      updateData((draft) => {
        setRoutineActiveInData(draft, routineId, isActive);
      });
    },
    [updateData],
  );

  const setDefaultRoutine = useCallback(
    (routineId: string) => {
      updateData((draft) => {
        setDefaultRoutineInData(draft, routineId);
      });
    },
    [updateData],
  );

  const createTask = useCallback(
    (routineId: string, input: RoutineTaskInput) => {
      let createdId = "";
      updateData((draft) => {
        createdId = createRoutineTaskInData(draft, routineId, input).id;
      });
      return createdId;
    },
    [updateData],
  );

  const updateTask = useCallback(
    (taskId: string, input: RoutineTaskInput) => {
      updateData((draft) => {
        updateRoutineTaskInData(draft, taskId, input);
      });
    },
    [updateData],
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      updateData((draft) => {
        deleteRoutineTaskInData(draft, taskId);
      });
    },
    [updateData],
  );

  const moveTask = useCallback(
    (taskId: string, direction: "up" | "down") => {
      updateData((draft) => {
        moveRoutineTaskInData(draft, taskId, direction);
      });
    },
    [updateData],
  );

  return {
    routines,
    tasks: data?.routineTasks ?? [],
    projects: data?.projects ?? [],
    goals: data?.goals ?? [],
    defaultRoutineId: data?.settings.defaultRoutineId ?? null,
    createRoutine,
    updateRoutine,
    deleteRoutine,
    setRoutineActive,
    setDefaultRoutine,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
  };
}
