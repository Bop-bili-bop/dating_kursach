"use client";
import { TranslatedText, useLocale } from "@/shared/i18n/locale";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { login, register, saveAuthSession } from "@/features/auth/api";
import { ApiError } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters"),
});

type AuthFields = z.infer<typeof schema>;
type AuthFormProps = { mode: "login" | "register" };
const subscribeToHydration = () => () => undefined;

export function AuthForm({ mode }: AuthFormProps) {
  const { t } = useLocale();

  const router = useRouter();
  const queryClient = useQueryClient();
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const [showPassword, setShowPassword] = useState(false);
  const isLogin = mode === "login";
  const form = useForm<AuthFields>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  const mutation = useMutation({
    mutationFn: isLogin ? login : register,
    onSuccess: (response) => {
      queryClient.clear();
      saveAuthSession(response.tokens);
      router.replace(isLogin ? "/discover" : "/profile");
    },
  });

  const apiMessage =
    mutation.error instanceof ApiError
      ? mutation.error.message
      : mutation.error
        ? "We couldn’t reach AstroDate. Please try again."
        : null;

  return (
    <div className="w-full max-w-[430px]">
      <div className="mb-8">

        <h2 className="font-heading text-4xl leading-tight sm:text-5xl">
          {isLogin ? t("Sign in") : t("Create your account")}
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {isLogin
            ? t("Continue to your profiles, matches, and conversations")
            : t("Start with your email, then add your profile and birth date")}
        </p>
      </div>

      <p className="sr-only" role="status">{mutation.isPending ? t(isLogin ? "Signing in…" : "Creating account…") : ""}</p>
      <form
        method="post"
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        noValidate
      >
        <div className="mb-5 text-sm font-medium">
          <label htmlFor="email">{t("Email address")}</label>
          <span className="mt-2 flex h-12 items-center gap-3 rounded-lg border bg-card px-4 transition-colors focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
            <Mail className="size-4 text-muted-foreground" aria-hidden="true" />
            <input
              id="email"
              {...form.register("email")}
              type="email"
              autoComplete="email"
              disabled={!isHydrated || mutation.isPending}
              placeholder="you@example.com"
              aria-invalid={Boolean(form.formState.errors.email)}
              aria-describedby={
                form.formState.errors.email ? "email-error" : undefined
              }
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </span>
          {form.formState.errors.email ? (
            <span
              id="email-error"
              className="mt-1.5 block text-xs text-destructive"
            >
              <TranslatedText
                text={form.formState.errors.email.message ?? ""}
              />
            </span>
          ) : null}
        </div>

        <div className="text-sm font-medium">
          <label htmlFor="password">{t("Password")}</label>
          <span className="mt-2 flex h-12 items-center gap-3 rounded-lg border bg-card px-4 transition-colors focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
            <LockKeyhole
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="password"
              {...form.register("password")}
              type={showPassword ? "text" : "password"}
              autoComplete={isLogin ? "current-password" : "new-password"}
              disabled={!isHydrated || mutation.isPending}
              placeholder={t("At least 8 characters")}
              aria-invalid={Boolean(form.formState.errors.password)}
              aria-describedby={
                form.formState.errors.password ? "password-error" : undefined
              }
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              disabled={!isHydrated || mutation.isPending}
              onClick={() => setShowPassword((value) => !value)}
              className="grid size-11 shrink-0 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={
                showPassword ? t("Hide password") : t("Show password")
              }
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </span>
          {form.formState.errors.password ? (
            <span
              id="password-error"
              className="mt-1.5 block text-xs text-destructive"
            >
              <TranslatedText
                text={form.formState.errors.password.message ?? ""}
              />
            </span>
          ) : null}
        </div>

        {apiMessage ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            {t(apiMessage)}
          </p>
        ) : null}

        <Button
          type="submit"
          className="mt-6 h-12 w-full rounded-xl text-base"
          disabled={!isHydrated || mutation.isPending}
        >
          {mutation.isPending ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : null}
          {mutation.isPending
            ? isLogin
              ? t("Signing in…")
              : t("Creating account…")
            : isLogin
              ? t("Sign in")
              : t("Create account")}
          {!mutation.isPending ? <ArrowRight className="ml-1 size-4" /> : null}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {isLogin ? t("New to AstroDate?") : t("Already have an account?")}{" "}
        <Link
          href={isLogin ? "/register" : "/login"}
          className="font-medium text-primary hover:underline"
        >
          {isLogin ? t("Create an account") : t("Sign in")}
        </Link>
      </p>
    </div>
  );
}
