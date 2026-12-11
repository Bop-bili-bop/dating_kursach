"use client";

import Link from "next/link";
import { useLocale } from "@/shared/i18n/locale";
import { Button } from "@/shared/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const { t } = useLocale();
  return (
    <main className="mx-auto max-w-lg px-6 py-16" role="alert">
      <h1 className="font-heading text-3xl">{t("Something went wrong")}</h1>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">
        {t("Please try again. If the problem continues, return to discovery.")}
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button onClick={reset}>{t("Try again")}</Button>
        <Link
          href="/discover"
          className="inline-flex min-h-11 items-center text-sm text-primary"
        >
          {t("Back to discover")}
        </Link>
      </div>
    </main>
  );
}
