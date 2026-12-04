import type { Metadata } from "next";
import { requireAdminServerSession } from "@/lib/admin-auth";
import { CustomersListClient } from "@/components/admin/CustomersListClient";

export const metadata: Metadata = {
  title: "Customers",
};

export default async function AdminCustomersPage() {
  await requireAdminServerSession({ adminOnly: true });
  return <CustomersListClient />;
}
