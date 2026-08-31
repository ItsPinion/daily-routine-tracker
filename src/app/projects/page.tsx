import type { Metadata } from "next";
import { ProjectsDashboard } from "@/components/projects/projects-dashboard";

export const metadata: Metadata = {
  title: "Projects",
  description: "Track project progress, time, tasks, and activity history.",
};

export default function ProjectsPage() {
  return <ProjectsDashboard />;
}
