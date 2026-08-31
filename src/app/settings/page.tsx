import type { Metadata } from "next";
import { SettingsDashboard } from "@/components/settings/settings-dashboard";

export const metadata: Metadata = {
  title: "Settings",
  description: "Configure Daily OS preferences and local data controls.",
};

export default function SettingsPage() {
  return <SettingsDashboard />;
}
