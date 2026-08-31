import type { Metadata } from "next";
import { GoalsDashboard } from "@/components/goals/goals-dashboard";

export const metadata: Metadata = {
  title: "Goals",
  description: "Track measurable long-term goals and linked task contributions.",
};

export default function GoalsPage() {
  return <GoalsDashboard />;
}
