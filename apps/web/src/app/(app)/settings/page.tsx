import { TranslatedText } from "@/shared/i18n/locale";
import type { Metadata } from "next";
import { SettingsPanel } from "@/features/settings/components/settings-panel";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="mb-8">
        <p className="eyebrow">
          <TranslatedText text="Your account" />
        </p>
        <h1 className="font-heading mt-1 text-4xl sm:text-5xl">
          <TranslatedText text="Settings" />
        </h1>
      </header>
      <SettingsPanel />
    </main>
  );
}
