import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminServerSession } from "@/lib/admin-auth";
import { BlogEditorForm } from "@/components/admin/BlogEditorForm";

export const metadata: Metadata = {
  title: "Edit Article",
};

export default async function AdminBlogEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminServerSession();
  const { id } = await params;
  const numericId = Number.parseInt(id, 10);
  if (!Number.isFinite(numericId) || numericId <= 0) {
    notFound();
  }
  return <BlogEditorForm blogId={numericId} />;
}
