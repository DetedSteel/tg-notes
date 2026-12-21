import "server-only";

import { createHmac, createHash, timingSafeEqual } from "node:crypto";

const AUTH_MAX_AGE_SECONDS = 60 * 60 * 24; // 24h

function getBotToken() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  return token;
}

function safeEqualHex(a: string, b: string) {
  try {
    const ba = Buffer.from(a, "hex");
    const bb = Buffer.from(b, "hex");
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

export type TelegramWebAppUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
};

/** Validate Telegram Mini App initData (WebApp). */
export function validateWebAppInitData(initData: string): {
  user: TelegramWebAppUser;
  authDate: number;
} {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) throw new Error("Missing hash");

  const entries: string[] = [];
  params.forEach((value, key) => {
    if (key !== "hash") entries.push(`${key}=${value}`);
  });
  entries.sort();
  const dataCheckString = entries.join("\n");

  const secretKey = createHmac("sha256", "WebAppData")
    .update(getBotToken())
    .digest();
  const calculated = createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  if (!safeEqualHex(calculated, hash)) {
    throw new Error("Invalid initData signature");
  }

  const authDate = Number(params.get("auth_date") ?? 0);
  if (!authDate || Date.now() / 1000 - authDate > AUTH_MAX_AGE_SECONDS) {
    throw new Error("initData expired");
  }

  const userRaw = params.get("user");
  if (!userRaw) throw new Error("Missing user in initData");
  const user = JSON.parse(userRaw) as TelegramWebAppUser;
  if (!user?.id) throw new Error("Invalid user payload");

  return { user, authDate };
}

export type TelegramWidgetPayload = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
};

/** Validate Telegram Login Widget callback data. */
export function validateLoginWidget(
  data: TelegramWidgetPayload,
): TelegramWidgetPayload {
  const { hash, ...rest } = data;
  if (!hash) throw new Error("Missing hash");

  const checkString = Object.keys(rest)
    .sort()
    .map((key) => {
      const value = rest[key as keyof typeof rest];
      return value === undefined || value === null ? null : `${key}=${value}`;
    })
    .filter(Boolean)
    .join("\n");

  const secretKey = createHash("sha256").update(getBotToken()).digest();
  const calculated = createHmac("sha256", secretKey)
    .update(checkString)
    .digest("hex");

  if (!safeEqualHex(calculated, hash)) {
    throw new Error("Invalid widget signature");
  }

  if (
    !data.auth_date ||
    Date.now() / 1000 - data.auth_date > AUTH_MAX_AGE_SECONDS
  ) {
    throw new Error("Widget auth expired");
  }

  return data;
}

export function toUserFields(user: {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}) {
  return {
    telegramId: String(user.id),
    firstName: user.first_name,
    lastName: user.last_name ?? null,
    username: user.username ?? null,
    photoUrl: user.photo_url ?? null,
  };
}
