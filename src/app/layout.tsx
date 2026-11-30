import type { Metadata, Viewport } from "next";
import "@fontsource-variable/vazirmatn";
import "@fontsource-variable/fraunces/full.css";
import "./globals.css";
import { DirectionProvider } from "@/components/direction";
import { defaultLocale, locales, t } from "@/i18n";
import { themeScript } from "@/lib/theme-script";

export const metadata: Metadata = {
  title: { default: t("app.name"), template: `%s · ${t("app.name")}` },
  description: t("app.description"),
  appleWebApp: { capable: true, title: t("app.name"), statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#170911" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const locale = locales[defaultLocale];
  return (
    // The theme script may set data-theme before React hydrates.
    <html lang={locale.lang} dir={locale.dir} suppressHydrationWarning>
      <head>
        {/* Runs once while the page is parsed; the client keeps it inert so React does not warn (Next.js «Preventing Flash»). */}
        <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <DirectionProvider dir={locale.dir}>{children}</DirectionProvider>
      </body>
    </html>
  );
}
