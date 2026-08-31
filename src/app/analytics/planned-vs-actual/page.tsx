import type { Metadata } from "next";
import { PlannedVsActualDashboard } from "@/components/analytics/planned-vs-actual-dashboard";

export const metadata: Metadata = {
  title: "Planned vs Actual",
  description: "Compare planned and actual time and completion by category.",
};

export default function PlannedVsActualPage() {
  return <PlannedVsActualDashboard />;
}
