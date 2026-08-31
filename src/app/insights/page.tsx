import type { Metadata } from "next";
import { IntelligenceDashboard } from "@/components/analytics/intelligence-dashboard";

export const metadata: Metadata = {
  title: "Insights",
  description: "Discover evidence-based routine patterns calculated locally.",
};

export default function InsightsPage() {
  return <IntelligenceDashboard />;
}
