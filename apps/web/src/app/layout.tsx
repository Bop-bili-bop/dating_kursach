import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: {
    default: "AstroDate — знайомства за зірками",
    template: "%s · AstroDate",
  },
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
