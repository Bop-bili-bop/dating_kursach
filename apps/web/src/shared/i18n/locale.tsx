"use client";

import { useEffect, useSyncExternalStore } from "react";
import { messages } from "./messages";

export type Locale = "uk" | "en";
const key = "astrodate-language";
const event = "astrodate-language-change";
let current: Locale = "uk";
function snapshot(): Locale {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "uk" || saved === "en") current = saved;
  } catch {
    /* Storage may be disabled. */
  }
  return current;
}
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(event, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(event, callback);
  };
}
export function translate(text: string, locale: Locale) {
  return locale === "uk" ? (messages[text] ?? text) : text;
}
export function useLocale() {
  const locale = useSyncExternalStore(subscribe, snapshot, () => "uk" as const);
  return {
    locale,
    t: (text: string) => translate(text, locale),
    setLocale: (next: Locale) => {
      current = next;
      try {
        localStorage.setItem(key, next);
      } catch {
        /* Keep the in-memory preference. */
      }
      window.dispatchEvent(new Event(event));
    },
  };
}
export function LocaleSync() {
  const { locale } = useLocale();
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
export function TranslatedText({ text }: { text: string }) {
  return useLocale().t(text);
}
export function LanguageSwitch() {
  const { locale, setLocale } = useLocale();
  return (
    <div
      role="group"
      aria-label="Мова / Language"
      className="inline-flex shrink-0 rounded-lg border bg-card p-1"
    >
      {(["uk", "en"] as const).map((value) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-label={value === "uk" ? "Українська" : "English"}
          aria-pressed={locale === value}
          onClick={() => setLocale(value)}
          className={`min-h-9 min-w-11 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${locale === value ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"}`}
        >
          {value === "uk" ? "УКР" : "EN"}
        </button>
      ))}
    </div>
  );
}
