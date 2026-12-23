import { http } from "@/shared/api/http";
import type { PublicUser } from "@tg-notes/shared";

export async function getMe() {
  const { data } = await http.get<{ user: PublicUser }>("/auth/me");
  return data.user;
}

export async function logoutRequest() {
  await http.delete("/auth/me");
}

export async function loginWithWebApp(initData: string, unpartitioned = false) {
  const { data } = await http.post<{ user: PublicUser }>(
    "/auth/telegram/webapp",
    { initData, unpartitioned },
  );
  return data.user;
}

export async function createLoginLink(next: string) {
  const { data } = await http.post<{ token: string; botUrl: string }>(
    "/auth/telegram/login-link",
    { next },
  );
  return data;
}

export async function getLoginStatus(token: string) {
  const { data } = await http.get<{
    status: "pending" | "confirmed" | "expired";
    next?: string;
    error?: string;
  }>("/auth/telegram/login-status", { params: { token } });
  return data;
}

export async function loginWithWidget(payload: {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}) {
  const { data } = await http.post<{ user: PublicUser }>(
    "/auth/telegram/widget",
    payload,
  );
  return data.user;
}
