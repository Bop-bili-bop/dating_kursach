"use client";
import { useLocale } from "@/shared/i18n/locale";
import {
  format,
  parseISO,
  startOfDay,
  subYears,
  differenceInYears,
  eachDayOfInterval,
} from "date-fns";
import { enUS, uk } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import { useState } from "react";

import { cn } from "@/shared/lib/utils";
import { Calendar } from "@/shared/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

// The two adjacent calendar months cover the boundary dates of each sign.
// The server uses the confirmed birth date for its astronomical calculation.
const signsByMonth = [
  "Capricorn",
  "Aquarius",
  "Pisces",
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
];

type DatePickerProps = {
  id?: string;
  value?: string;
  onChange: (value: string) => void;
  required?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

export function DatePicker({
  id,
  value,
  onChange,
  required,
  ...accessibility
}: DatePickerProps) {
  const { t, locale } = useLocale();

  const [open, setOpen] = useState(false);
  const [age, setAge] = useState("");
  const [sign, setSign] = useState("");
  const today = startOfDay(new Date());
  const latestBirthDate = subYears(today, 18);
  const earliestBirthDate = subYears(today, 100);
  const selected = value ? parseISO(value) : undefined;

  const signMonth = signsByMonth.indexOf(sign);
  const years = Number(age);
  const candidates =
    signMonth >= 0 && Number.isInteger(years) && years >= 18 && years <= 100
      ? eachDayOfInterval({
          start: subYears(today, years + 1),
          end: subYears(today, years),
        }).filter(
          (day) =>
            day >= earliestBirthDate &&
            differenceInYears(today, day) === years &&
            (day.getMonth() === signMonth ||
              day.getMonth() === (signMonth + 11) % 12),
        )
      : [];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        type="button"
        aria-label={t("Choose birth date")}
        aria-required={required}
        {...accessibility}
        className={cn(
          "mt-2 flex h-11 w-full items-center justify-between rounded-lg border bg-card px-4 text-left text-sm outline-none transition-colors focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10",
          !selected && "text-muted-foreground",
        )}
      >
        {selected
          ? format(selected, "PPP", { locale: locale === "uk" ? uk : enUS })
          : t("Choose a date")}
        <CalendarDays className="size-4 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <details className="max-w-72 border-b px-4 py-2 text-sm">
          <summary className="cursor-pointer">
            {t("Find birth date by age and sign")}
          </summary>
          <div className="mt-2 grid gap-2">
            <label>
              {t("Age in years")}
              <input
                className="block w-full rounded border px-2"
                aria-label={t("Age in years")}
                type="number"
                min={18}
                max={100}
                value={age}
                onChange={(event) => setAge(event.target.value)}
              />
            </label>
            <label>
              {t("Zodiac sign")}
              <select
                className="block w-full rounded border px-2"
                aria-label={t("Zodiac sign")}
                value={sign}
                onChange={(event) => setSign(event.target.value)}
              >
                <option value="">{t("Choose a sign")}</option>
                {signsByMonth.map((name) => (
                  <option key={name} value={name}>
                    {t(name)}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-xs text-muted-foreground">
              {t(
                "Choose the exact day from the two months associated with your sign.",
              )}
            </p>
            <label>
              {t("Confirm your exact birth date")}
              <select
                className="block w-full rounded border px-2"
                aria-label={t("Confirm your exact birth date")}
                value=""
                disabled={!candidates.length}
                onChange={(event) => {
                  if (event.target.value) {
                    onChange(event.target.value);
                    setOpen(false);
                  }
                }}
              >
                <option value="">{t("Choose a date")}</option>
                {candidates.map((day) => {
                  const iso = format(day, "yyyy-MM-dd");
                  return (
                    <option key={iso} value={iso}>
                      {format(day, "PPP", {
                        locale: locale === "uk" ? uk : enUS,
                      })}
                    </option>
                  );
                })}
              </select>
            </label>
          </div>
        </details>
        <Calendar
          locale={locale === "uk" ? uk : enUS}
          mode="single"
          selected={selected}
          defaultMonth={selected ?? latestBirthDate}
          startMonth={earliestBirthDate}
          endMonth={latestBirthDate}
          captionLayout="dropdown"
          disabled={{ after: latestBirthDate, before: earliestBirthDate }}
          onSelect={(date) => {
            if (!date) return;
            onChange(format(date, "yyyy-MM-dd"));
            setOpen(false);
          }}
        />
        <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
          {t("You must be at least 18 years old")}
        </p>
      </PopoverContent>
    </Popover>
  );
}
