import type { Metadata } from "next";
import { ExperimentsDashboard } from "@/components/routine/experiments-dashboard";

export const metadata: Metadata = {
  title: "Routine Experiments",
  description: "Capture and compare routine versions using recorded performance.",
};

export default function ExperimentsPage() {
  return <ExperimentsDashboard />;
}
