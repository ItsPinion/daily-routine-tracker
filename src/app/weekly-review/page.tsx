import type { Metadata } from "next";
import { WeeklyReview } from "@/components/analytics/weekly-review";

export const metadata: Metadata = {
  title: "Weekly Review",
  description: "Review the previous week using locally recorded activity.",
};

export default function WeeklyReviewPage() {
  return <WeeklyReview />;
}
