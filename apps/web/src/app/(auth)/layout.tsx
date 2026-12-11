"use client";
import Link from "next/link";
import { Orbit } from "lucide-react";
import { LanguageSwitch, useLocale } from "@/shared/i18n/locale";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  return (
    <div className="access-layout">
      <a className="access-skip" href="#account">{t("Skip to content")}</a>
      <nav className="access-nav">
        <Link href="/" className="wordmark"><Orbit aria-hidden="true" />AstroDate</Link>
        <LanguageSwitch />
      </nav>
      <main><section className="hero hero--split" data-enter><div className="wrap access-grid">
        <div className="hero-text sky-cover">
          <div className="sky-moon" aria-hidden="true" />
          <div className="sky-title">
            <h1>{t("Dating by the stars")}</h1>
            <p>{t("Explore birth charts together. When you both like each other, your chat opens.")}</p>
          </div>
        </div>
        <div id="account" tabIndex={-1} className="access-form">{children}</div>
      </div></section></main>
      <footer className="access-credit">{t("Moon photograph")} · NASA/JPL · Galileo, 1992</footer>
    </div>
  );
}
