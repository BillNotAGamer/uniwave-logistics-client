"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import DOMPurify from "isomorphic-dompurify";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  Eye,
  Loader2,
  PenLine,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TipTapEditor } from "@/components/admin/TipTapEditor";
import type { AdminBlogDetail } from "@/lib/admin-types";
import { extractApiErrorMessage } from "@/lib/utils";

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;

const blogFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(200),
  slug: z.string().trim().max(200).optional(),
  summary: z.string().trim().max(500).optional(),
  thumbnailUrl: z.string().trim().max(500).optional(),
  contentHtml: z.string().trim().min(1, "Article content is required."),
  status: z.coerce.number().int().min(0).max(1),
});

type BlogFormValues = z.infer<typeof blogFormSchema>;

async function triggerBlogsRevalidation(slug?: string | null) {
  try {
    await fetch("/api/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ tag: "blogs", slug: slug || undefined }),
    });
  } catch {
    // Non-blocking best-effort cache purge
  }
}

export function BlogEditorForm({ blogId }: { blogId?: number }) {
  const router = useRouter();
  const isEditMode = typeof blogId === "number";
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [loadingInitial, setLoadingInitial] = useState(isEditMode);
  const [uploadingThumb, setUploadingThumb] = useState(false);

  const form = useForm<BlogFormValues>({
    resolver: zodResolver(blogFormSchema),
    defaultValues: {
      title: "",
      slug: "",
      summary: "",
      thumbnailUrl: "",
      contentHtml: "<p></p>",
      status: 0,
    },
  });

  useEffect(() => {
    if (!isEditMode || !blogId) return;
    let active = true;

    async function loadPost() {
      setLoadingInitial(true);
      try {
        const res = await fetch(`/api/proxy/admin/blogs/${blogId}`, {
          cache: "no-store",
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          if (active) {
            toast.error(extractApiErrorMessage(payload, "Blog post not found."));
            router.push("/admin/blogs");
          }
          return;
        }
        const post = payload as AdminBlogDetail;
        if (active) {
          form.reset({
            title: post.title,
            slug: post.slug,
            summary: post.summary || "",
            thumbnailUrl: post.thumbnailUrl || "",
            contentHtml: post.contentHtml || "<p></p>",
            status: post.status === 1 ? 1 : 0,
          });
        }
      } catch {
        if (active) toast.error("Failed to load blog post.");
      } finally {
        if (active) setLoadingInitial(false);
      }
    }

    void loadPost();
    return () => {
      active = false;
    };
  }, [blogId, isEditMode, form, router]);

  const watchedTitle = form.watch("title");
  const watchedSummary = form.watch("summary");
  const watchedThumbnail = form.watch("thumbnailUrl");
  const watchedHtml = form.watch("contentHtml");
  const watchedStatus = form.watch("status");

  const sanitizedPreviewHtml = useMemo(
    () =>
      DOMPurify.sanitize(watchedHtml || "", {
        USE_PROFILES: { html: true },
        FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form"],
      }),
    [watchedHtml]
  );

  const handleThumbnailUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_MIME.has(file.type)) {
      toast.error("Invalid file type. Allowed formats: JPEG, PNG, WebP, GIF.");
      return;
    }
    if (file.size > MAX_THUMBNAIL_BYTES) {
      toast.error("Thumbnail image must be 5 MB or smaller.");
      return;
    }

    setUploadingThumb(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/proxy/admin/blogs/upload", {
        method: "POST",
        body: formData,
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.url) {
        toast.error(extractApiErrorMessage(payload, "Failed to upload thumbnail."));
        return;
      }

      form.setValue("thumbnailUrl", payload.url as string, {
        shouldDirty: true,
        shouldValidate: true,
      });
      toast.success("Thumbnail uploaded to Cloudinary.");
    } catch {
      toast.error("Network error while uploading thumbnail.");
    } finally {
      setUploadingThumb(false);
    }
  };

  const onSubmit = async (values: BlogFormValues) => {
    const cleanText = values.contentHtml.replace(/<[^>]*>/g, "").trim();
    if (!cleanText && !values.contentHtml.includes("<img")) {
      form.setError("contentHtml", { message: "Please write some article content." });
      return;
    }

    const requestBody = {
      title: values.title,
      slug: values.slug?.trim() || null,
      summary: values.summary?.trim() || null,
      contentHtml: values.contentHtml,
      thumbnailUrl: values.thumbnailUrl?.trim() || null,
      status: values.status,
    };

    try {
      const endpoint = isEditMode
        ? `/api/proxy/admin/blogs/${blogId}`
        : "/api/proxy/admin/blogs";
      const method = isEditMode ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(extractApiErrorMessage(err, "Failed to save blog post."));
        return;
      }

      // Immediately refresh public homepage and blog ISR caches
      await triggerBlogsRevalidation(values.slug);

      toast.success(
        isEditMode
          ? "Article updated and public cache revalidated."
          : "Article created and public cache revalidated."
      );
      router.push("/admin/blogs");
    } catch {
      toast.error("Network error while saving article.");
    }
  };

  if (loadingInitial) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-[460px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/blogs">
              <ArrowLeft className="h-4 w-4" />
              All Articles
            </Link>
          </Button>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            {isEditMode ? "Edit Article" : "New Blog Article"}
          </h2>
        </div>

        <Button
          type="button"
          onClick={form.handleSubmit(onSubmit)}
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              {watchedStatus === 1 ? "Save & Publish" : "Save Draft"}
            </>
          )}
        </Button>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-12">
        {/* Left: Title, Summary, TipTap Editor + Live Preview Tab */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>Article Content</CardTitle>
              <CardDescription>
                Compose formatted insights with TipTap and verify output in Live Preview.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="blog-title">Title *</Label>
                <Input
                  id="blog-title"
                  placeholder="e.g. Vietnam–China Cross-Border Freight Guide 2026"
                  {...form.register("title")}
                />
                {form.formState.errors.title && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.title.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="blog-summary">Summary / Excerpt</Label>
                <Textarea
                  id="blog-summary"
                  rows={2}
                  placeholder="Concise summary shown on cards and SEO meta description..."
                  {...form.register("summary")}
                />
              </div>

              <Tabs defaultValue="write" className="w-full">
                <TabsList className="grid w-full max-w-[260px] grid-cols-2">
                  <TabsTrigger value="write" className="gap-1.5">
                    <PenLine className="h-3.5 w-3.5" />
                    Write
                  </TabsTrigger>
                  <TabsTrigger value="preview" className="gap-1.5">
                    <Eye className="h-3.5 w-3.5" />
                    Live Preview
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="write" className="mt-3">
                  <TipTapEditor
                    value={watchedHtml}
                    onChange={(html) =>
                      form.setValue("contentHtml", html, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  />
                  {form.formState.errors.contentHtml && (
                    <p className="mt-1.5 text-xs text-destructive">
                      {form.formState.errors.contentHtml.message}
                    </p>
                  )}
                </TabsContent>

                <TabsContent value="preview" className="mt-3">
                  <div className="min-h-[360px] rounded-md border border-border bg-card p-6">
                    {watchedThumbnail && (
                      <div className="relative mb-6 aspect-[16/9] w-full overflow-hidden rounded-lg border border-border">
                        <Image
                          src={watchedThumbnail}
                          alt={watchedTitle || "Preview thumbnail"}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                    )}
                    <h1 className="font-display text-2xl font-bold">
                      {watchedTitle || "Untitled Article"}
                    </h1>
                    {watchedSummary && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        {watchedSummary}
                      </p>
                    )}
                    <div
                      className="prose prose-sm dark:prose-invert mt-6 max-w-none border-t border-border pt-6"
                      dangerouslySetInnerHTML={{ __html: sanitizedPreviewHtml }}
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Right: Publishing Settings & Cloudinary Thumbnail */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Publishing Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={String(watchedStatus)}
                  onValueChange={(val) => form.setValue("status", Number(val))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Draft (Hidden)</SelectItem>
                    <SelectItem value="1">Published (Live on Public Site)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="blog-slug">URL Slug (Optional)</Label>
                <Input
                  id="blog-slug"
                  placeholder="auto-generated-from-title"
                  className="font-mono text-xs"
                  {...form.register("slug")}
                />
                <p className="text-[11px] text-muted-foreground">
                  Leave empty to automatically generate a clean slug from the title.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Thumbnail Image</CardTitle>
              <CardDescription>
                Upload to Cloudinary (JPEG, PNG, WebP, GIF · max 5 MB).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {watchedThumbnail ? (
                <div className="space-y-2">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-border bg-muted">
                    <Image
                      src={watchedThumbnail}
                      alt="Article thumbnail"
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full text-destructive hover:text-destructive"
                    onClick={() => form.setValue("thumbnailUrl", "")}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Thumbnail
                  </Button>
                </div>
              ) : (
                <div className="flex aspect-[16/10] items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 text-xs text-muted-foreground">
                  No thumbnail selected
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={handleThumbnailUpload}
              />

              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={uploadingThumb}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingThumb ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading to Cloudinary...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Upload Thumbnail
                  </>
                )}
              </Button>

              <div className="space-y-1.5">
                <Label htmlFor="blog-thumb-url" className="text-xs">
                  Or paste image URL
                </Label>
                <Input
                  id="blog-thumb-url"
                  placeholder="https://res.cloudinary.com/..."
                  className="font-mono text-xs"
                  {...form.register("thumbnailUrl")}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}
