"use client";
import { TranslatedText, useLocale } from "@/shared/i18n/locale";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, LoaderCircle, Sun, Upload } from "lucide-react";
import Image from "next/image";
import {
  ChangeEvent,
  DragEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileInputSchema, parseInterests } from "../lib/profile-validation";

import {
  getMyProfile,
  saveMyProfile,
  uploadProfilePhoto,
  type Profile,
  type ProfileInput,
} from "@/entities/profile/api";
import {
  acceptedPhotoTypes,
  validateProfilePhoto,
} from "@/features/profile/lib/photo-validation";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { DatePicker } from "@/shared/ui/date-picker";

const defaults: ProfileInput = {
  displayName: "",
  birthDate: "",
  birthTime: "",
  birthCity: "",
  city: "",
  bio: "",
  gender: "unspecified",
  interestedIn: "everyone",
  relationshipGoal: "long-term",
  interests: [],
  minCompatibility: 60,
};

export function ProfileEditor() {
  const { t } = useLocale();

  const queryClient = useQueryClient();
  const birthDateId = useId();
  const photoHelpId = useId();
  const photoErrorId = useId();
  const dragDepth = useRef(0);
  const photoInput = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const profile = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
    retry: 1,
  });
  const form = useForm<ProfileInput>({
    defaultValues: defaults,
    resolver: zodResolver(profileInputSchema),
  });
  const [interestsText, setInterestsText] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    if (profile.data && !form.formState.isDirty && !selectedPhoto) {
      form.reset(toProfileInput(profile.data));
      setInterestsText(profile.data.interests.join(", "));
    }
  }, [profile.data, form, form.formState.isDirty, selectedPhoto]);

  useEffect(() => {
    if (!selectedPhoto) {
      setPhotoPreview(null);
      return;
    }
    const preview = URL.createObjectURL(selectedPhoto);
    setPhotoPreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [selectedPhoto]);

  const mutation = useMutation({
    mutationFn: async ({
      input,
      photo,
    }: {
      input: ProfileInput;
      photo: File | null;
    }) => {
      const saved = await saveMyProfile(input);
      if (!photo) return saved;
      try {
        return await uploadProfilePhoto(photo);
      } catch {
        queryClient.setQueryData(["profile", "me"], saved);
        throw new Error(
          "Your profile was saved, but the photo upload failed. Choose another photo or try again.",
        );
      }
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(["profile", "me"], saved);
      void queryClient.invalidateQueries({ queryKey: ["matching"] });
      void queryClient.invalidateQueries({
        queryKey: ["chat", "conversations"],
      });
      form.reset(toProfileInput(saved));
      setInterestsText(saved.interests.join(", "));
      setSelectedPhoto(null);
      setPhotoError(null);
    },
  });

  const watchedName = form.watch("displayName");
  const watchedBirthDate = form.watch("birthDate");
  const visiblePhoto = photoPreview ?? profile.data?.photoUrl;

  const hasUnsavedChanges = form.formState.isDirty || Boolean(selectedPhoto);
  const errors = form.formState.errors;

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedChanges]);

  function selectPhoto(files: File[]) {
    if (mutation.isPending || !files.length) return;
    const error = validateProfilePhoto(files);
    setPhotoError(error);
    if (!error) setSelectedPhoto(files[0]!);
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    selectPhoto(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  function enterDropZone(event: DragEvent<HTMLElement>) {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    dragDepth.current += 1;
    if (!mutation.isPending) setIsDragging(true);
  }

  function leaveDropZone(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (!dragDepth.current) setIsDragging(false);
  }

  function dropPhoto(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setIsDragging(false);
    selectPhoto(Array.from(event.dataTransfer.files));
  }

  if (profile.isLoading) {
    return (
      <div className="surface grid min-h-[520px] place-items-center rounded-2xl">
        <div className="text-center">
          <LoaderCircle
            className="mx-auto size-7 animate-spin text-primary"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm text-muted-foreground">
            {t("Loading your profile…")}
          </p>
        </div>
      </div>
    );
  }

  if (profile.error && !profile.data)
    return (
      <section role="alert" className="surface rounded-2xl p-6">
        <h1 className="text-xl font-medium">
          {t("Couldn’t load your profile")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Your changes are safe. Check your connection and try again.")}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void profile.refetch()}
          className="mt-4"
        >
          {t("Try again")}
        </Button>
      </section>
    );

  return (
    <form
      noValidate
      aria-busy={mutation.isPending}
      onSubmit={form.handleSubmit(
        (value) => {
          if (!selectedPhoto && !profile.data?.photoUrl?.trim()) {
            setPhotoError(
              "Add a profile photo before saving — it’s required to meet people",
            );
            photoInput.current?.focus();
            return;
          }
          mutation.mutate({
            input: {
              ...value,
              birthTime: value.birthTime || undefined,
              interests: value.interests.filter(Boolean),
            },
            photo: selectedPhoto,
          });
        },
        (invalid) => {
          if (Object.keys(invalid)[0] === "birthDate")
            document.getElementById(birthDateId)?.focus();
        },
      )}
      className="grid gap-6 xl:grid-cols-[300px_1fr]"
    >
      <fieldset disabled={mutation.isPending} className="contents">
        <aside
          aria-label={t("Profile photo")}
          onDragEnter={enterDropZone}
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes("Files")) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = mutation.isPending
              ? "none"
              : "copy";
          }}
          onDragLeave={leaveDropZone}
          onDrop={dropPhoto}
          className={cn(
            "surface relative self-start overflow-hidden rounded-2xl transition-colors",
            isDragging && "border-primary ring-2 ring-primary/20",
          )}
        >
          <div className="relative grid h-72 place-items-center overflow-hidden bg-muted">
            {visiblePhoto ? (
              <Image
                src={visiblePhoto}
                alt="Profile photo preview"
                fill
                priority
                unoptimized={visiblePhoto.startsWith("blob:")}
                sizes="(min-width: 1280px) 300px, (min-width: 640px) 50vw, 100vw"
                className="object-cover"
              />
            ) : (
              <div className="p-6 text-center text-muted-foreground">
                <Upload className="mx-auto size-10" aria-hidden="true" />
                <p className="mt-4 text-base font-medium">
                  {t("Your photo goes here")}
                </p>
                <p className="mt-2 text-sm">
                  {t("Choose a clear portrait of yourself")}
                </p>
              </div>
            )}
            {isDragging ? (
              <div className="pointer-events-none absolute inset-0 grid place-items-center border-2 border-dashed border-primary bg-card/95 p-6 text-center">
                <div>
                  <Upload
                    className="mx-auto size-8 text-primary"
                    aria-hidden="true"
                  />
                  <p className="mt-3 font-medium">
                    {t("Drop to preview your photo")}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
          <div className="p-5">
            <h2 className="font-heading text-3xl">
              {watchedName || t("Your profile")}
            </h2>
            <label
              className={cn(
                "mt-4 flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-within:border-primary focus-within:bg-muted focus-within:ring-2 focus-within:ring-primary/20",
                isDragging
                  ? "border-primary bg-muted"
                  : "border-foreground/25 bg-background",
                mutation.isPending
                  ? "cursor-wait opacity-50"
                  : "cursor-pointer hover:border-primary hover:bg-muted",
              )}
            >
              <Upload className="size-7 text-primary" aria-hidden="true" />
              <span className="text-base font-medium">
                <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">
                  {isDragging
                    ? t("Release to add your photo")
                    : t("Drag & drop your photo")}
                </span>
                <span className="[@media(hover:hover)_and_(pointer:fine)]:hidden">
                  {t("Tap to choose a photo")}
                </span>
              </span>
              <span className="text-sm text-muted-foreground">
                <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">
                  {t("or")}{" "}
                </span>
                <span className="underline underline-offset-4">
                  {visiblePhoto ? t("choose a replacement") : t("browse files")}
                </span>
              </span>
              <input
                ref={photoInput}
                type="file"
                accept={acceptedPhotoTypes.join(",")}
                disabled={mutation.isPending}
                aria-label={
                  visiblePhoto
                    ? t("Replace profile photo")
                    : t("Add required profile photo")
                }
                aria-required={!profile.data?.photoUrl}
                aria-describedby={`${photoHelpId}${photoError ? ` ${photoErrorId}` : ""}`}
                aria-invalid={Boolean(photoError)}
                className="sr-only"
                onChange={choosePhoto}
              />
            </label>
            <p
              id={photoHelpId}
              className="mt-3 text-center text-xs leading-5 text-muted-foreground"
            >
              {t("JPG, PNG, or WebP · Up to 5 MB")}
              <br />
              {t("A photo is required to appear in discovery")}
            </p>
            {photoError ? (
              <p
                id={photoErrorId}
                role="alert"
                className="mt-3 text-sm text-destructive"
              >
                {t(photoError)}
              </p>
            ) : null}
            <div aria-live="polite">
              {selectedPhoto ? (
                <div className="mt-4 border-t pt-4">
                  <p className="flex items-start gap-2 text-xs leading-5 text-primary">
                    <Check
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    {t("Photo selected — save your profile to upload")}
                  </p>
                  <p
                    className="mt-1 truncate text-xs text-muted-foreground"
                    title={selectedPhoto.name}
                  >
                    {selectedPhoto.name}
                  </p>
                  <button
                    type="button"
                    disabled={mutation.isPending}
                    onClick={() => {
                      setSelectedPhoto(null);
                      setPhotoError(null);
                    }}
                    className="mt-2 min-h-9 text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground disabled:opacity-50"
                  >
                    {t("Cancel photo change")}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </aside>

        <div className="space-y-6">
          <section className="surface rounded-2xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="eyebrow">{t("Your profile")}</p>
                <h1 className="font-heading mt-1 text-4xl">
                  {t("Make an introduction")}
                </h1>
                {profile.data ? (
                  <a
                    href="#birth-sky"
                    className="mt-3 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {t("View your birth sky & fate matrix →")}
                  </a>
                ) : null}
              </div>
              <Button
                type="submit"
                className="rounded-lg"
                disabled={
                  mutation.isPending ||
                  (!hasUnsavedChanges && Boolean(profile.data))
                }
              >
                {mutation.isPending ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : mutation.isSuccess && !hasUnsavedChanges ? (
                  <Check className="size-4" />
                ) : null}
                {mutation.isPending
                  ? selectedPhoto
                    ? t("Saving & uploading…")
                    : t("Saving…")
                  : mutation.isSuccess && !hasUnsavedChanges
                    ? t("Saved")
                    : t("Save profile")}
              </Button>
            </div>
            {mutation.error ? (
              <p
                role="alert"
                className="mt-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
              >
                <TranslatedText text={mutation.error.message ?? ""} />
              </p>
            ) : null}
            {Object.keys(errors).length ? (
              <p role="alert" className="mt-4 text-sm text-destructive">
                {t("Check the highlighted fields")}
              </p>
            ) : null}
            {hasUnsavedChanges ? (
              <p role="status" className="mt-4 text-xs text-muted-foreground">
                {t("You have unsaved changes")}
              </p>
            ) : null}
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              <Field
                label={t("Display name")}
                error={errors.displayName?.message}
                maxLength={80}
                required
                {...form.register("displayName", {
                  required: true,
                  minLength: 2,
                })}
              />
              <Field
                label={t("City")}
                error={errors.city?.message}
                maxLength={120}
                required
                {...form.register("city", { required: true })}
              />
              <Select
                label={t("Gender")}
                {...form.register("gender")}
                options={[
                  ["unspecified", "Prefer not to say"],
                  ["woman", "Woman"],
                  ["man", "Man"],
                  ["non-binary", "Non-binary"],
                ]}
              />
              <Select
                label={t("Looking for")}
                {...form.register("relationshipGoal")}
                options={[
                  ["long-term", "Long-term relationship"],
                  ["casual", "Something casual"],
                  ["friends", "New friends"],
                  ["unsure", "Still figuring it out"],
                ]}
              />
              <label className="text-sm font-medium sm:col-span-2">
                {t("About you")}
                <textarea
                  {...form.register("bio", { maxLength: 1200 })}
                  maxLength={1200}
                  aria-invalid={Boolean(errors.bio)}
                  rows={4}
                  placeholder={t(
                    "What do you enjoy? What would you like someone to know?",
                  )}
                  className="mt-2 w-full rounded-lg border bg-card px-4 py-3 text-sm leading-6 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
                <span className="mt-1 block text-xs text-muted-foreground">
                  {form.watch("bio").length}/1200
                </span>
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                {t("Interests (comma separated)")}
                <input
                  value={interestsText}
                  aria-invalid={Boolean(errors.interests)}
                  aria-describedby="interests-feedback"
                  onChange={(event) => {
                    setInterestsText(event.target.value);
                    form.setValue(
                      "interests",
                      parseInterests(event.target.value),
                      { shouldDirty: true, shouldValidate: true },
                    );
                  }}
                  className="mt-2 h-11 w-full rounded-lg border bg-card px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
                <span
                  id="interests-feedback"
                  className={`mt-1 block text-xs ${errors.interests ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {errors.interests
                    ? t(errors.interests.message ?? "Choose up to 12 interests")
                    : t("Up to 12 interests, separated by commas")}
                </span>
              </label>
            </div>
          </section>

          <section className="surface rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center text-muted-foreground">
                <Sun className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-medium">{t("Birth details")}</h2>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "Your birth date builds your planetary snapshot and fate matrix",
                  )}
                </p>
              </div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <label htmlFor={birthDateId} className="text-sm font-medium">
                {t("Birth date")}
                <DatePicker
                  id={birthDateId}
                  value={watchedBirthDate}
                  required
                  aria-invalid={Boolean(errors.birthDate)}
                  aria-describedby={
                    errors.birthDate ? "birth-date-error" : undefined
                  }
                  onChange={(date) =>
                    form.setValue("birthDate", date, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                />
                {errors.birthDate ? (
                  <span
                    id="birth-date-error"
                    className="mt-1 block text-xs text-destructive"
                  >
                    {t(
                      errors.birthDate.message ??
                        "Choose a valid birth date (age 18–100)",
                    )}
                  </span>
                ) : null}
              </label>
              <Field
                label={t("Birth time")}
                error={errors.birthTime?.message}
                type="time"
                {...form.register("birthTime")}
              />
              <Field
                label={t("Birth city")}
                error={errors.birthCity?.message}
                maxLength={120}
                required
                {...form.register("birthCity", { required: true })}
              />
            </div>
          </section>

          <section className="surface rounded-2xl p-6 sm:p-8">
            <h2 className="text-lg font-medium">{t("Dating preferences")}</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Select
                label={t("Interested in")}
                {...form.register("interestedIn")}
                options={[
                  ["everyone", "Everyone"],
                  ["women", "Women"],
                  ["men", "Men"],
                ]}
              />
              <Field
                label={t("Minimum compatibility (%)")}
                error={
                  errors.minCompatibility
                    ? t("Choose a number from 0 to 100")
                    : undefined
                }
                type="number"
                min={0}
                max={100}
                {...form.register("minCompatibility", { valueAsNumber: true })}
              />
            </div>
          </section>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <p role="status" className="text-sm text-muted-foreground">
              {mutation.isSuccess && !hasUnsavedChanges
                ? t("Profile saved")
                : t("You can update your preferences at any time")}
            </p>
            <Button
              type="submit"
              disabled={
                mutation.isPending ||
                (!hasUnsavedChanges && Boolean(profile.data))
              }
            >
              {mutation.isPending ? t("Saving…") : t("Save profile")}
            </Button>
          </div>
        </div>
      </fieldset>
    </form>
  );
}

function toProfileInput(profile: Profile): ProfileInput {
  return {
    displayName: profile.displayName,
    birthDate: profile.birthDate,
    birthTime: profile.birthTime ?? "",
    birthCity: profile.birthCity,
    city: profile.city,
    bio: profile.bio,
    gender: profile.gender,
    interestedIn: profile.interestedIn,
    relationshipGoal: profile.relationshipGoal,
    interests: profile.interests,
    minCompatibility: profile.minCompatibility,
  };
}

function Field({
  label,
  className,
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
}) {
  const errorId = useId();
  return (
    <label className={`text-sm font-medium ${className ?? ""}`}>
      <TranslatedText text={label} />
      <input
        {...props}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : props["aria-describedby"]}
        className="mt-2 h-11 w-full rounded-lg border bg-card px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
      />
      {error ? (
        <span id={errorId} className="mt-1 block text-xs text-destructive">
          <TranslatedText text={error} />
        </span>
      ) : null}
    </label>
  );
}

function Select({
  label,
  options,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: [string, string][];
}) {
  return (
    <label className="text-sm font-medium">
      <TranslatedText text={label} />
      <select
        {...props}
        className="mt-2 h-11 w-full rounded-lg border bg-card px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            <TranslatedText text={text} />
          </option>
        ))}
      </select>
    </label>
  );
}
