import { TranslatedText } from "@/shared/i18n/locale";
import type { Metadata } from "next";
import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";

import { DiscoveryDeck } from "@/features/matching/components/discovery-deck";
import { buttonVariants } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Discover" };

export default function DiscoverPage() {
  return (
    <main className="mx-auto max-w-[1088px] px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl">
            <TranslatedText text="Discover" />
          </h1>
        </div>
        <Link
          href="/profile"
          aria-label="Edit discovery preferences"
          className={buttonVariants({
            variant: "outline",
            className: "rounded-lg bg-card",
          })}
        >
          <SlidersHorizontal className="size-4" />
          <span className="hidden sm:inline">
            <TranslatedText text="Preferences" />
          </span>
        </Link>
      </header>
      <DiscoveryDeck />
    </main>
  );
}
