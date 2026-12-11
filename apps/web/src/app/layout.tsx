import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { cn } from "@/shared/lib/utils";
import { QueryProvider } from "@/shared/providers/query-provider";
import { LocaleSync } from "@/shared/i18n/locale";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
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
    default: "AstroDate — written in the stars",
    template: "%s · AstroDate",
  },
  description:
    "Dating with planetary compatibility, personal birth-sky snapshots, and symbolic fate matrices.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk" className={cn("font-sans", geistSans.variable)}>
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <LocaleSync />
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
