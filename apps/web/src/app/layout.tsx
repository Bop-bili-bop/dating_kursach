import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { cn } from "@/shared/lib/utils";
import { QueryProvider } from "@/shared/providers/query-provider";
import { LocaleSync } from "@/shared/i18n/locale";

const geistSans = localFont({
  src: "./fonts/IBMPlexSans.ttf",
  variable: "--font-geist-sans",
  preload: false,
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  preload: false,
});

export const viewport: Viewport = { themeColor: "#0f0f0f" };

export const metadata: Metadata = {
  title: {
    default: "AstroDate — знайомства за зірками",
    template: "%s · AstroDate",
  },
  openGraph: { title: "AstroDate — знайомства за зірками", description: "Карти народження, взаємні симпатії та особисті розмови.", images: ["https://web-production-9dc998de.up.railway.app/sky/galileo-moon.webp"] },
  twitter: { card: "summary_large_image" },
  other: { "page-type": "software", "site-kind": "software" },
  description:
    "Анкети, карти народження та спілкування після взаємної симпатії.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk" data-type="software" data-radius="round" className={cn("font-sans", geistSans.variable)}>
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <LocaleSync />
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
