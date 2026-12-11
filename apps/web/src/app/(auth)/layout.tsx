"use client";
import Link from "next/link";
import { Orbit } from "lucide-react";
import { LanguageSwitch, useLocale } from "@/shared/i18n/locale";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  return (
    <main className="access-layout">
      <a className="access-skip" href="#account">{t("Skip to content")}</a>
      <nav className="access-nav">
        <Link href="/" className="wordmark"><Orbit aria-hidden="true" />AstroDate</Link>
        <LanguageSwitch />
      </nav>
      <section className="access-grid" data-enter>
        <div className="sky-cover">
          <div className="sky-moon" aria-hidden="true" />
          <div className="sky-title">
            <h2>{t("Dating by the stars")}</h2>
            <p>{t("Explore birth charts together. When you both like each other, your chat opens.")}</p>
          </div>
        </div>
        <div id="account" tabIndex={-1} className="access-form">{children}</div>
      </section>
      <footer className="access-credit">{t("Moon photograph")} · NASA/JPL</footer>
    </main>
  );
}
