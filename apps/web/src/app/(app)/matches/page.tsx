import { TranslatedText } from "@/shared/i18n/locale";
import type { Metadata } from "next";
import { MatchesGrid } from "@/features/matching/components/matches-grid";
export const metadata: Metadata = { title: "Matches" };
export default function MatchesPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header>
        <h1 className="font-heading mt-1 text-4xl sm:text-5xl"><TranslatedText text="Matches" /></h1>
        <p className="mt-2 text-sm text-muted-foreground">
          <TranslatedText text="Chat after a mutual match" />
        </p>
      </header>
      <MatchesGrid />
    </main>
  );
}
