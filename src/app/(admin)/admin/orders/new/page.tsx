import type { Metadata } from "next";
import { requireAdminServerSession } from "@/lib/admin-auth";
import { OrderCreateClient } from "@/components/admin/OrderCreateClient";

export const metadata: Metadata = {
  title: "Create Order",
};

export default async function AdminOrderCreatePage() {
  await requireAdminServerSession({ adminOnly: true });
  return <OrderCreateClient />;
}
