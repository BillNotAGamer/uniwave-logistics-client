import type { Metadata } from "next";
import { requireAdminServerSession } from "@/lib/admin-auth";
import { VehiclesPricingClient } from "@/components/admin/VehiclesPricingClient";

export const metadata: Metadata = {
  title: "Vehicles & Pricing",
};

export default async function AdminVehiclesPage() {
  await requireAdminServerSession({ adminOnly: true });
  return <VehiclesPricingClient />;
}
