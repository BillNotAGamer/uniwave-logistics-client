import type { Metadata } from "next";
import { requireAdminServerSession } from "@/lib/admin-auth";
import { BlogsListClient } from "@/components/admin/BlogsListClient";

export const metadata: Metadata = {
  title: "Blog CMS",
};

export default async function AdminBlogsPage() {
  await requireAdminServerSession();
  return <BlogsListClient />;
}
