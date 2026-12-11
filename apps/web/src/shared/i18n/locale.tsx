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
    <label className="language-picker">
      <span className="sr-only">
        {locale === "uk" ? "Мова інтерфейсу" : "Interface language"}
      </span>
      <select
        value={locale}
        onChange={({ currentTarget }) =>
          setLocale(currentTarget.value === "en" ? "en" : "uk")
        }
      >
        <option value="uk" lang="uk">Українська</option>
        <option value="en" lang="en">English</option>
      </select>
    </label>
  );
}
