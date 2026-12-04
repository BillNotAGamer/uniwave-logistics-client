import type { Metadata } from "next";
import { requireAdminServerSession } from "@/lib/admin-auth";
import { OrderDetailClient } from "@/components/admin/OrderDetailClient";

export const metadata: Metadata = {
  title: "Order Detail",
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminServerSession({ adminOnly: true });
  const { id } = await params;
  return <OrderDetailClient orderId={id} />;
}
