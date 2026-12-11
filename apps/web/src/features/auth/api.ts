import { z } from "zod";

import {
  apiClient,
  getAccessToken,
  getRefreshToken,
} from "@/shared/api/client";

export { clearAuthSession, saveAuthSession } from "@/shared/api/client";

export type AuthUser = {
  id: string;
  email: string;
  createdAt: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type AuthResponse = {
  user: AuthUser;
  tokens: AuthTokens;
};

export type AuthCredentials = {
  email: string;
  password: string;
};

const authResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string().email(),
    createdAt: z.string(),
  }),
  tokens: z.object({
    accessToken: z.string(),
    refreshToken: z.string(),
  }),
});

export async function register(credentials: AuthCredentials) {
  const { data } = await apiClient.post<unknown>("/auth/register", credentials);
  return authResponseSchema.parse(data);
}

export async function login(credentials: AuthCredentials) {
  const { data } = await apiClient.post<unknown>("/auth/login", credentials);
  return authResponseSchema.parse(data);
}

export async function logout() {
  const refreshToken = getRefreshToken();
  if (refreshToken) await apiClient.post("/auth/logout", { refreshToken });
}

export function getSessionUserId(): string | null {
  const token = getAccessToken();
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split(".")[1] ?? "")) as {
      sub?: string;
    };
    return payload.sub ?? null;
  } catch {
    return null;
  }
}
