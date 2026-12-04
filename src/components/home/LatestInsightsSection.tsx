import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getPublicBlogs } from "@/lib/api-server";
import { formatDateTime } from "@/lib/utils";

const OPTIMIZED_IMAGE_HOSTS = new Set([
  "res.cloudinary.com",
  "ik.imagekit.io",
  "baoxaydung.mediacdn.vn",
]);

function canOptimizeImage(url: string): boolean {
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    return OPTIMIZED_IMAGE_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Latest Insights RSC section (ISR revalidate = 300, tag = 'blogs').
 * Gracefully hides the section (no broken error card) if FastAPI is unreachable or empty.
 */
export async function LatestInsightsSection() {
  const [{ items, unavailable }, tHome, tBlog, locale] = await Promise.all([
    getPublicBlogs({ page: 1, pageSize: 3, revalidate: 300 }),
    getTranslations("home"),
    getTranslations("blog"),
    getLocale(),
  ]);

  if (unavailable || items.length === 0) {
    return null;
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#636B78]">
            {tHome("insightsEyebrow")}
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.035em] text-[#F5F7FA] sm:text-4xl">
            {tHome("insightsTitle")}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#949BA6] sm:text-base">
            {tHome("insightsSubtitle")}
          </p>
        </div>

        <Link href="/blog" className="btn-secondary shrink-0 self-start sm:self-auto">
          <span>{tHome("insightsViewAll")}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {items.map((post) => (
          <article key={post.id} className="glass-card-hover flex flex-col overflow-hidden">
            <Link
              href={`/blog/${post.slug}`}
              className="relative block aspect-[16/10] w-full overflow-hidden border-b border-white/[0.06] bg-[#07090D]"
            >
              <Image
                src={post.thumbnailUrl || "/images/general/img/social-block-img.jpg"}
                alt={post.title}
                fill
                unoptimized={!canOptimizeImage(post.thumbnailUrl || "/images/general/img/social-block-img.jpg")}
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover transition-transform duration-500 hover:scale-105"
              />
            </Link>

            <div className="flex flex-1 flex-col p-6">
              {post.publishedAt && (
                <time
                  dateTime={post.publishedAt}
                  className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#636B78]"
                >
                  {formatDateTime(post.publishedAt, locale)}
                </time>
              )}

              <h3 className="mt-2.5 font-display text-lg font-semibold leading-snug tracking-[-0.02em] text-[#F5F7FA]">
                <Link
                  href={`/blog/${post.slug}`}
                  className="transition-colors hover:text-[#FF4D1C]"
                >
                  {post.title}
                </Link>
              </h3>

              {post.summary && (
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-[#949BA6]">
                  {post.summary}
                </p>
              )}

              <div className="mt-5 border-t border-white/[0.08] pt-3">
                <Link
                  href={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5F7FA] transition-colors hover:text-[#FF4D1C]"
                >
                  <span>{tBlog("readArticle")}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
