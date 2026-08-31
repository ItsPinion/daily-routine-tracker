"use client";

import { useCallback, useMemo } from "react";
import { useAppData } from "@/hooks/use-app-data";
import {
  calculateGoalProgress,
  createGoalInData,
  deleteGoalInData,
  updateGoalInData,
  type GoalInput,
} from "@/lib/goals";

export function useGoals() {
  const { data, updateData } = useAppData();
  const summaries = useMemo(
    () => data?.goals.map((goal) => calculateGoalProgress(data, goal)) ?? [],
    [data],
  );

  const createGoal = useCallback(
    (input: GoalInput) => {
      let createdId = "";
      updateData((draft) => {
        createdId = createGoalInData(draft, input).id;
      });
      return createdId;
    },
    [updateData],
  );

  const updateGoal = useCallback(
    (goalId: string, input: GoalInput) => {
      updateData((draft) => {
        updateGoalInData(draft, goalId, input);
      });
    },
    [updateData],
  );

  const deleteGoal = useCallback(
    (goalId: string) => {
      updateData((draft) => {
        deleteGoalInData(draft, goalId);
      });
    },
    [updateData],
  );

  return {
    summaries,
    projects: data?.projects ?? [],
    routineTasks: data?.routineTasks ?? [],
    createGoal,
    updateGoal,
    deleteGoal,
  };
}
