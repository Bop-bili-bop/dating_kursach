"use client";
import { useLocale } from "@/shared/i18n/locale";
import { useQuery } from "@tanstack/react-query";
import { Heart, LoaderCircle, MessageCircle, Sun } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getMatches } from "@/features/matching/api";

export function MatchesGrid() {
  const { t, locale } = useLocale();

  const matches = useQuery({
    queryKey: ["matching", "matches"],
    queryFn: getMatches,
  });
  if (matches.isLoading)
    return (
      <div className="mt-8 grid min-h-60 place-items-center">
        <LoaderCircle className="size-7 animate-spin text-primary" />
      </div>
    );
  if (matches.error)
    return (
      <div className="surface mt-8 rounded-2xl p-8 text-center">
        <h2 className="font-heading text-2xl">{t("Couldn’t load matches")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {matches.error.message}
        </p>
        <button
          onClick={() => void matches.refetch()}
          className="mt-4 text-sm font-medium text-primary"
        >
          {t("Try again")}
        </button>
      </div>
    );
  if (!matches.data?.length)
    return (
      <div className="surface mt-8 rounded-2xl p-10 text-center">
        <Heart className="mx-auto size-8 text-primary" />
        <h2 className="font-heading mt-4 text-3xl">
          {t("No mutual matches yet")}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("When someone you like chooses you too, they’ll appear here.")}
        </p>
        <Link
          href="/discover"
          className="mt-5 inline-flex font-medium text-primary hover:underline"
        >
          {t("Discover people →")}
        </Link>
      </div>
    );
  return (
    <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {matches.data.map((match, index) => {
        const profile = match.profile;
        return (
          <article
            key={match.id}
            className="surface group overflow-hidden rounded-2xl"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-muted">
              {profile.photoUrl ? (
                <Image
                  src={profile.photoUrl}
                  alt={profile.displayName}
                  fill
                  priority={index === 0}
                  sizes="(max-width: 640px) 100vw, 33vw"
                  className="object-cover "
                />
              ) : (
                <div className="grid size-full place-items-center text-5xl font-medium text-muted-foreground">
                  {profile.displayName[0]}
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
              <span className="absolute left-4 top-4 flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-xs font-medium text-foreground">
                <Sun
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                {match.compatibility.overallScore}%
              </span>
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <h2 className="font-heading text-3xl">
                  <Link
                    href={`/discover/${profile.userId}#pairing`}
                    className="underline-offset-4 hover:underline"
                  >
                    {profile.displayName}
                  </Link>
                </h2>
                <p className="text-xs text-white/90">
                  {t("Matched")} ·{" "}
                  {new Date(match.createdAt).toLocaleDateString(
                    locale === "uk" ? "uk-UA" : "en-GB",
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4">
              <div className="flex-1">
                <Link
                  href={`/discover/${profile.userId}#pairing`}
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  {t(
                    match.compatibility.pairing?.title ??
                      "Why you might connect",
                  )}
                </Link>
                <p className="mt-1 font-mono text-xs">
                  {t(match.compatibility.sourceSun)} ×{" "}
                  {t(match.compatibility.targetSun)}
                </p>
              </div>
              <Link
                href={`/chat?with=${profile.userId}`}
                className="grid size-10 place-items-center rounded-lg border bg-card text-primary transition-colors hover:bg-muted"
                aria-label={`Message ${profile.displayName}`}
              >
                <MessageCircle className="size-4" />
              </Link>
            </div>
          </article>
        );
      })}
    </section>
  );
}
