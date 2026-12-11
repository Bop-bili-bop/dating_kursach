import { z } from "zod";
import { profileSchema } from "@/entities/profile/api";
import { apiClient } from "@/shared/api/client";

export const skySchema = z.object({
  version: z.string(),
  precision: z.string(),
  sun: z.string(),
  moon: z.string(),
  placements: z.array(
    z.object({
      body: z.string(),
      longitude: z.number(),
      sign: z.string(),
      degree: z.number(),
      element: z.string(),
      modality: z.string(),
    }),
  ),
  elementBalance: z.array(z.object({ element: z.string(), count: z.number() })),
  matrix: z.object({
    system: z.string(),
    core: z.number(),
    archetype: z.string(),
    theme: z.string(),
    lifePath: z.number(),
    method: z.string(),
    nodes: z.array(
      z.object({
        position: z.string(),
        value: z.number(),
        archetype: z.string(),
      }),
    ),
  }),
});
export type SkyProfile = z.infer<typeof skySchema>;

const matrixCoreSchema = z.object({
  core: z.number(),
  archetype: z.string(),
  theme: z.string(),
  lifePath: z.number(),
});
export const compatibilitySchema = z.object({
  overallScore: z.number(),
  pairing: z.object({
    title: z.string(),
    summary: z.string(),
    watchFor: z.string(),
    reasons: z.array(
      z.object({
        title: z.string(),
        explanation: z.string(),
        evidence: z.string(),
      }),
    ),
    matrix: z.object({
      source: matrixCoreSchema,
      target: matrixCoreSchema,
      sharedNodes: z.number(),
      score: z.number(),
    }),
  }),
  dimensions: z.array(
    z.object({
      name: z.string(),
      weight: z.number(),
      score: z.number(),
      basis: z.string(),
    }),
  ),
  aspects: z.array(
    z.object({
      sourceBody: z.string(),
      targetBody: z.string(),
      aspect: z.string(),
      orb: z.number(),
      score: z.number(),
    }),
  ),
  sourceSun: z.string(),
  targetSun: z.string(),
  method: z.string(),
  strengths: z.array(z.string()),
  challenges: z.array(z.string()),
});
const publicProfileSchema = profileSchema
  .omit({ birthDate: true, birthTime: true, birthCity: true })
  .extend({ age: z.number().int().min(18).max(100) });
export const feedItemSchema = z.object({
  profile: publicProfileSchema,
  compatibility: compatibilitySchema,
});
export const matchSchema = z.object({
  id: z.string().uuid(),
  createdAt: z.string(),
  profile: publicProfileSchema,
  compatibility: compatibilitySchema,
});
export type FeedItem = z.infer<typeof feedItemSchema>;
export type Match = z.infer<typeof matchSchema>;

export async function getFeed() {
  const { data } = await apiClient.get<unknown>("/matching/feed");
  return z.array(feedItemSchema).parse(data);
}
export async function decide(
  targetUserId: string,
  action: "pass" | "like" | "star",
) {
  const { data } = await apiClient.post("/matching/decisions", {
    targetUserId,
    action,
  });
  return z
    .object({ matched: z.boolean(), matchId: z.string().uuid().nullable() })
    .parse(data);
}
export async function getMatches() {
  const { data } = await apiClient.get<unknown>("/matching/matches");
  return z.array(matchSchema).parse(data);
}
export async function getProfileCompatibility(userId: string) {
  const { data } = await apiClient.get<unknown>(`/matching/details/${userId}`);
  return feedItemSchema.extend({ sky: skySchema }).parse(data);
}

export async function getMySky() {
  const { data } = await apiClient.get<unknown>("/matching/sky/me");
  return skySchema.parse(data);
}
