import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

import { env } from "@/shared/config/env";

type ApiErrorPayload = {
  message?: string | string[];
};
type AuthTokens = { accessToken: string; refreshToken: string };

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 10_000,
});

const ACCESS_TOKEN_KEY = "astrodate.accessToken";
const REFRESH_TOKEN_KEY = "astrodate.refreshToken";
let refreshRequest: Promise<AuthTokens> | null = null;

apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const request = error.config as
      | (InternalAxiosRequestConfig & { _retried?: boolean })
      | undefined;
    if (
      error.response?.status === 401 &&
      request &&
      !request._retried &&
      typeof window !== "undefined" &&
      !request.url?.startsWith("/auth/")
    ) {
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        request._retried = true;
        try {
          refreshRequest ??= axios
            .post<{ tokens: AuthTokens }>(
              `${env.apiUrl}/auth/refresh`,
              {
                refreshToken,
              },
              { timeout: 10_000 },
            )
            .then(({ data }) => {
              if (getRefreshToken() !== refreshToken) {
                throw new Error("Session changed while refreshing");
              }
              saveAuthSession(data.tokens);
              return data.tokens;
            })
            .finally(() => {
              refreshRequest = null;
            });
          const tokens = await refreshRequest;
          request.headers.Authorization = `Bearer ${tokens.accessToken}`;
          return apiClient(request);
        } catch {
          if (getRefreshToken() === refreshToken) expireSession();
        }
      } else {
        expireSession();
      }
    }
    throw new ApiError(
      !error.response
        ? "Could not connect. Check your internet connection and try again."
        : error.response.status === 429
          ? "Too many attempts. Wait a minute and try again."
          : readErrorMessage(error.response.data),
      error.response?.status ?? 0,
    );
  },
);

function readErrorMessage(payload: unknown): string {
  if (typeof payload === "string") return payload;
  const error = payload as ApiErrorPayload | undefined;
  const message = error?.message;

  if (Array.isArray(message)) {
    return message.join("\n");
  }

  if (typeof message === "string") return message;
  if (message && typeof message === "object") return readErrorMessage(message);
  return "Request failed";
}

export function getAccessToken() {
  return typeof window === "undefined"
    ? null
    : window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return typeof window === "undefined"
    ? null
    : window.sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function saveAuthSession(tokens: AuthTokens) {
  window.sessionStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
  window.sessionStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
}

export function clearAuthSession() {
  window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}

function expireSession() {
  clearAuthSession();
  if (!window.location.pathname.startsWith("/login")) {
    window.location.assign("/login?reason=session-expired");
  }
}
