import "server-only";

import { and, eq, inArray, noteItems, noteReminderItems } from "@tg-notes/db";
import { db } from "@/shared/lib/db";

export async function resolveNoteItemIds(
  noteId: string,
  requested: string[] | undefined,
): Promise<string[]> {
  const unique = [...new Set(requested ?? [])];
  if (!unique.length) return [];
  const rows = await db()
    .select({ id: noteItems.id })
    .from(noteItems)
    .where(and(eq(noteItems.noteId, noteId), inArray(noteItems.id, unique)));
  return rows.map((row) => row.id);
}

/** Keeps the junction in sync and returns only ids that actually belong to the note. */
export async function replaceReminderItems(
  reminderId: string,
  noteId: string,
  requested: string[] | undefined,
): Promise<string[]> {
  const itemIds = await resolveNoteItemIds(noteId, requested);

  await db()
    .delete(noteReminderItems)
    .where(eq(noteReminderItems.reminderId, reminderId));

  if (itemIds.length) {
    await db()
      .insert(noteReminderItems)
      .values(itemIds.map((itemId) => ({ reminderId, itemId })));
  }

  return itemIds;
}

export async function loadReminderItemIds(reminderId: string): Promise<string[]> {
  const rows = await db()
    .select({ itemId: noteReminderItems.itemId })
    .from(noteReminderItems)
    .where(eq(noteReminderItems.reminderId, reminderId));
  return rows.map((row) => row.itemId);
}

export async function earliestDueAt(itemIds: string[]): Promise<Date | null> {
  if (!itemIds.length) return null;
  const rows = await db()
    .select({ dueAt: noteItems.dueAt })
    .from(noteItems)
    .where(inArray(noteItems.id, itemIds));
  const dates = rows
    .map((row) => row.dueAt)
    .filter((value): value is Date => value instanceof Date);
  if (!dates.length) return null;
  return dates.reduce((earliest, due) =>
    due.getTime() < earliest.getTime() ? due : earliest,
  );
}
