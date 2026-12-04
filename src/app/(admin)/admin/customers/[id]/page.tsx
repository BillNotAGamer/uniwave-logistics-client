import type { Metadata } from "next";
import { requireAdminServerSession } from "@/lib/admin-auth";
import { CustomerDetailClient } from "@/components/admin/CustomerDetailClient";

export const metadata: Metadata = {
  title: "Customer Detail",
};

export default async function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminServerSession({ adminOnly: true });
  const { id } = await params;
  return <CustomerDetailClient customerId={id} />;
}
