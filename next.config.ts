import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["isomorphic-dompurify", "jsdom"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "ik.imagekit.io",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "baoxaydung.mediacdn.vn",
        pathname: "/**",
      },
    ],
  },
  async redirects() {
    return [
      // Legacy root & HTML entry points
      {
        source: "/index.html",
        destination: "/en",
        statusCode: 301,
      },
      {
        source: "/introduce.html",
        destination: "/en/about",
        statusCode: 301,
      },
      {
        source: "/:lang(en|vi)/introduce",
        destination: "/:lang/about",
        statusCode: 301,
      },
      {
        source: "/services.html",
        destination: "/en/services",
        statusCode: 301,
      },
      // Domestic services + legacy broken links
      {
        source: "/domestic-delivery-service.html",
        destination: "/en/services/domestic",
        statusCode: 301,
      },
      {
        source: "/en/domestic-services",
        destination: "/en/services/domestic",
        statusCode: 301,
      },
      {
        source: "/vi/domestic-services",
        destination: "/vi/services/domestic",
        statusCode: 301,
      },
      {
        source: "/:lang(en|vi)/domestic-delivery-service",
        destination: "/:lang/services/domestic",
        statusCode: 301,
      },
      // International services + legacy broken navbar links
      {
        source: "/international-services.html",
        destination: "/en/services/international",
        statusCode: 301,
      },
      {
        source: "/:lang(en|vi)/international-services",
        destination: "/:lang/services/international",
        statusCode: 301,
      },
      {
        source: "/:lang(en|vi)/service/transportation/trucking",
        destination: "/:lang/services/international#vietnam-china",
        statusCode: 301,
      },
      {
        source: "/:lang(en|vi)/service/transportation/rail-transportation",
        destination: "/:lang/services/international#southeast-asia",
        statusCode: 301,
      },
      {
        source: "/:lang(en|vi)/service/transportation/sea-transport",
        destination: "/:lang/services/international#ocean-freight",
        statusCode: 301,
      },
      {
        source: "/:lang(en|vi)/service/transportation/air-transport",
        destination: "/:lang/services/international#air-freight",
        statusCode: 301,
      },
      // Tracking
      {
        source: "/tracking-shipment.html",
        destination: "/en/tracking",
        statusCode: 301,
      },
      {
        source: "/:lang(en|vi)/tracking-shipment",
        destination: "/:lang/tracking",
        statusCode: 301,
      },
      // Price Check -> Quote
      {
        source: "/price-check.html",
        destination: "/en/quote",
        statusCode: 301,
      },
      {
        source: "/:lang(en|vi)/price-check",
        destination: "/:lang/quote",
        statusCode: 301,
      },
      // Blog & legacy query-param blog detail
      {
        source: "/blog.html",
        destination: "/en/blog",
        statusCode: 301,
      },
      {
        source: "/blog-detail.html",
        has: [
          {
            type: "query",
            key: "slug",
            value: "(?<slug>.+)",
          },
        ],
        destination: "/en/blog/:slug",
        statusCode: 301,
      },
      {
        source: "/blog-detail.html",
        destination: "/en/blog",
        statusCode: 301,
      },
      // Contact
      {
        source: "/contact.html",
        destination: "/en/contact",
        statusCode: 301,
      },
      // Authentication (Next.js automatically preserves ?redirect=... query params)
      {
        source: "/authentication.html",
        destination: "/en/auth",
        statusCode: 301,
      },
      {
        source: "/authentication",
        destination: "/en/auth",
        statusCode: 301,
      },
      {
        source: "/:lang(en|vi)/authentication",
        destination: "/:lang/auth",
        statusCode: 301,
      },
      // Reset password (Next.js automatically preserves ?token=...&email=... query params)
      {
        source: "/reset-password.html",
        destination: "/en/reset-password",
        statusCode: 301,
      },
      {
        source: "/reset-password",
        destination: "/en/reset-password",
        statusCode: 301,
      },
      // User Dashboard
      {
        source: "/user-dashboard.html",
        destination: "/en/dashboard",
        statusCode: 301,
      },
      {
        source: "/user-dashboard",
        destination: "/en/dashboard",
        statusCode: 301,
      },
      {
        source: "/:lang(en|vi)/user-dashboard",
        destination: "/:lang/dashboard",
        statusCode: 301,
      },
      // FIATA / VLA License PDF alias
      {
        source: "/image/license/VLA.pdf",
        destination: "/documents/VLA.pdf",
        statusCode: 301,
      },
      // Legacy Admin dashboard alias
      {
        source: "/admin/dashboard",
        destination: "/admin",
        statusCode: 301,
      },
    ];
  },
  async rewrites() {
    return [
      // Compatibility alias for FastAPI fallback vehicle SVG paths (/image/price-check/image/*.svg)
      {
        source: "/image/:path*",
        destination: "/images/:path*",
      },
    ];
  },
};

export default withNextIntl(nextConfig);
