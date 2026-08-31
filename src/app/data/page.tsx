import type { Metadata } from "next";
import { DataManagement } from "@/components/settings/data-management";

export const metadata: Metadata = {
  title: "Data Management",
  description: "Export, validate, import, merge, replace, or clear local data.",
};

export default function DataPage() {
  return <DataManagement />;
}
