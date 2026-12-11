"use client";
import { useLocale } from "@/shared/i18n/locale";
import { LanguageSwitch } from "@/shared/i18n/locale";
import { MoonStar } from "lucide-react";
import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useLocale();

  return (
    <main className="min-h-screen px-6 py-6 sm:px-8 lg:px-12">
      <nav className="mx-auto flex max-w-[1280px] items-center justify-between">
        <Link href="/" className="flex items-center gap-3 text-lg font-medium">
          <MoonStar className="size-5 text-primary" aria-hidden="true" />
          AstroDate
        </Link>
        <LanguageSwitch />
        <span className="hidden text-xs text-muted-foreground lg:block">
          {t("A different starting point for dating")}
        </span>
      </nav>

      <div className="mx-auto grid min-h-[calc(100svh-5rem)] max-w-[1280px] items-center gap-10 py-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
        <section className="max-w-xl">
          <p className="eyebrow">
            {t("People first. A little cosmic perspective.")}
          </p>
          <h2 className="font-heading mt-4 text-4xl leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            {t("A little compatibility.")}
            <br />
            {t("A real connection.")}
          </h2>
          <p className="mt-6 max-w-md text-base leading-7 text-muted-foreground">
            {t(
              "Meet people through shared interests, planetary connections, and a symbolic fate matrix. Get to know the person behind the profile.",
            )}
          </p>
          <div className="mt-8 grid gap-4 border-t pt-6 text-sm text-muted-foreground sm:grid-cols-3">
            <span>{t("Profiles with personality")}</span>
            <span>{t("Planetary connections")}</span>
            <span>{t("Chat after a mutual match")}</span>
          </div>
        </section>
        <div className="flex justify-center lg:justify-end">{children}</div>
      </div>
    </main>
  );
}
