import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ArrowRight, Calendar, FileText } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getPublicBlogs } from "@/lib/api-server";
import { buildLocalizedMetadata } from "@/lib/seo";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 9;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "seo" });
  return buildLocalizedMetadata({
    locale,
    path: "/blog",
    title: t("blogTitle"),
    description: t("blogDescription"),
  });
}

export default async function BlogListPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { locale } = (await params) as { locale: AppLocale };
  const resolvedSearchParams = await searchParams;
  setRequestLocale(locale);

  const rawPage = Number.parseInt(resolvedSearchParams.page || "1", 10);
  const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [{ items, totalCount, unavailable }, t] = await Promise.all([
    getPublicBlogs({ page: currentPage, pageSize: PAGE_SIZE, revalidate: 300 }),
    getTranslations("blog"),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="max-w-3xl">
        <span className="blueprint-badge">{t("eyebrow")}</span>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
          {t("subtitle")}
        </p>
      </div>

      {unavailable ? (
        <div className="glass-card mt-12 p-10 text-center">
          <FileText className="mx-auto h-10 w-10 text-[#949BA6]" />
          <h2 className="mt-4 font-display text-xl font-bold text-white">
            {t("unavailableTitle")}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            {t("unavailableDesc")}
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="glass-card mt-12 p-10 text-center">
          <FileText className="mx-auto h-10 w-10 text-[#949BA6]" />
          <h2 className="mt-4 font-display text-xl font-bold text-white">
            {t("emptyTitle")}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            {t("emptyDesc")}
          </p>
        </div>
      ) : (
        <>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((post) => (
              <article
                key={post.id}
                className="glass-card-hover flex flex-col overflow-hidden"
              >
                <Link
                  href={`/blog/${post.slug}`}
                  className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-900"
                >
                  <Image
                    src={
                      post.thumbnailUrl || "/images/general/img/social-block-img.jpg"
                    }
                    alt={post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 hover:scale-105"
                  />
                </Link>

                <div className="flex flex-1 flex-col p-6">
                  {post.publishedAt && (
                    <div className="flex items-center gap-2 text-xs text-[#F5F7FA]">
                      <Calendar className="h-3.5 w-3.5" />
                      <time dateTime={post.publishedAt}>
                        {formatDateTime(post.publishedAt, locale)}
                      </time>
                    </div>
                  )}

                  <h2 className="mt-2.5 font-display text-lg font-bold leading-snug text-white">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="transition-colors hover:text-[#FF4D1C]"
                    >
                      {post.title}
                    </Link>
                  </h2>

                  {post.summary && (
                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-400">
                      {post.summary}
                    </p>
                  )}

                  <div className="mt-5 border-t border-white/[0.08] pt-3">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF4D1C] hover:text-[#FF4D1C]"
                    >
                      <span>{t("readArticle")}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Blog pagination"
              className="mt-12 flex items-center justify-center gap-4"
            >
              {currentPage > 1 ? (
                <Link
                  href={`/blog?page=${currentPage - 1}`}
                  className="btn-secondary px-4 py-2 text-xs"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{t("previous")}</span>
                </Link>
              ) : (
                <span className="btn-secondary cursor-not-allowed px-4 py-2 text-xs opacity-40">
                  <ArrowLeft className="h-4 w-4" />
                  <span>{t("previous")}</span>
                </span>
              )}

              <span className="font-mono text-xs text-slate-300">
                {t("pageOf", { page: currentPage, totalPages })}
              </span>

              {currentPage < totalPages ? (
                <Link
                  href={`/blog?page=${currentPage + 1}`}
                  className="btn-secondary px-4 py-2 text-xs"
                >
                  <span>{t("next")}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <span className="btn-secondary cursor-not-allowed px-4 py-2 text-xs opacity-40">
                  <span>{t("next")}</span>
                  <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
