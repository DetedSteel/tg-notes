import { Redis } from "ioredis";
import {
  LOGIN_TICKET_TTL_SECONDS,
  loginTicketKey,
  type LoginTicket,
  type LoginTicketUser,
} from "@tg-notes/shared";

export async function confirmLoginTicket(
  redis: Redis,
  token: string,
  user: LoginTicketUser,
) {
  const key = loginTicketKey(token);
  const raw = await redis.get(key);
  if (!raw) return false;

  let current: LoginTicket;
  try {
    current = JSON.parse(raw) as LoginTicket;
  } catch {
    return false;
  }

  const next: LoginTicket = {
    status: "confirmed",
    next: current.next,
    user,
  };

  await redis.set(key, JSON.stringify(next), "EX", LOGIN_TICKET_TTL_SECONDS);
  return true;
}
