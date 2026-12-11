"use client";
import { useLocale } from "@/shared/i18n/locale";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Heart,
  LoaderCircle,
  MapPin,
  Sun,
  Star,
  UserRoundPlus,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState, type PointerEvent } from "react";

import { getMyProfile } from "@/entities/profile/api";
import { decide, getFeed, type FeedItem } from "@/features/matching/api";
import {
  ProfileCardDetails,
  type ProfileCardTab,
} from "@/features/matching/components/profile-card-details";
import { swipeDecision } from "@/features/matching/lib/swipe";
import { cn } from "@/shared/lib/utils";
import { Button, buttonVariants } from "@/shared/ui/button";

export function DiscoveryDeck() {
  const { t } = useLocale();

  const queryClient = useQueryClient();
  const [details, setDetails] = useState<{
    userId: string;
    tab: ProfileCardTab;
  } | null>(null);
  const detailsId = useId();
  const [activeId, setActiveId] = useState<string | null>(null);
  const detailsTrigger = useRef<HTMLButtonElement | null>(null);
  const [failedPhotos, setFailedPhotos] = useState<string[]>([]);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState(0);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const decisionInFlight = useRef(false);
  const [message, setMessage] = useState<string | null>(null);
  const myProfile = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
    retry: false,
  });
  const feed = useQuery({
    queryKey: ["matching", "feed"],
    queryFn: getFeed,
    enabled: Boolean(myProfile.data?.photoUrl?.trim()),
  });
  const visibleItems = feed.data?.filter(
    (entry) =>
      entry.profile.photoUrl?.trim() &&
      !failedPhotos.includes(entry.profile.photoUrl),
  );
  const item =
    visibleItems?.find(
      (entry) => entry.profile.userId === (details?.userId ?? activeId),
    ) ?? visibleItems?.[0];
  const detailsOpen = Boolean(item && details?.userId === item.profile.userId);
  const mutation = useMutation({
    mutationFn: ({
      targetUserId,
      action,
    }: {
      targetUserId: string;
      action: "pass" | "like" | "star";
    }) => decide(targetUserId, action),
    onSettled: () => {
      decisionInFlight.current = false;
      setExitDirection(0);
      setDragX(0);
    },
    onSuccess: (result, variables) => {
      setDetails(null);
      setActiveId(null);
      queryClient.setQueryData<FeedItem[]>(
        ["matching", "feed"],
        (current) =>
          current?.filter(
            (entry) => entry.profile.userId !== variables.targetUserId,
          ) ?? [],
      );
      void queryClient.invalidateQueries({ queryKey: ["matching", "matches"] });
      setMessage(
        result.matched
          ? "It’s a match"
          : variables.action === "pass"
            ? "Passed"
            : "Liked",
      );
    },
  });

  if (myProfile.isLoading || (myProfile.data && feed.isLoading)) {
    return <LoadingState />;
  }
  if (myProfile.error) {
    return (
      <ErrorState
        error={myProfile.error}
        retry={() => void myProfile.refetch()}
      />
    );
  }
  if (!myProfile.data?.photoUrl?.trim()) return <ProfileRequiredState />;
  if (feed.error)
    return <ErrorState error={feed.error} retry={() => void feed.refetch()} />;
  if (!item && failedPhotos.length) {
    return (
      <ErrorState
        error={
          new Error(
            "Profile photos couldn’t load. Check your connection and retry",
          )
        }
        retry={() => {
          setFailedPhotos([]);
          void feed.refetch();
        }}
      />
    );
  }
  if (!item)
    return (
      <>
        {message ? (
          <p
            role="status"
            className={
              message === "It’s a match"
                ? "mb-4 text-center text-sm text-primary"
                : "sr-only"
            }
          >
            {message === "It’s a match" ? (
              <Link href="/matches">{t("It’s a match · Say hello →")}</Link>
            ) : (
              message
            )}
          </p>
        ) : null}
        <EmptyState />
      </>
    );

  const { profile } = item;

  function act(action: "pass" | "like" | "star") {
    if (decisionInFlight.current || detailsOpen) return;
    decisionInFlight.current = true;
    setDragging(false);
    pointer.current = null;
    setExitDirection(action === "pass" ? -1 : 1);
    mutation.mutate({ targetUserId: profile.userId, action });
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (
      detailsOpen ||
      decisionInFlight.current ||
      !event.isPrimary ||
      event.button !== 0
    )
      return;
    if ((event.target as HTMLElement).closest("a,button")) return;
    pointer.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    if (!start || start.id !== event.pointerId) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.abs(y) > 8 && Math.abs(y) > Math.abs(x)) {
      cancelDrag();
      if (event.currentTarget.hasPointerCapture(event.pointerId))
        event.currentTarget.releasePointerCapture(event.pointerId);
      return;
    }
    if (Math.abs(x) > 6) {
      setDragging(true);
      setDragX(x);
    }
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    if (!start || start.id !== event.pointerId) return;
    const action = swipeDecision(
      event.clientX - start.x,
      event.clientY - start.y,
      event.currentTarget.clientWidth,
    );
    cancelDrag();
    if (action) act(action);
  }

  function cancelDrag() {
    pointer.current = null;
    setDragging(false);
    setDragX(0);
  }

  function openDetails(tab: ProfileCardTab, trigger: HTMLButtonElement) {
    if (decisionInFlight.current) return;
    cancelDrag();
    detailsTrigger.current = trigger;
    setActiveId(profile.userId);
    setDetails({ userId: profile.userId, tab });
  }

  function closeDetails() {
    setDetails(null);
    requestAnimationFrame(() =>
      detailsTrigger.current?.focus({ preventScroll: true }),
    );
  }

  return (
    <section
      aria-label={t("Swipe profiles")}
      className="mx-auto w-full max-w-[480px]"
    >
      <p id="swipe-help" className="sr-only">
        {t(
          "Swipe left to pass or right to like. You can also use the buttons, or focus the photo and press the left or right arrow key.",
        )}
      </p>
      <div className="relative overflow-hidden rounded-2xl bg-muted">
        <div
          aria-hidden="true"
          className="absolute inset-2 rounded-2xl border bg-card"
        />
        <div
          role="group"
          tabIndex={detailsOpen ? -1 : 0}
          aria-label={`${profile.displayName}, ${profile.age}, ${profile.city}`}
          aria-describedby={detailsOpen ? undefined : "swipe-help"}
          aria-keyshortcuts={detailsOpen ? undefined : "ArrowLeft ArrowRight"}
          aria-busy={mutation.isPending}
          onKeyDown={(event) => {
            if (
              detailsOpen ||
              event.target !== event.currentTarget ||
              event.repeat
            )
              return;
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              act(event.key === "ArrowRight" ? "like" : "pass");
            }
          }}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={finishDrag}
          onPointerCancel={cancelDrag}
          onLostPointerCapture={cancelDrag}
          className={cn(
            "relative h-[min(62svh,560px)] min-h-[320px] touch-pan-y overflow-hidden rounded-2xl bg-muted select-none sm:h-[min(68svh,620px)]",
            detailsOpen
              ? "cursor-default"
              : dragging
                ? "cursor-grabbing"
                : "cursor-grab",
            !dragging &&
              "transition-transform duration-200 motion-reduce:transition-none",
          )}
          style={{
            transform: exitDirection
              ? `translateX(${exitDirection * 110}%) rotate(${exitDirection * 12}deg)`
              : `translateX(${dragX}px) rotate(${dragX / 24}deg)`,
          }}
        >
          <Image
            src={profile.photoUrl!}
            alt={`${profile.displayName}, ${profile.age}`}
            fill
            priority
            draggable={false}
            sizes="(max-width: 480px) 100vw, 440px"
            className="pointer-events-none object-cover object-top"
            onError={() =>
              setFailedPhotos((current) => [...current, profile.photoUrl!])
            }
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/5 to-transparent" />
          {Math.abs(dragX) > 24 ? (
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute top-6 rounded-lg border-2 border-white bg-black/50 px-4 py-2 text-xl font-medium text-white",
                dragX > 0 ? "left-6 -rotate-12" : "right-6 rotate-12",
              )}
            >
              {dragX > 0 ? t("Like") : "Pass"}
            </span>
          ) : null}
          <div
            inert={detailsOpen}
            aria-hidden={detailsOpen}
            className={cn(
              "absolute inset-x-0 bottom-0 p-6 text-white transition-opacity duration-200 motion-reduce:transition-none",
              detailsOpen && "pointer-events-none opacity-0",
            )}
          >
            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-heading break-words text-4xl">
                  {profile.displayName}
                  <span className="ml-2 font-sans text-2xl">{profile.age}</span>
                </h2>
                <p className="mt-2 flex items-center gap-2 text-sm text-white/90">
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  {profile.city}
                </p>
              </div>
              <button
                type="button"
                disabled={mutation.isPending || detailsOpen}
                onClick={(event) => openDetails("about", event.currentTarget)}
                aria-expanded={detailsOpen}
                aria-controls={detailsId}
                aria-label={`View more about ${profile.displayName}`}
                className="min-h-11 shrink-0 rounded-lg border border-white/40 bg-black/40 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-black/70 disabled:opacity-50"
              >
                {t("View more")}
              </button>
            </div>
            {profile.bio ? (
              <p className="mt-4 line-clamp-2 break-words text-sm leading-6 text-white/90">
                {profile.bio}
              </p>
            ) : null}
            {profile.interests.length ? (
              <ul
                aria-label={t("Interests")}
                className="mt-4 flex flex-wrap gap-2"
              >
                {profile.interests.slice(0, 3).map((interest) => (
                  <li
                    key={interest}
                    className="max-w-full truncate rounded-lg border border-white/30 bg-black/40 px-3 py-1 text-xs"
                  >
                    {interest}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {detailsOpen && details ? (
            <ProfileCardDetails
              key={profile.userId}
              id={detailsId}
              item={item}
              initialTab={details.tab}
              onClose={closeDetails}
            />
          ) : null}
        </div>
      </div>
      <div
        className="mt-5 flex items-center justify-center gap-5"
        aria-label={`Actions for ${profile.displayName}`}
      >
        <ActionButton
          label={`Pass on ${profile.displayName}`}
          title={t("Pass · swipe left")}
          onClick={() => act("pass")}
          disabled={mutation.isPending || detailsOpen}
        >
          <X className="size-6" aria-hidden="true" />
        </ActionButton>
        <ActionButton
          label={`Send ${profile.displayName} a Supernova`}
          title={t("Supernova · special like")}
          onClick={() => act("star")}
          disabled={mutation.isPending || detailsOpen}
          className="size-12"
        >
          <Star className="size-5" aria-hidden="true" />
        </ActionButton>
        <ActionButton
          label={`Like ${profile.displayName}`}
          title={t("Like · swipe right")}
          onClick={() => act("like")}
          disabled={mutation.isPending || detailsOpen}
          className="border-primary bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Heart className="size-6" aria-hidden="true" />
        </ActionButton>
      </div>
      <p
        role="status"
        className={
          mutation.isPending || message === "It’s a match"
            ? "mt-3 text-center text-sm text-primary"
            : "sr-only"
        }
      >
        {mutation.isPending ? (
          <>
            <LoaderCircle
              className="mx-auto size-4 animate-spin"
              aria-hidden="true"
            />
            <span className="sr-only">{t("Saving")}</span>
          </>
        ) : message === "It’s a match" ? (
          <Link href="/matches" className="underline-offset-4 hover:underline">
            {t("It’s a match · Say hello →")}
          </Link>
        ) : (
          message
        )}
      </p>
      <button
        type="button"
        disabled={mutation.isPending || detailsOpen}
        aria-controls={detailsId}
        aria-expanded={detailsOpen}
        onClick={(event) => openDetails("connection", event.currentTarget)}
        className="mx-auto mt-4 block min-h-9 w-fit text-sm font-medium text-primary underline-offset-4 hover:underline disabled:opacity-40"
      >
        {t("Compatibility →")}
      </button>
      {mutation.error ? (
        <p role="alert" className="mt-2 text-center text-sm text-destructive">
          {mutation.error.message}. Try again
        </p>
      ) : null}
    </section>
  );
}

function ActionButton({
  label,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "grid size-14 place-items-center rounded-full border bg-card text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-wait disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

function LoadingState() {
  const { t } = useLocale();

  return (
    <div className="surface grid min-h-[560px] place-items-center rounded-2xl">
      <div className="text-center">
        <LoaderCircle className="mx-auto size-7 animate-spin text-primary" />
        <p className="mt-3 text-sm text-muted-foreground">
          {t("Loading profiles…")}
        </p>
      </div>
    </div>
  );
}
function ErrorState({ error, retry }: { error: Error; retry: () => void }) {
  const { t } = useLocale();

  return (
    <div className="surface grid min-h-[480px] place-items-center rounded-2xl p-8 text-center">
      <div>
        <UserRoundPlus className="mx-auto size-9 text-primary" />
        <h2 className="font-heading mt-4 text-3xl">
          {t("Couldn’t load profiles")}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {error.message}
        </p>
        <Button className="mt-5" onClick={retry}>
          {t("Try again")}
        </Button>
      </div>
    </div>
  );
}
function ProfileRequiredState() {
  const { t } = useLocale();

  return (
    <div className="surface grid min-h-[480px] place-items-center rounded-2xl p-8 text-center">
      <div>
        <UserRoundPlus className="mx-auto size-9 text-primary" />
        <h2 className="font-heading mt-4 text-3xl">
          {t("Add a photo to start swiping")}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {t(
            "A portrait is required before you can discover people or appear in their feed",
          )}
        </p>
        <Link
          href="/profile"
          className={buttonVariants({ className: "mt-5 rounded-lg" })}
        >
          {t("Add your photo")}
        </Link>
      </div>
    </div>
  );
}
function EmptyState() {
  const { t } = useLocale();

  return (
    <div className="surface grid min-h-[480px] place-items-center rounded-2xl p-8 text-center">
      <div>
        <Sun className="mx-auto size-9 text-primary" />
        <h2 className="font-heading mt-4 text-3xl">
          {t("You’re all caught up")}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t(
            "New people will appear here once they add a photo and complete their profiles",
          )}
        </p>
      </div>
    </div>
  );
}
