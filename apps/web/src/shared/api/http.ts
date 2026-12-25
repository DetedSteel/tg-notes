import axios, { isAxiosError } from "axios";
import { embeddedSessionHeader } from "@/shared/config/session";
import { isEmbeddedWindow } from "@/shared/lib/browser-cookies";

export const http = axios.create({
  baseURL: "/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

/**
 * Reminders fire in the user's own wall-clock time, which only the browser knows.
 * Sending it on every request keeps `users.timezone` current after a move without
 * a separate round trip.
 */
http.interceptors.request.use((config) => {
  if (typeof window === "undefined") return config;
  if (isEmbeddedWindow()) config.headers.set(embeddedSessionHeader, "1");
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone) config.headers.set("X-Timezone", zone);
  } catch {
    // Some very old engines have no resolvedOptions; the server falls back to UTC.
  }
  return config;
});

const skip401Redirect = [
  "/auth/me",
  "/auth/telegram/login-status",
  "/auth/telegram/login-link",
  "/auth/telegram/webapp",
  "/auth/telegram/widget",
];

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window === "undefined" || !isAxiosError(error)) {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const url = error.config?.url ?? "";
    const skip = skip401Redirect.some((path) => url.includes(path));

    if (
      status === 401 &&
      !skip &&
      !window.location.pathname.startsWith("/login")
    ) {
      const next = `${window.location.pathname}${window.location.search}`;
      window.location.assign(`/login?next=${encodeURIComponent(next)}`);
    }

    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    const data = error.response?.data as { error?: string } | undefined;
    if (typeof data?.error === "string" && data.error) return data.error;
  }
  return fallback;
}
