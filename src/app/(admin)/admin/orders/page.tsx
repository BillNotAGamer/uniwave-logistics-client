import type { Metadata } from "next";
import { requireAdminServerSession } from "@/lib/admin-auth";
import { OrdersListClient } from "@/components/admin/OrdersListClient";

export const metadata: Metadata = {
  title: "Orders",
};

export default async function AdminOrdersPage() {
  await requireAdminServerSession({ adminOnly: true });
  return <OrdersListClient />;
}
