import type { Metadata } from "next";
import { requireAdminServerSession } from "@/lib/admin-auth";
import { BlogEditorForm } from "@/components/admin/BlogEditorForm";

export const metadata: Metadata = {
  title: "New Article",
};

export default async function AdminBlogCreatePage() {
  await requireAdminServerSession();
  return <BlogEditorForm />;
}
