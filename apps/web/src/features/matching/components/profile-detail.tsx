"use client";
import { useLocale } from "@/shared/i18n/locale";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Heart,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Sun,
} from "lucide-react";
import Image from "next/image";
import { useEffect } from "react";
import Link from "next/link";
import {
  decide,
  getMatches,
  getProfileCompatibility,
} from "@/features/matching/api";
import { SkyProfileCard } from "@/features/matching/components/sky-profile";
import { Button } from "@/shared/ui/button";

export function ProfileDetail({ userId }: { userId: string }) {
  const { t } = useLocale();

  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["matching", "details", userId],
    queryFn: () => getProfileCompatibility(userId),
  });
  const matches = useQuery({
    queryKey: ["matching", "matches"],
    queryFn: getMatches,
  });
  const like = useMutation({
    mutationFn: () => decide(userId, "like"),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["matching", "matches"] });
      void queryClient.invalidateQueries({ queryKey: ["matching", "feed"] });
    },
  });
  const loadedUserId = query.data?.profile.userId;
  useEffect(() => {
    if (!loadedUserId) return;
    const section = window.location.hash.slice(1);
    if (section === "pairing" || section === "compatibility") {
      document.getElementById(section)?.scrollIntoView({ block: "start" });
    }
  }, [loadedUserId]);
  if (query.isLoading)
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <LoaderCircle className="size-7 animate-spin text-primary" />
      </div>
    );
  if (!query.data)
    return <div className="py-20 text-center">{t("Profile unavailable")}</div>;
  const { profile, compatibility } = query.data;
  const isMatched =
    Boolean(
      matches.data?.some((match) => match.profile.userId === profile.userId),
    ) || Boolean(like.data?.matched);
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <Link
        href="/discover"
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        {t("Back to discover")}
      </Link>
      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="surface self-start overflow-hidden rounded-2xl">
          <div className="relative min-h-[520px] bg-muted">
            {profile.photoUrl ? (
              <Image
                src={profile.photoUrl}
                alt={profile.displayName}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
            ) : (
              <div className="grid h-[520px] place-items-center text-8xl text-muted-foreground">
                {profile.displayName[0]}
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 text-white">
              <h1 className="font-heading break-words text-4xl sm:text-5xl">
                {profile.displayName}
                <span className="ml-3 font-sans text-2xl">{profile.age}</span>
              </h1>
              <p className="mt-2 flex items-center gap-2 text-sm text-white/80">
                <MapPin className="size-4" />
                {profile.city}
              </p>
            </div>
          </div>
        </section>
        <div className="space-y-6">
          <section className="surface rounded-2xl p-6 sm:p-8">
            <h2 className="font-heading text-3xl">
              {t("About")}
              {profile.displayName}
            </h2>
            <p className="mt-6 leading-7 text-muted-foreground">
              {profile.bio || "No bio added yet"}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {profile.interests.map((item) => (
                <span
                  key={item}
                  className="rounded-lg border bg-card px-3 py-2 text-xs font-medium"
                >
                  {item}
                </span>
              ))}
            </div>
          </section>
          {compatibility.pairing ? (
            <section
              id="pairing"
              className="surface scroll-mt-6 rounded-2xl p-6 sm:p-8"
            >
              <p className="eyebrow">{t("Why you might connect")}</p>
              <h2 className="font-heading mt-2 text-3xl">
                {compatibility.pairing.title}
              </h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                {compatibility.pairing.summary}
              </p>
              <div
                className="mt-6 grid grid-cols-2 gap-3"
                aria-label={t("Your matrices together")}
              >
                {[
                  { label: "You", ...compatibility.pairing.matrix.source },
                  {
                    label: profile.displayName,
                    ...compatibility.pairing.matrix.target,
                  },
                ].map((matrix, index) => (
                  <div key={index} className="min-w-0 rounded-xl bg-muted p-4">
                    <p className="truncate text-xs text-muted-foreground">
                      {matrix.label}
                    </p>
                    <p className="font-heading mt-3 text-4xl text-primary">
                      {matrix.core}
                    </p>
                    <p className="mt-2 text-sm font-medium">
                      {matrix.archetype}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {matrix.theme} · Life path {matrix.lifePath}
                    </p>
                  </div>
                ))}
              </div>
              <details className="mt-5 border-t pt-4">
                <summary className="cursor-pointer text-sm font-medium">
                  {t("Why this pairing?")}
                </summary>
                <p className="mt-3 text-xs text-muted-foreground">
                  {compatibility.pairing.matrix.sharedNodes} of 8 outer matrix
                  positions align · symbolic date numerology
                </p>
                <ul className="mt-6 divide-y">
                  {compatibility.pairing.reasons.map((reason) => (
                    <li key={reason.title} className="py-4 first:pt-0">
                      <h3 className="text-sm font-medium">{reason.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        {reason.explanation}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-primary">
                        {reason.evidence}
                      </p>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 border-t pt-4">
                  <h3 className="text-sm font-medium">
                    {t("Something to talk about")}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {compatibility.pairing.watchFor}
                  </p>
                </div>
                <Link
                  href="/profile#birth-sky"
                  className="mt-5 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  {t("Explore your own matrix →")}
                </Link>
              </details>
            </section>
          ) : null}
          <section
            id="compatibility"
            className="surface scroll-mt-6 rounded-2xl p-6 sm:p-8"
          >
            <h2 className="flex items-center gap-2 text-lg font-medium">
              <Sun
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
              {t("Your compatibility")}
            </h2>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-sm">
                  {compatibility.sourceSun} × {compatibility.targetSun}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("Planetary synastry + date numerology")}
                </p>
              </div>
              <p className="font-heading text-5xl text-primary">
                {compatibility.overallScore}
                <span className="ml-1 font-sans text-sm text-muted-foreground">
                  %
                </span>
              </p>
            </div>
            <div
              role="meter"
              aria-label={t("Symbolic compatibility index")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={compatibility.overallScore}
              className="mt-4 h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${compatibility.overallScore}%` }}
              />
            </div>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              {t("Astrology-inspired, not a prediction")}
            </p>
            <details className="mt-5 border-t pt-4">
              <summary className="cursor-pointer text-sm font-medium">
                {t("Score details")}
              </summary>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                {compatibility.method}
              </p>
              <div className="mt-4 divide-y">
                {compatibility.dimensions?.map((dimension) => (
                  <div key={dimension.name} className="py-3">
                    <div className="flex items-baseline justify-between gap-4 text-sm">
                      <span>
                        {dimension.name}{" "}
                        <span className="text-xs text-muted-foreground">
                          · {dimension.weight}% weight
                        </span>
                      </span>
                      <span className="font-mono">{dimension.score}</span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {dimension.basis}
                    </p>
                  </div>
                ))}
              </div>
            </details>
            <details className="mt-4 border-t pt-4">
              <summary className="cursor-pointer text-sm font-medium">
                {t("Planetary connections")}
              </summary>
              <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                {!compatibility.strengths.length ? (
                  <li>No close supportive major aspects in this snapshot</li>
                ) : null}
                {compatibility.strengths.map((item) => (
                  <li key={item} className="flex gap-2">
                    <Heart
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </details>
          </section>
          {compatibility.challenges.length ? (
            <details className="surface rounded-2xl p-6">
              <summary className="cursor-pointer text-sm font-medium">
                {t("Possible differences")}
              </summary>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {compatibility.challenges.map((challenge) => (
                  <li key={challenge}>{challenge}</li>
                ))}
              </ul>
            </details>
          ) : null}
          {like.error ? (
            <p role="alert" className="text-sm text-destructive">
              {like.error.message}
            </p>
          ) : null}
          {like.isSuccess ? (
            <p role="status" className="text-sm text-primary">
              {isMatched ? t("It’s a match") : t("Like sent")}
            </p>
          ) : null}
          <div className="flex gap-3">
            <Button
              onClick={() => like.mutate()}
              disabled={
                matches.isLoading ||
                like.isPending ||
                isMatched ||
                like.isSuccess
              }
              className="h-12 flex-1 rounded-xl"
            >
              <Heart className="size-4" />
              {like.isPending
                ? t("Sending…")
                : isMatched
                  ? t("Matched")
                  : like.isSuccess
                    ? t("Liked")
                    : t("Like")}
            </Button>
            {isMatched ? (
              <Link
                href={`/chat?with=${profile.userId}`}
                className="flex h-12 items-center gap-2 rounded-xl border bg-white px-4 text-sm font-medium"
              >
                <MessageCircle className="size-4" />
                {t("Message")}
              </Link>
            ) : null}
          </div>
        </div>
        {query.data.sky ? (
          <div className="lg:col-span-2">
            <SkyProfileCard
              sky={query.data.sky}
              title={`${profile.displayName}’s birth sky & fate matrix`}
            />
          </div>
        ) : null}
      </div>
    </main>
  );
}
