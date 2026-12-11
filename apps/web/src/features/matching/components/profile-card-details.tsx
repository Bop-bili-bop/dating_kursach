"use client";
import { useLocale } from "@/shared/i18n/locale";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LoaderCircle, Sun, MapPin, Heart } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import {
  getProfileCompatibility,
  type FeedItem,
} from "@/features/matching/api";
import { SkyProfileCard } from "@/features/matching/components/sky-profile";
import { cn } from "@/shared/lib/utils";
import { getMyProfile } from "@/entities/profile/api";

export type ProfileCardTab = "about" | "connection";

export function ProfileCardDetails({
  id,
  item,
  initialTab,
  onClose,
}: {
  id: string;
  item: FeedItem;
  initialTab: ProfileCardTab;
  onClose: () => void;
}) {
  const { t, locale } = useLocale();

  const { profile, compatibility } = item;
  const myProfile = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
  });
  const sharedInterests = profile.interests.filter((interest) =>
    myProfile.data?.interests.some(
      (mine) => mine.trim().toLowerCase() === interest.trim().toLowerCase(),
    ),
  );
  const [tab, setTab] = useState(initialTab);
  const headingId = useId();
  const tabsId = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  const tabButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const content = useRef<HTMLDivElement>(null);
  const details = useQuery({
    queryKey: ["matching", "details", profile.userId],
    queryFn: () => getProfileCompatibility(profile.userId),
    enabled: tab === "connection",
  });

  useEffect(() => {
    closeButton.current?.focus({ preventScroll: true });
  }, []);

  function selectTab(next: ProfileCardTab) {
    setTab(next);
    content.current?.scrollTo({ top: 0 });
  }

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
      className="absolute inset-x-0 bottom-0 z-10 flex h-[90%] min-h-0 cursor-auto select-text flex-col rounded-t-2xl border-t border-border bg-card text-foreground shadow-[0_-8px_24px_rgba(0,0,0,0.08)] animate-in fade-in-0 slide-in-from-bottom-4 duration-200 motion-reduce:animate-none"
    >
      <header className="shrink-0 px-6 pt-4">
        <div className="flex items-center justify-between gap-3">
          <h3 id={headingId} className="font-heading min-w-0 truncate text-2xl">
            {profile.displayName}
            <span className="ml-2 font-sans text-base text-muted-foreground">
              {profile.age}
            </span>
          </h3>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            aria-label={t("Close profile details")}
            title={t("Close details · Escape")}
            className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ChevronDown className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div
          role="tablist"
          aria-label={t("Profile details")}
          className="mt-3 flex gap-5 border-b"
        >
          {(["about", "connection"] as const).map((value, index) => (
            <button
              key={value}
              ref={(element) => {
                tabButtons.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${tabsId}-${value}-tab`}
              aria-controls={`${tabsId}-${value}-panel`}
              aria-selected={tab === value}
              tabIndex={tab === value ? 0 : -1}
              onClick={() => selectTab(value)}
              onKeyDown={(event) => {
                const next =
                  event.key === "Home"
                    ? 0
                    : event.key === "End"
                      ? 1
                      : event.key === "ArrowLeft" || event.key === "ArrowRight"
                        ? 1 - index
                        : null;
                if (next === null) return;
                event.preventDefault();
                selectTab(next === 0 ? "about" : "connection");
                tabButtons.current[next]?.focus();
              }}
              className={cn(
                "min-h-11 border-b-2 px-1 text-sm font-medium transition-colors",
                tab === value
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {value === "about" ? t("About") : t("Our connection")}
            </button>
          ))}
        </div>
      </header>
      <div
        ref={content}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5"
      >
        <div
          role="tabpanel"
          id={`${tabsId}-about-panel`}
          aria-labelledby={`${tabsId}-about-tab`}
          hidden={tab !== "about"}
          tabIndex={0}
        >
          <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="size-4" aria-hidden="true" />
            {profile.city}
          </p>
          <h4 className="text-base font-medium">
            {t("A quick look at what matters")}
          </h4>
          <p className="mt-3 whitespace-pre-line break-words text-sm leading-6">
            {profile.bio || "No bio yet"}
          </p>
          {profile.interests.length ? (
            <div className="mt-5">
              <h4 className="text-xs font-medium text-muted-foreground">
                {t("Interests")}
              </h4>
              <ul className="mt-2 flex flex-wrap gap-2">
                {profile.interests.map((interest) => (
                  <li
                    key={interest}
                    className="max-w-full break-words rounded-lg bg-muted px-3 py-2 text-xs"
                  >
                    {interest}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mt-5 border-t pt-4">
            <h4 className="mb-2 flex items-center gap-2 text-sm font-medium">
              <Heart className="size-4" aria-hidden="true" />
              {t("Shared interests")}
            </h4>
            <p className="mb-5 text-sm leading-6 text-muted-foreground">
              {sharedInterests.length
                ? sharedInterests.join(" · ")
                : t("No shared interests listed yet")}
            </p>
            <p className="text-xs text-muted-foreground">{t("Looking for")}</p>
            <p className="mt-1 text-sm capitalize">
              {t(profile.relationshipGoal)}
            </p>
          </div>
        </div>
        <div
          role="tabpanel"
          id={`${tabsId}-connection-panel`}
          aria-labelledby={`${tabsId}-connection-tab`}
          hidden={tab !== "connection"}
          tabIndex={0}
        >
          <div className="flex items-start justify-between gap-4">
            <h4 className="font-heading text-xl">{t("Connection overview")}</h4>
            <span
              className="shrink-0 font-mono text-sm text-primary"
              aria-label={`${compatibility.overallScore} ${t("out of 100 symbolic compatibility")}`}
            >
              {compatibility.overallScore}
              <span className="text-xs text-muted-foreground"> / 100</span>
            </span>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {t(
              "A conversation starter, not a verdict. Get to know each other beyond the score.",
            )}
          </p>
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <Sun className="size-4 shrink-0" aria-hidden="true" />
            {t(compatibility.sourceSun)} × {t(compatibility.targetSun)}
          </p>
          <div className="mt-5 rounded-xl bg-muted p-4">
            <h5 className="text-sm font-medium">{t("Shared interests")}</h5>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {sharedInterests.length
                ? sharedInterests.join(" · ")
                : t("Ask about something from their profile.")}
            </p>
          </div>
          <details className="mt-4 border-t pt-4">
            <summary className="cursor-pointer text-sm font-medium">
              {t("Explore the calculations")}
            </summary>
            {locale === "uk" ? (
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Докладні технічні пояснення розрахунків наразі англійською
              </p>
            ) : null}
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                { label: "You", ...compatibility.pairing.matrix.source },
                {
                  label: profile.displayName,
                  ...compatibility.pairing.matrix.target,
                },
              ].map((matrix, index) => (
                <div key={index} className="min-w-0 rounded-lg bg-muted p-3">
                  <p className="truncate text-xs text-muted-foreground">
                    {index === 0 ? t("You") : matrix.label}
                  </p>
                  <p className="font-heading mt-2 text-2xl text-primary">
                    {matrix.core}
                  </p>
                  <p className="mt-1 text-xs font-medium">
                    {t(matrix.archetype)}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {compatibility.pairing.summary}
            </p>
            <ul className="mt-3 space-y-4">
              {compatibility.pairing.reasons.map((reason) => (
                <li key={reason.title}>
                  <h5 className="text-sm font-medium">{reason.title}</h5>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {reason.explanation}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-primary">
                    {reason.evidence}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              {compatibility.pairing.watchFor}
            </p>
          </details>
          <details className="mt-4 border-t pt-4">
            <summary className="cursor-pointer text-sm font-medium">
              {t("Birth sky & fate matrix")}
            </summary>
            <div className="mt-3">
              {details.isPending ? (
                <p
                  role="status"
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                  {t("Loading birth sky…")}
                </p>
              ) : details.error ? (
                <div role="alert">
                  <p className="text-sm text-muted-foreground">
                    {t("Birth sky couldn’t load")}
                  </p>
                  <button
                    type="button"
                    onClick={() => void details.refetch()}
                    className="mt-2 min-h-9 text-sm text-primary underline underline-offset-4"
                  >
                    {t("Try again")}
                  </button>
                </div>
              ) : (
                <SkyProfileCard
                  sky={details.data.sky}
                  title={`${profile.displayName}’s birth sky`}
                />
              )}
            </div>
          </details>
          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            {t("Astrology-inspired, not a prediction")}
          </p>
        </div>
      </div>
    </section>
  );
}
