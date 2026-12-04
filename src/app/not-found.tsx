import Link from "next/link";
import { beVietnamPro, plusJakartaSans } from "@/lib/fonts";
import "./globals.css";

export default function RootNotFound() {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${beVietnamPro.variable} dark`}
    >
      <body className="blueprint-surface flex min-h-screen items-center justify-center px-4 font-sans text-[#F5F7FA]">
        <div className="glass-card max-w-md p-8 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF4D1C]">
            404 // ROUTE NOT FOUND
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-[#F5F7FA]">
            Page Not Found
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#949BA6]">
            The logistics route or page you requested does not exist or has moved.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/en" className="btn-primary">
              Home (EN)
            </Link>
            <Link href="/vi" className="btn-secondary">
              Trang chủ (VI)
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
