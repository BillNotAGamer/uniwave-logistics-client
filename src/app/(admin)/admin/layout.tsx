import type { Metadata } from "next";
import { beVietnamPro, plusJakartaSans } from "@/lib/fonts";
import { requireAdminServerSession } from "@/lib/admin-auth";
import { AdminThemeProvider } from "@/components/admin/AdminThemeProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import "@/app/globals.css";
import "./admin.css";

export const metadata: Metadata = {
  title: {
    default: "Admin Console | Uniwave Logistics",
    template: "%s | Uniwave Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
  icons: {
    icon: "/images/favicon/uniwave-favicon.png",
  },
};

export const dynamic = "force-dynamic";

export default async function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdminServerSession();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${beVietnamPro.variable}`}
    >
      <body className="admin-theme-root min-h-screen font-sans antialiased">
        <AdminThemeProvider>
          <AdminShell
            user={session.user}
            roles={session.roles}
            isAdmin={session.isAdmin}
          >
            {children}
          </AdminShell>
        </AdminThemeProvider>
      </body>
    </html>
  );
}
