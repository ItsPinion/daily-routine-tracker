import type { Metadata } from "next";
import { RoutineBuilder } from "@/components/routine/routine-builder";

export const metadata: Metadata = {
  title: "Routines",
  description: "Create and manage reusable daily routines.",
};

export default function RoutinesPage() {
  return <RoutineBuilder />;
}
