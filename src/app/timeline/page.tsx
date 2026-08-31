import type { Metadata } from "next";
import { DailyTimeline } from "@/components/tasks/daily-timeline";

export const metadata: Metadata = {
  title: "Timeline",
  description: "Compare the planned and actual shape of each day.",
};

export default function TimelinePage() {
  return <DailyTimeline />;
}
