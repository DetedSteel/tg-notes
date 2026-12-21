import "server-only";

import { db } from "@/shared/lib/db";
import { createSessionToken } from "@/shared/lib/session";
import { upsertTelegramUser } from "@/shared/lib/users";

export async function issueSession(telegramUser: {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}) {
  const record = await upsertTelegramUser(db(), telegramUser);
  const token = await createSessionToken({
    userId: record.id,
    telegramId: record.telegramId,
  });

  return {
    token,
    user: {
      id: record.id,
      telegramId: record.telegramId,
      firstName: record.firstName,
      lastName: record.lastName,
      username: record.username,
      photoUrl: record.photoUrl,
    },
  };
}
