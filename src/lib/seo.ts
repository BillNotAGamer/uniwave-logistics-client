import type { Metadata } from "next";
import type { AppLocale } from "@/i18n/routing";
import type { BlogPublicDetail } from "./types";

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.uniwave-logistics.com";
  return raw.replace(/\/+$/, "");
}

export function buildLocalizedUrl(locale: AppLocale, path: string): string {
  const base = getSiteUrl();
  const cleanPath = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `${base}/${locale}${cleanPath}`;
}

export function buildLocalizedMetadata(params: {
  locale: AppLocale;
  path: string;
  title: string;
  description: string;
  image?: string;
  type?: "website" | "article";
  publishedTime?: string | null;
  noIndex?: boolean;
}): Metadata {
  const canonical = buildLocalizedUrl(params.locale, params.path);
  const enUrl = buildLocalizedUrl("en", params.path);
  const viUrl = buildLocalizedUrl("vi", params.path);
  const ogImage = params.image
    ? params.image.startsWith("http")
      ? params.image
      : `${getSiteUrl()}${params.image.startsWith("/") ? params.image : `/${params.image}`}`
    : `${getSiteUrl()}/images/Uniwave-Logo-White-bg.png`;

  return {
    title: params.title,
    description: params.description,
    alternates: {
      canonical,
      languages: {
        en: enUrl,
        vi: viUrl,
        "x-default": enUrl,
      },
    },
    openGraph: {
      title: params.title,
      description: params.description,
      url: canonical,
      siteName: "Uniwave Logistics",
      locale: params.locale === "vi" ? "vi_VN" : "en_US",
      type: params.type ?? "website",
      ...(params.publishedTime ? { publishedTime: params.publishedTime } : {}),
      images: [
        {
          url: ogImage,
          alt: params.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: params.title,
      description: params.description,
      images: [ogImage],
    },
    ...(params.noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
  };
}

export function buildOrganizationJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Uniwave Logistics Company Limited",
    alternateName: "Uniwave Logistics",
    url: siteUrl,
    logo: `${siteUrl}/images/Uniwave-Logo.png`,
    slogan: "Ship Smart. Move Fast",
    email: "info@uniwave-logistics.com",
    telephone: "+84-775-764-586",
    foundingDate: "2025-03",
    taxID: "0318948734",
    address: [
      {
        "@type": "PostalAddress",
        streetAddress:
          "T2-26 The Manhattan – Vinhomes Grand Park, 512 Nguyen Xien, Long Binh",
        addressLocality: "Thu Duc City, Ho Chi Minh City",
        addressCountry: "VN",
      },
      {
        "@type": "PostalAddress",
        streetAddress: "441 Vo Nguyen Giap, Phu Minh Commune",
        addressLocality: "Soc Son District, Hanoi",
        addressCountry: "VN",
      },
    ],
    sameAs: [
      "https://www.facebook.com/Uniwavelogistics",
      "https://www.linkedin.com/company/uniwave-logistic/",
      "https://zalo.me/3419211667593921528",
    ],
  };
}

export function buildArticleJsonLd(locale: AppLocale, post: BlogPublicDetail) {
  const siteUrl = getSiteUrl();
  const articleUrl = buildLocalizedUrl(locale, `/blog/${post.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.summary || post.title,
    url: articleUrl,
    mainEntityOfPage: articleUrl,
    inLanguage: locale === "vi" ? "vi-VN" : "en-US",
    ...(post.thumbnailUrl ? { image: [post.thumbnailUrl] } : {}),
    ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
    author: {
      "@type": "Person",
      name: post.authorName || "Uniwave Logistics Editorial Team",
    },
    publisher: {
      "@type": "Organization",
      name: "Uniwave Logistics",
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/images/Uniwave-Logo.png`,
      },
    },
  };
}
