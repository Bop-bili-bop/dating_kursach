"use client";
import { useLocale } from "@/shared/i18n/locale";
import { LanguageSwitch } from "@/shared/i18n/locale";
import {
  Compass,
  Heart,
  MessageCircle,
  MoonStar,
  Settings,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { getMyProfile } from "@/entities/profile/api";
import { getAccessToken } from "@/shared/api/client";
import { cn } from "@/shared/lib/utils";

const navItems = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/matches", label: "Matches", icon: Heart },
  { href: "/chat", label: "Messages", icon: MessageCircle },
  { href: "/profile", label: "Profile", icon: UserRound },
];
const mobileNavItems = [
  ...navItems,
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();

  const pathname = usePathname();
  const router = useRouter();
  const profile = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
    retry: false,
  });
  useEffect(() => {
    if (!getAccessToken()) router.replace("/login");
  }, [router]);
  const displayName = profile.data?.displayName ?? t("Your profile");
  const avatar = displayName
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen pb-[calc(80px+env(safe-area-inset-bottom))] md:pb-0 md:pl-[256px]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-3 focus:outline-2 focus:outline-primary"
      >
        {t("Skip to content")}
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] border-r border-border bg-sidebar px-4 py-6 md:flex md:flex-col">
        <Link
          href="/discover"
          className="flex items-center gap-3 px-3 text-lg font-medium"
        >
          <span className="grid size-8 place-items-center text-primary">
            <MoonStar className="size-5" />
          </span>
          <span>AstroDate</span>
        </Link>
        <nav aria-label={t("Main navigation")} className="mt-10 grid gap-1">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <item.icon className="size-4" />
                {t(item.label)}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto">
          <div className="mb-4 px-3">
            <LanguageSwitch />
          </div>
          <Link
            href="/settings"
            className={cn(
              "flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              pathname === "/settings" && "bg-muted text-foreground",
            )}
          >
            <Settings className="size-4" />
            {t("Settings")}
          </Link>
          <Link
            href="/profile"
            className="mt-4 flex items-center gap-3 border-t px-3 pt-4"
          >
            <div className="relative grid size-9 place-items-center overflow-hidden rounded-full bg-muted text-sm font-medium text-primary">
              {profile.data?.photoUrl ? (
                <Image
                  src={profile.data.photoUrl}
                  alt=""
                  fill
                  sizes="36px"
                  className="object-cover"
                />
              ) : (
                avatar
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{displayName}</p>
              <p className="text-xs text-muted-foreground">
                {profile.isLoading
                  ? t("Loading profile…")
                  : profile.error
                    ? t("Profile unavailable")
                    : profile.data
                      ? t("Profile ready")
                      : t("Complete your profile")}
              </p>
            </div>
          </Link>
        </div>
      </aside>

      <header className="flex min-h-16 items-center justify-between border-b px-4 md:hidden">
        <Link
          href="/discover"
          className="flex min-h-11 items-center gap-2 font-medium"
        >
          <MoonStar className="size-5 text-primary" aria-hidden="true" />
          AstroDate
        </Link>
        <LanguageSwitch />
      </header>
      <div id="main-content" tabIndex={-1} className="min-w-0 outline-none">
        {children}
      </div>

      <nav
        aria-label={t("Mobile navigation")}
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t bg-card px-2 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] md:hidden"
      >
        {mobileNavItems.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-2 text-xs font-medium transition-colors",
                active ? "bg-muted text-primary" : "text-muted-foreground",
              )}
            >
              <item.icon className="size-4" />
              <span className="block w-full truncate text-center">
                {t(item.label === "Messages" ? "Chat" : item.label)}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
