import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { embeddedSessionHeader } from "@/shared/config/session";

export const SESSION_COOKIE = "tg_notes_session";
const EMBEDDED_SESSION_COOKIE = "tg_notes_embedded_session";
const SESSION_TTL = "7d";

export type SessionPayload = {
  userId: string;
  telegramId: string;
};

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET must be set (min 16 chars)");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(SESSION_TTL)
    .sign(getSecret());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.telegramId !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      telegramId: payload.telegramId,
    };
  } catch {
    return null;
  }
}

function isEmbeddedSession(requestHeaders: Headers) {
  // Requiring a custom header for embedded sessions also prevents cross-site
  // form requests from using a SameSite=None cookie.
  return requestHeaders.get(embeddedSessionHeader) === "1";
}

function sessionCookieName(embedded: boolean) {
  return embedded ? EMBEDDED_SESSION_COOKIE : SESSION_COOKIE;
}

export function sessionCookieOptions(
  maxAgeSeconds = 60 * 60 * 24 * 7,
  embedded = false,
  partitioned = embedded,
) {
  return {
    httpOnly: true,
    secure: embedded || process.env.NODE_ENV === "production",
    sameSite: embedded ? "none" as const : "lax" as const,
    partitioned,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  const embedded = isEmbeddedSession(await headers());
  jar.set(sessionCookieName(embedded), token, sessionCookieOptions(undefined, embedded));
}

function expiredEmbeddedCookie(partitioned: boolean) {
  return `${EMBEDDED_SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None${partitioned ? "; Partitioned" : ""}`;
}

export function clearSessionCookie(res: NextResponse, requestHeaders: Headers) {
  const embedded = isEmbeddedSession(requestHeaders);
  res.cookies.set(sessionCookieName(embedded), "", sessionCookieOptions(0, embedded));
  if (embedded) res.headers.append("Set-Cookie", expiredEmbeddedCookie(false));
  return res;
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const embedded = isEmbeddedSession(await headers());
  const token = jar.get(sessionCookieName(embedded))?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getSessionFromRequest(
  req: NextRequest,
): Promise<SessionPayload | null> {
  const token = req.cookies.get(sessionCookieName(isEmbeddedSession(req.headers)))?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function applySessionCookie(
  res: NextResponse,
  token: string,
  requestHeaders: Headers,
  unpartitioned = false,
) {
  const embedded = isEmbeddedSession(requestHeaders);
  const partitioned = embedded && !unpartitioned;
  res.cookies.set(sessionCookieName(embedded), token, sessionCookieOptions(undefined, embedded, partitioned));
  if (embedded) {
    // Both variants have the same cookie name. Expire the other variant first
    // so browsers ignoring Partitioned still retain the newly issued cookie.
    const activeCookie = res.headers.get("Set-Cookie");
    if (activeCookie) {
      res.headers.set("Set-Cookie", expiredEmbeddedCookie(!partitioned));
      res.headers.append("Set-Cookie", activeCookie);
    }
  }
  return res;
}
