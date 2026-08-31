"use client";

import { useCallback } from "react";
import { useAppData } from "@/hooks/use-app-data";
import { updateSettingsInData } from "@/lib/settings";
import type { AppSettings } from "@/types";

export function useSettings() {
  const { data, updateData } = useAppData();

  const updateSettings = useCallback(
    (updates: Partial<AppSettings>) => {
      updateData((draft) => {
        updateSettingsInData(draft, updates);
      });
    },
    [updateData],
  );

  return {
    settings: data?.settings ?? null,
    routines: data?.routines ?? [],
    updateSettings,
  };
}
