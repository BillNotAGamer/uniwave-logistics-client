import type { Metadata } from "next";
import { requireAdminServerSession } from "@/lib/admin-auth";
import { DashboardOverviewClient } from "@/components/admin/DashboardOverviewClient";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function AdminDashboardPage() {
  await requireAdminServerSession({ adminOnly: true });
  return <DashboardOverviewClient />;
}
