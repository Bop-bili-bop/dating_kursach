import { z } from "zod";
import { apiClient } from "@/shared/api/client";

export const profileSchema = z.object({
  userId: z.string().uuid(),
  displayName: z.string(),
  birthDate: z.string(),
  birthTime: z
    .string()
    .nullable()
    .transform((value) => (value ? value.slice(0, 5) : null)),
  birthCity: z.string(),
  city: z.string(),
  bio: z.string(),
  gender: z.string(),
  interestedIn: z.string(),
  relationshipGoal: z.string(),
  photoUrl: z.string().nullable(),
  interests: z.array(z.string()),
  minCompatibility: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Profile = z.infer<typeof profileSchema>;
export type ProfileInput = Omit<
  Profile,
  "userId" | "createdAt" | "updatedAt" | "birthTime" | "photoUrl"
> & { birthTime?: string };

export async function getMyProfile() {
  const { data } = await apiClient.get<unknown>("/profiles/me");
  if (data === "" || data === null) return null;
  return profileSchema.nullable().parse(data);
}
export async function saveMyProfile(input: ProfileInput) {
  const { data } = await apiClient.put<unknown>("/profiles/me", input);
  return profileSchema.parse(data);
}

export async function uploadProfilePhoto(photo: File) {
  const body = new FormData();
  body.append("photo", photo);
  const { data } = await apiClient.post<unknown>("/profiles/me/photo", body);
  return profileSchema.parse(data);
}
