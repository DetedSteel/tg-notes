import "server-only";

import {
  LOGIN_TICKET_TTL_SECONDS,
  loginTicketKey,
  type LoginTicket,
} from "@tg-notes/shared";
import { getRedis } from "@/shared/lib/redis";

export async function createLoginTicket(next?: string) {
  const token = crypto.randomUUID().replaceAll("-", "");
  const ticket: LoginTicket = { status: "pending", next };
  await getRedis().set(
    loginTicketKey(token),
    JSON.stringify(ticket),
    "EX",
    LOGIN_TICKET_TTL_SECONDS,
  );
  return token;
}

export async function readLoginTicket(token: string): Promise<LoginTicket | null> {
  const raw = await getRedis().get(loginTicketKey(token));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LoginTicket;
  } catch {
    return null;
  }
}

export async function consumeLoginTicket(token: string): Promise<LoginTicket | null> {
  const key = loginTicketKey(token);
  const redis = getRedis();
  const raw = await redis.get(key);
  if (!raw) return null;

  let ticket: LoginTicket;
  try {
    ticket = JSON.parse(raw) as LoginTicket;
  } catch {
    return null;
  }

  if (ticket.status !== "confirmed") return ticket;

  const deleted = await redis.del(key);
  if (deleted === 0) return null;
  return ticket;
}

export function botLoginUrl(token: string) {
  const username = process.env.TELEGRAM_BOT_USERNAME ?? process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;
  if (!username) {
    throw new Error("TELEGRAM_BOT_USERNAME is not set");
  }
  return `https://t.me/${username.replace(/^@/, "")}?start=login_${token}`;
}
