import type { Metadata } from "next";
import { PartnerDashboard } from "@/components/PartnerDashboard";

export const metadata: Metadata = { title: "Forecover · Partner console" };

export default function PartnerPage() {
  return <PartnerDashboard />;
}
