import { eq, getDb, users } from "@tg-notes/db";

export async function upsertBotUser(from: {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
}) {
  if (!process.env.DATABASE_URL) return;

  const database = getDb();
  const telegramId = String(from.id);
  const existing = await database.query.users.findFirst({
    where: eq(users.telegramId, telegramId),
  });

  if (existing) {
    await database
      .update(users)
      .set({
        firstName: from.first_name,
        lastName: from.last_name ?? null,
        username: from.username ?? null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, existing.id));
    return;
  }

  await database.insert(users).values({
    telegramId,
    firstName: from.first_name,
    lastName: from.last_name ?? null,
    username: from.username ?? null,
  });
}
