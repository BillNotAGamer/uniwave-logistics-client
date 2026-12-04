import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import DOMPurify from "isomorphic-dompurify";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Calendar, User } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getPublicBlogBySlug } from "@/lib/api-server";
import { buildArticleJsonLd, buildLocalizedMetadata } from "@/lib/seo";
import { formatDateTime } from "@/lib/utils";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = (await params) as { locale: AppLocale; slug: string };
  const [{ post }, tSeo] = await Promise.all([
    getPublicBlogBySlug(slug),
    getTranslations({ locale, namespace: "seo" }),
  ]);

  if (!post) {
    return buildLocalizedMetadata({
      locale,
      path: `/blog/${slug}`,
      title: tSeo("blogTitle"),
      description: tSeo("blogDescription"),
    });
  }

  return buildLocalizedMetadata({
    locale,
    path: `/blog/${post.slug}`,
    title: `${post.title} | Uniwave Logistics`,
    description: post.summary || tSeo("blogDescription"),
    image: post.thumbnailUrl || undefined,
    type: "article",
    publishedTime: post.publishedAt,
  });
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = (await params) as { locale: AppLocale; slug: string };
  setRequestLocale(locale);

  const [{ post, notFound: isMissing, unavailable }, t] = await Promise.all([
    getPublicBlogBySlug(slug),
    getTranslations("blog"),
  ]);

  if (isMissing) {
    notFound();
  }

  if (unavailable || !post) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="glass-card p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-white">
            {t("unavailableTitle")}
          </h1>
          <p className="mt-3 text-sm text-slate-400">{t("unavailableDesc")}</p>
          <div className="mt-6">
            <Link href="/blog" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              <span>{t("backToList")}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sanitizedHtml = DOMPurify.sanitize(post.contentHtml || "", {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form"],
  });

  const articleJsonLd = buildArticleJsonLd(locale, post);

  return (
    <article className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <Link
        href="/blog"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#FF4D1C] transition-colors hover:text-[#FF4D1C]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t("backToList")}</span>
      </Link>

      <header className="mt-6 space-y-4">
        <span className="blueprint-badge">{t("eyebrow")}</span>
        <h1 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
          {post.title}
        </h1>
        {post.summary && (
          <p className="text-base leading-relaxed text-slate-300 sm:text-lg">
            {post.summary}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4 border-y border-white/[0.1] py-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5 text-slate-200">
            <User className="h-3.5 w-3.5 text-[#FF4D1C]" />
            {t("byAuthor", { author: post.authorName || t("defaultAuthor") })}
          </span>
          {post.publishedAt && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#FF4D1C]" />
              <time dateTime={post.publishedAt}>
                {formatDateTime(post.publishedAt, locale)}
              </time>
            </span>
          )}
        </div>
      </header>

      {post.thumbnailUrl && (
        <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/[0.1] bg-slate-900">
          <Image
            src={post.thumbnailUrl}
            alt={post.title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 896px"
            className="object-cover"
          />
        </div>
      )}

      <div
        className="prose-blueprint mt-10"
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
      />
    </article>
  );
}
