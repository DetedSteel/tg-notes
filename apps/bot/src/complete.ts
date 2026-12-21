import {
  and,
  eq,
  getDb,
  noteItems,
  noteMembers,
  notes,
  noteTaskReminders,
  users,
} from "@tg-notes/db";
import {
  canWrite,
  extractTasks,
  ITEM_STATUS_DONE,
  parseNoteContent,
  serializeNoteContent,
  withTasksChecked,
} from "@tg-notes/shared";
import type { Queue } from "bullmq";
import type { NotificationJobPayload } from "@tg-notes/shared";

export type CompleteResult =
  | { ok: true; already: boolean; title: string }
  | { ok: false; reason: "auth" | "forbidden" | "missing" | "unavailable" };

type Actor = {
  id: string;
  firstName: string;
  lastName: string | null;
  username: string | null;
};

function displayName(user: Actor) {
  const full = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return full || (user.username ? `@${user.username}` : "Кто-то");
}

export async function completeTodo(
  telegramUserId: number,
  source: "item" | "task",
  ids: { itemId?: string; noteId?: string; taskId?: string },
  queue: Queue<NotificationJobPayload>,
): Promise<CompleteResult> {
  if (!process.env.DATABASE_URL) return { ok: false, reason: "unavailable" };

  const db = getDb();
  const actor = await db.query.users.findFirst({
    where: eq(users.telegramId, String(telegramUserId)),
  });
  if (!actor) return { ok: false, reason: "auth" };

  if (source === "item" && ids.itemId) {
    return completeItem(db, actor, ids.itemId, queue);
  }
  if (source === "task" && ids.noteId && ids.taskId) {
    return completeTask(db, actor, ids.noteId, ids.taskId, queue);
  }
  return { ok: false, reason: "missing" };
}

async function membership(
  db: ReturnType<typeof getDb>,
  noteId: string,
  userId: string,
) {
  return db.query.noteMembers.findFirst({
    where: and(eq(noteMembers.noteId, noteId), eq(noteMembers.userId, userId)),
  });
}

async function completeItem(
  db: ReturnType<typeof getDb>,
  actor: Actor,
  itemId: string,
  queue: Queue<NotificationJobPayload>,
): Promise<CompleteResult> {
  const item = await db.query.noteItems.findFirst({
    where: eq(noteItems.id, itemId),
  });
  if (!item) return { ok: false, reason: "missing" };

  const member = await membership(db, item.noteId, actor.id);
  if (!canWrite(member?.role)) {
    return { ok: false, reason: "forbidden" };
  }

  if (item.status === ITEM_STATUS_DONE) {
    return { ok: true, already: true, title: item.title };
  }

  await db
    .update(noteItems)
    .set({
      status: ITEM_STATUS_DONE,
      checkedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(noteItems.id, itemId));

  if (item.assigneeId && item.assigneeId !== actor.id) {
    const assignee = await db.query.users.findFirst({
      where: eq(users.id, item.assigneeId),
    });
    const note = await db.query.notes.findFirst({
      where: eq(notes.id, item.noteId),
    });
    if (assignee && note) {
      await queue.add("note.item.done", {
        type: "note.item.done",
        noteId: note.id,
        noteTitle: note.title,
        actorId: actor.id,
        actorName: displayName(actor),
        targetTelegramIds: [assignee.telegramId],
        taskText: item.title || undefined,
        itemId: item.id,
      });
    }
  }

  return { ok: true, already: false, title: item.title };
}

async function completeTask(
  db: ReturnType<typeof getDb>,
  actor: Actor,
  noteId: string,
  taskId: string,
  queue: Queue<NotificationJobPayload>,
): Promise<CompleteResult> {
  const note = await db.query.notes.findFirst({
    where: eq(notes.id, noteId),
  });
  if (!note) return { ok: false, reason: "missing" };

  const member = await membership(db, noteId, actor.id);
  if (!canWrite(member?.role)) {
    return { ok: false, reason: "forbidden" };
  }

  const previous = parseNoteContent(note.content);
  const was = extractTasks(previous).find((task) => task.id === taskId);
  if (!was) return { ok: false, reason: "missing" };
  if (was.checked) {
    return { ok: true, already: true, title: was.text };
  }

  const next = withTasksChecked(previous, [taskId], true);
  await db
    .update(notes)
    .set({ content: serializeNoteContent(next), updatedAt: new Date() })
    .where(eq(notes.id, noteId));

  const reminders = await db.query.noteTaskReminders.findMany({
    where: and(
      eq(noteTaskReminders.noteId, noteId),
      eq(noteTaskReminders.taskId, taskId),
    ),
    with: { remindedBy: true },
  });

  const due = reminders.filter(
    (row) => !row.completedNotifiedAt && row.remindedById !== actor.id,
  );
  const telegramIds = [...new Set(due.map((row) => row.remindedBy.telegramId))];

  if (telegramIds.length) {
    await queue.add("note.task.done", {
      type: "note.task.done",
      noteId,
      noteTitle: note.title,
      actorId: actor.id,
      actorName: displayName(actor),
      targetTelegramIds: telegramIds,
      taskText: was.text || undefined,
      taskId,
    });
  }

  if (due.length) {
    await db
      .update(noteTaskReminders)
      .set({ completedNotifiedAt: new Date() })
      .where(
        and(
          eq(noteTaskReminders.noteId, noteId),
          eq(noteTaskReminders.taskId, taskId),
        ),
      );
  }

  return { ok: true, already: false, title: was.text };
}
