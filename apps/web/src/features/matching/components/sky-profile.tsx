"use client";
import { useLocale } from "@/shared/i18n/locale";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Orbit, Sun, Moon } from "lucide-react";
import { getMyProfile } from "@/entities/profile/api";
import { getMySky, getFeed, type SkyProfile } from "@/features/matching/api";

export function MySkyProfile() {
  const { t } = useLocale();

  const profile = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
    retry: false,
  });
  const sky = useQuery({
    queryKey: ["astrology", "me", profile.data?.birthDate],
    queryFn: getMySky,
    enabled: Boolean(profile.data),
    retry: false,
  });
  const suggestions = useQuery({
    queryKey: ["matching", "feed"],
    queryFn: getFeed,
    enabled: Boolean(profile.data?.photoUrl),
    retry: false,
  });
  const scrolledToSky = useRef(false);
  const skyReady = Boolean(sky.data);
  useEffect(() => {
    if (!skyReady || scrolledToSky.current) return;
    scrolledToSky.current = true;
    if (window.location.hash === "#birth-sky") {
      document.getElementById("birth-sky")?.scrollIntoView({ block: "start" });
    }
  }, [skyReady]);
  if (!profile.data) return null;
  if (sky.isPending)
    return (
      <p className="mt-6 text-sm text-muted-foreground" role="status">
        {t("Calculating your birth sky…")}
      </p>
    );
  if (sky.error)
    return (
      <div className="surface mt-6 rounded-2xl p-6" role="alert">
        <p className="text-sm">{t("Your birth sky couldn’t be loaded")}</p>
        <button
          type="button"
          onClick={() => void sky.refetch()}
          className="mt-3 text-sm text-primary underline underline-offset-4"
        >
          {t("Try again")}
        </button>
      </div>
    );
  return (
    <div id="birth-sky" className="mt-6 scroll-mt-6">
      <SkyProfileCard
        sky={sky.data}
        title={t("Your birth sky & fate matrix")}
      />
      <section className="surface mt-6 rounded-2xl p-6">
        <p className="eyebrow">{t("From your discovery preferences")}</p>
        <h2 className="font-heading mt-2 text-3xl">
          {t("Connections to explore")}
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {t("A few people your charts connect with")}
        </p>
        {!profile.data.photoUrl ? (
          <p className="mt-4 text-sm text-muted-foreground">
            {t("Add your photo to see suggested profiles")}
          </p>
        ) : suggestions.isPending ? (
          <p role="status" className="mt-4 text-sm text-muted-foreground">
            {t("Finding potential connections…")}
          </p>
        ) : suggestions.error ? (
          <p className="mt-4 text-sm text-muted-foreground">
            {t("Suggestions couldn’t load.")}{" "}
            <button
              type="button"
              onClick={() => void suggestions.refetch()}
              className="text-primary underline"
            >
              {t("Try again")}
            </button>
          </p>
        ) : suggestions.data?.length ? (
          <ul className="mt-5 divide-y">
            {suggestions.data.slice(0, 3).map((item) => (
              <li key={item.profile.userId}>
                <Link
                  href={`/discover/${item.profile.userId}#pairing`}
                  className="flex items-start justify-between gap-4 rounded-lg py-4 transition-colors hover:bg-muted"
                >
                  <div className="min-w-0">
                    <p className="text-base font-medium">
                      {item.profile.displayName}, {item.profile.age}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.compatibility.pairing?.title ??
                        "Explore your compatibility"}
                    </p>
                    {item.compatibility.pairing ? (
                      <p className="mt-2 text-xs leading-5 text-muted-foreground">
                        {item.compatibility.pairing.matrix.source.archetype} ×{" "}
                        {item.compatibility.pairing.matrix.target.archetype}
                      </p>
                    ) : null}
                  </div>
                  <span className="shrink-0 font-mono text-sm text-primary">
                    {item.compatibility.overallScore}
                    <span className="sr-only">
                      {" "}
                      out of 100 symbolic compatibility
                    </span>{" "}
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            No suggested profiles yet. New people will appear as they complete
            their profiles
          </p>
        )}
      </section>
    </div>
  );
}

export function SkyProfileCard({
  sky,
  title = "Birth sky & fate matrix",
}: {
  sky: SkyProfile;
  title?: string;
}) {
  const { t } = useLocale();

  return (
    <section className="surface overflow-hidden rounded-2xl">
      <header className="border-b p-6">
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Orbit className="size-4" aria-hidden="true" />
          {t("AstroDate blueprint")}
        </p>
        <h2 className="font-heading mt-2 text-3xl">{title}</h2>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <span className="flex items-center gap-2">
            <Sun className="size-4 text-primary" aria-hidden="true" />
            {t("Sun in")} {t(sky.sun)}
          </span>
          <span className="flex items-center gap-2">
            <Moon className="size-4 text-muted-foreground" aria-hidden="true" />
            {t("Moon in")} {t(sky.moon)}
          </span>
        </div>
      </header>
      <div className="grid gap-6 p-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <FateMatrix matrix={sky.matrix} />
          <p className="mt-4 text-center text-sm">
            {t("Life path")}{" "}
            <span className="font-mono text-primary">
              {sky.matrix.lifePath}
            </span>{" "}
            · {t(sky.matrix.archetype)}
          </p>
          <p className="mt-2 text-center text-xs leading-5 text-muted-foreground">
            22 symbolic archetypes drawn from the birth date · a theme of{" "}
            {sky.matrix.theme}
          </p>
          <details className="mt-4 rounded-lg bg-muted p-4 text-xs leading-5 text-muted-foreground">
            <summary className="cursor-pointer font-medium text-foreground">
              {t("How the matrix is calculated")}
            </summary>
            <p className="mt-2">{sky.matrix.method}</p>
          </details>
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-medium">{t("Planetary placements")}</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("Tropical zodiac · date-only estimate")}
          </p>
          <dl className="mt-4 divide-y">
            {sky.placements.map((placement) => (
              <div
                key={t(placement.body)}
                className="grid grid-cols-[80px_minmax(0,1fr)_auto] items-baseline gap-3 py-2 text-sm"
              >
                <dt className="text-muted-foreground">{t(placement.body)}</dt>
                <dd>{t(placement.sign)}</dd>
                <dd className="font-mono text-xs text-muted-foreground">
                  {placement.degree.toFixed(1)}°
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 border-t pt-4">
            <h3 className="text-xs font-medium">{t("Element balance")}</h3>
            <div className="mt-3 grid grid-cols-4 gap-2 text-center">
              {sky.elementBalance.map(({ element, count }) => (
                <div key={t(element)} className="rounded-lg bg-muted px-2 py-3">
                  <p className="font-mono text-lg">{count}</p>
                  <p className="mt-1 text-xs text-muted-foreground capitalize">
                    {t(element)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <details className="border-t px-6 py-4 text-xs leading-5 text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">
          {t("About this reading")}
        </summary>
        <p className="mt-2">{sky.precision}</p>
      </details>
    </section>
  );
}

function FateMatrix({ matrix }: { matrix: SkyProfile["matrix"] }) {
  const { t } = useLocale();

  const points = matrix.nodes.map((node, index) => {
    const angle = ((index * 45 - 90) * Math.PI) / 180;
    return {
      ...node,
      x: 180 + Math.cos(angle) * 128,
      y: 180 + Math.sin(angle) * 128,
    };
  });
  return (
    <figure className="mx-auto max-w-[360px]">
      <svg
        viewBox="0 0 360 360"
        className="w-full text-primary"
        role="img"
        aria-label={`22-archetype matrix. Core ${matrix.core}, ${matrix.archetype}. Life path ${matrix.lifePath}`}
      >
        <circle
          cx="180"
          cy="180"
          r="160"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.12"
        />
        <polygon
          points={points.map(({ x, y }) => `${x},${y}`).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.3"
        />
        <polygon
          points={[0, 2, 4, 6]
            .map((index) => `${points[index]!.x},${points[index]!.y}`)
            .join(" ")}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.15"
        />
        <polygon
          points={[1, 3, 5, 7]
            .map((index) => `${points[index]!.x},${points[index]!.y}`)
            .join(" ")}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.15"
        />
        {points.map((point) => (
          <line
            key={`line-${point.position}`}
            x1="180"
            y1="180"
            x2={point.x}
            y2={point.y}
            stroke="currentColor"
            strokeOpacity="0.12"
          />
        ))}
        {points.map((point) => (
          <g key={point.position}>
            <title>
              {point.position}: {point.value}, {point.archetype}
            </title>
            <circle
              cx={point.x}
              cy={point.y}
              r="22"
              fill="var(--card)"
              stroke="currentColor"
              strokeOpacity="0.35"
            />
            <text
              x={point.x}
              y={point.y + 1}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="18"
              fontFamily="var(--font-geist-mono)"
              fill="var(--foreground)"
            >
              {point.value}
            </text>
          </g>
        ))}
        <circle cx="180" cy="180" r="40" fill="currentColor" />
        <text
          x="180"
          y="177"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="28"
          fontFamily="Georgia, serif"
          fill="var(--primary-foreground)"
        >
          {matrix.core}
        </text>
        <text
          x="180"
          y="199"
          textAnchor="middle"
          fontSize="11"
          fill="var(--primary-foreground)"
        >
          {t("Core")}
        </text>
      </svg>
      <figcaption className="mt-2 grid gap-2 text-xs">
        {points
          .filter((_, index) => index % 2 === 0)
          .map((point) => (
            <span
              key={point.position}
              className="flex items-baseline justify-between gap-2"
            >
              <span className="text-muted-foreground">{point.position}</span>
              <span className="min-w-0 text-right font-mono">
                {point.value}{" "}
                <span className="font-sans text-muted-foreground">
                  {point.archetype}
                </span>
              </span>
            </span>
          ))}
      </figcaption>
    </figure>
  );
}
