"use client";
import { TranslatedText, useLocale } from "@/shared/i18n/locale";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronRight,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { getMyProfile } from "@/entities/profile/api";
import { clearAuthSession, logout } from "@/features/auth/api";
import { Button } from "@/shared/ui/button";

export function SettingsPanel() {
  const { t } = useLocale();

  const router = useRouter();
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
    retry: false,
  });
  function logOut() {
    void logout().catch(() => undefined);
    queryClient.clear();
    clearAuthSession();
    router.replace("/login");
  }

  return (
    <div className="max-w-4xl space-y-6">
      <section className="surface rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid size-8 place-items-center text-muted-foreground">
            <SlidersHorizontal className="size-4" />
          </span>
          <div>
            <h2 className="text-lg font-medium">
              {t("Discovery preferences")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("Choose who you’d like to meet")}
            </p>
          </div>
        </div>
        {profile.isLoading ? (
          <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            {t("Loading preferences…")}
          </p>
        ) : profile.error && !profile.data ? (
          <div role="alert" className="mt-5 text-sm">
            <p>{t("Couldn’t load your profile")}</p>
            <button
              type="button"
              onClick={() => void profile.refetch()}
              className="mt-2 min-h-11 text-primary underline"
            >
              {t("Try again")}
            </button>
          </div>
        ) : profile.data ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Setting
              label={t("Interested in")}
              value={profile.data.interestedIn}
              icon={<UserRound className="size-4" />}
            />
            <Setting
              label={t("Relationship goal")}
              value={profile.data.relationshipGoal}
              icon={<UserRound className="size-4" />}
            />
            <Setting
              label="Minimum compatibility"
              value={`${profile.data.minCompatibility}%`}
              icon={<SlidersHorizontal className="size-4" />}
            />
          </div>
        ) : (
          <p className="mt-5 text-sm text-muted-foreground">
            {t("Complete your profile to configure discovery.")}
          </p>
        )}
        <Link
          href="/profile"
          className="mt-5 flex items-center justify-between rounded-lg border bg-card px-4 py-3 text-sm font-medium hover:border-primary/30"
        >
          {t("Edit profile and preferences")}
          <ChevronRight className="size-4" />
        </Link>
      </section>
      <section className="surface rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <LockKeyhole className="size-4 text-muted-foreground" />
          <div>
            <h2 className="text-lg font-medium">{t("Session")}</h2>
            <p className="text-sm text-muted-foreground">
              {t("Manage your session on this device")}
            </p>
          </div>
        </div>
        <Button
          onClick={logOut}
          variant="outline"
          className="mt-5 rounded-xl bg-white"
        >
          <LogOut className="size-4" />
          {t("Sign out")}
        </Button>
      </section>
    </div>
  );
}

function Setting({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card p-4">
      <span className="text-muted-foreground">{icon}</span>
      <div>
        <p className="text-xs text-muted-foreground">
          <TranslatedText text={label} />
        </p>
        <p className="mt-0.5 text-sm font-medium capitalize">
          <TranslatedText text={value} />
        </p>
      </div>
    </div>
  );
}
