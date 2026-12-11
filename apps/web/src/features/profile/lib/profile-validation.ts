import { z } from "zod";

export function isAdultBirthDate(value: string, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  if (
    !Number.isFinite(date.valueOf()) ||
    date.toISOString().slice(0, 10) !== value
  )
    return false;
  const latest = new Date(now);
  latest.setUTCHours(0, 0, 0, 0);
  latest.setUTCFullYear(latest.getUTCFullYear() - 18);
  const earliest = new Date(now);
  earliest.setUTCHours(0, 0, 0, 0);
  earliest.setUTCFullYear(earliest.getUTCFullYear() - 100);
  return date >= earliest && date <= latest;
}

export const parseInterests = (value: string) => [
  ...new Set(
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  ),
];
export const profileInputSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Use at least 2 characters")
    .max(80, "Use no more than 80 characters"),
  city: z
    .string()
    .trim()
    .min(2, "Enter your city")
    .max(120, "Use no more than 120 characters"),
  bio: z.string().max(1200, "Use no more than 1200 characters"),
  birthDate: z
    .string()
    .refine(
      (value) => isAdultBirthDate(value),
      "Choose a valid birth date (age 18–100)",
    ),
  birthTime: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm format")
    .or(z.literal(""))
    .optional(),
  birthCity: z
    .string()
    .trim()
    .min(2, "Enter your birth city")
    .max(120, "Use no more than 120 characters"),
  gender: z
    .string()
    .refine((value) =>
      ["unspecified", "woman", "man", "non-binary"].includes(value),
    ),
  interestedIn: z
    .string()
    .refine((value) => ["everyone", "women", "men"].includes(value)),
  relationshipGoal: z
    .string()
    .refine((value) =>
      ["long-term", "casual", "friends", "unsure"].includes(value),
    ),
  interests: z
    .array(z.string().max(50, "Keep each interest under 50 characters"))
    .max(12, "Choose up to 12 interests"),
  minCompatibility: z.number().int().min(0).max(100),
});
