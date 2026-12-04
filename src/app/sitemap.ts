import type { MetadataRoute } from "next";
import { getPublicBlogs } from "@/lib/api-server";
import { buildLocalizedUrl } from "@/lib/seo";

const STATIC_PATHS: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/about", changeFrequency: "monthly", priority: 0.8 },
  { path: "/services", changeFrequency: "monthly", priority: 0.9 },
  { path: "/services/domestic", changeFrequency: "monthly", priority: 0.85 },
  { path: "/services/international", changeFrequency: "monthly", priority: 0.85 },
  { path: "/quote", changeFrequency: "weekly", priority: 0.9 },
  { path: "/tracking", changeFrequency: "weekly", priority: 0.9 },
  { path: "/blog", changeFrequency: "daily", priority: 0.8 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.75 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const item of STATIC_PATHS) {
    const enUrl = buildLocalizedUrl("en", item.path);
    const viUrl = buildLocalizedUrl("vi", item.path);
    for (const url of [enUrl, viUrl]) {
      entries.push({
        url,
        lastModified: now,
        changeFrequency: item.changeFrequency,
        priority: item.priority,
        alternates: {
          languages: {
            en: enUrl,
            vi: viUrl,
          },
        },
      });
    }
  }

  // Safely include published blog posts when FastAPI is reachable
  try {
    const { items } = await getPublicBlogs({ page: 1, pageSize: 50, revalidate: 600 });
    for (const post of items) {
      if (!post.slug) continue;
      const enUrl = buildLocalizedUrl("en", `/blog/${post.slug}`);
      const viUrl = buildLocalizedUrl("vi", `/blog/${post.slug}`);
      const lastModified = post.publishedAt ? new Date(post.publishedAt) : now;

      for (const url of [enUrl, viUrl]) {
        entries.push({
          url,
          lastModified: Number.isNaN(lastModified.getTime()) ? now : lastModified,
          changeFrequency: "weekly",
          priority: 0.7,
          alternates: {
            languages: {
              en: enUrl,
              vi: viUrl,
            },
          },
        });
      }
    }
  } catch {
    // Sitemap generation stays resilient even if FastAPI is cold or offline during build
  }

  return entries;
}
