"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DataTable } from "@/components/admin/DataTable";
import { BlogStatusBadge } from "@/components/admin/AdminBadges";
import type { AdminBlogListItem } from "@/lib/admin-types";
import { extractApiErrorMessage, formatDateTime } from "@/lib/utils";

const PAGE_SIZE = 10;

export function BlogsListClient() {
  const [blogs, setBlogs] = useState<AdminBlogListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<AdminBlogListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
      if (debouncedSearch) {
        params.set("search", debouncedSearch);
      }

      const res = await fetch(`/api/proxy/admin/blogs?${params.toString()}`, {
        cache: "no-store",
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(extractApiErrorMessage(payload, "Failed to load blog articles."));
        setBlogs([]);
        return;
      }

      const totalHeader = res.headers.get("X-Total-Count");
      const list = Array.isArray(payload) ? (payload as AdminBlogListItem[]) : [];
      setBlogs(list);
      setTotalCount(totalHeader ? Number.parseInt(totalHeader, 10) || list.length : list.length);
    } catch {
      toast.error("Unable to reach blog CMS API.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch]);

  useEffect(() => {
    void loadBlogs();
  }, [loadBlogs]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/proxy/admin/blogs/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(extractApiErrorMessage(err, "Failed to delete article."));
        return;
      }

      // Immediately purge public ISR cache for blogs
      await fetch("/api/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ tag: "blogs", slug: deleteTarget.slug }),
      }).catch(() => undefined);

      toast.success("Article deleted and public cache revalidated.");
      setDeleteTarget(null);
      void loadBlogs();
    } catch {
      toast.error("Network error while deleting article.");
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo<ColumnDef<AdminBlogListItem>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Article",
        cell: ({ row }) => (
          <div>
            <Link
              href={`/admin/blogs/${row.original.id}/edit`}
              className="font-semibold text-foreground hover:text-primary hover:underline"
            >
              {row.original.title}
            </Link>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              /{row.original.slug}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <BlogStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "authorName",
        header: "Author",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.authorName || "Staff"}
          </span>
        ),
      },
      {
        accessorKey: "publishedAt",
        header: "Published / Updated",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {formatDateTime(
              row.original.publishedAt || row.original.updatedAt || row.original.createdAt,
              "en",
              true
            )}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1.5">
            {row.original.status === 1 && (
              <Button variant="ghost" size="icon" asChild title="View public article">
                <a
                  href={`/en/blog/${row.original.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            )}
            <Button variant="outline" size="sm" asChild>
              <Link href={`/admin/blogs/${row.original.id}/edit`}>
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setDeleteTarget(row.original)}
              aria-label={`Delete ${row.original.title}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            Blog & Insights CMS
          </h2>
          <p className="text-sm text-muted-foreground">
            Create, edit, and publish articles with automatic public ISR cache revalidation.
          </p>
        </div>

        <Button asChild>
          <Link href="/admin/blogs/new">
            <Plus className="h-4 w-4" />
            New Article
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search articles by title or slug..."
            className="pl-9"
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="1">Published</SelectItem>
            <SelectItem value="0">Draft</SelectItem>
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          size="icon"
          onClick={() => void loadBlogs()}
          disabled={loading}
          aria-label="Refresh blogs"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={blogs}
        loading={loading}
        emptyMessage="No blog articles found."
        page={page}
        pageSize={PAGE_SIZE}
        totalCount={totalCount}
        onPageChange={setPage}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete article?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleteTarget?.title}&rdquo; will be soft-deleted and immediately
              removed from the public blog feed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Deleting..." : "Delete Article"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
