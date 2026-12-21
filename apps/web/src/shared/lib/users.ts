import "server-only";

import { eq, and } from "@tg-notes/db";
import { noteMembers, users, type Db } from "@tg-notes/db";
import { safeTimezone, type MemberRole } from "@tg-notes/shared";
import { toUserFields } from "@/shared/lib/telegram-auth";

export async function upsertTelegramUser(
  database: Db,
  telegramUser: {
    id: number;
    first_name: string;
    last_name?: string;
    username?: string;
    photo_url?: string;
  },
) {
  const fields = toUserFields(telegramUser);
  const existing = await database.query.users.findFirst({
    where: eq(users.telegramId, fields.telegramId),
  });

  if (existing) {
    const [updated] = await database
      .update(users)
      .set({
        firstName: fields.firstName,
        lastName: fields.lastName,
        username: fields.username,
        photoUrl: fields.photoUrl,
        updatedAt: new Date(),
      })
      .where(eq(users.id, existing.id))
      .returning();
    return updated;
  }

  const [created] = await database.insert(users).values(fields).returning();
  return created;
}

export async function getMembership(
  database: Db,
  noteId: string,
  userId: string,
) {
  return database.query.noteMembers.findFirst({
    where: and(
      eq(noteMembers.noteId, noteId),
      eq(noteMembers.userId, userId),
    ),
  });
}

/**
 * Persists the timezone the browser reported, so the scheduler can turn "every day
 * at 9:00" into an instant. Cheap enough to call on any authenticated request.
 */
export async function rememberTimezone(
  database: Db,
  userId: string,
  header: string | null,
  current: string | null,
) {
  if (!header || header === current) return;
  const zone = safeTimezone(header);
  if (zone === "UTC" && header !== "UTC") return;

  await database
    .update(users)
    .set({ timezone: zone })
    .where(eq(users.id, userId));
}

export function displayName(user: {
  firstName: string;
  lastName: string | null;
  username: string | null;
}) {
  const full = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return full || user.username || "User";
}

export type { MemberRole };
