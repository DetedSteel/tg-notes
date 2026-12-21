import "server-only";

import {
  and,
  eq,
  notInArray,
  noteMembers,
  noteTaskReminders,
  users,
} from "@tg-notes/db";
import {
  extractPlainText,
  extractTasks,
  templateOf,
  type NoteDoc,
  type NoteKind,
} from "@tg-notes/shared";
import { db } from "@/shared/lib/db";
import { enqueueNotification } from "@/shared/lib/queue";
import { displayName } from "@/shared/lib/users";

/** Tells the assignee that somebody else ticked their item off. */
export async function notifyItemDone(opts: {
  noteId: string;
  noteTitle: string;
  actorId: string;
  item: { id: string; title: string; assigneeId: string | null };
}) {
  const assigneeId = opts.item.assigneeId;
  if (!assigneeId || assigneeId === opts.actorId) return;

  const [actor, assignee] = await Promise.all([
    db().query.users.findFirst({ where: eq(users.id, opts.actorId) }),
    db().query.users.findFirst({ where: eq(users.id, assigneeId) }),
  ]);
  if (!actor || !assignee) return;

  await enqueueNotification({
    type: "note.item.done",
    noteId: opts.noteId,
    noteTitle: opts.noteTitle,
    actorId: actor.id,
    actorName: displayName(actor),
    targetTelegramIds: [assignee.telegramId],
    taskText: opts.item.title || undefined,
    itemId: opts.item.id,
    todos: opts.item.title
      ? [{ id: opts.item.id, title: opts.item.title, source: "item" }]
      : undefined,
  });
}

/** Tells a member they were put on the hook for an item. */
export async function notifyItemAssigned(opts: {
  noteId: string;
  noteTitle: string;
  actorId: string;
  kind: NoteKind;
  item: { id: string; title: string; assigneeId: string | null };
}) {
  const assigneeId = opts.item.assigneeId;
  if (!assigneeId || assigneeId === opts.actorId) return;

  const [actor, assignee] = await Promise.all([
    db().query.users.findFirst({ where: eq(users.id, opts.actorId) }),
    db().query.users.findFirst({ where: eq(users.id, assigneeId) }),
  ]);
  if (!actor || !assignee) return;

  await enqueueNotification({
    type: "note.item.remind",
    noteId: opts.noteId,
    noteTitle: opts.noteTitle,
    actorId: actor.id,
    actorName: displayName(actor),
    targetTelegramIds: [assignee.telegramId],
    taskText: opts.item.title || undefined,
    itemId: opts.item.id,
    todos: [
      {
        id: opts.item.id,
        title: opts.item.title || "…",
        source: "item",
        completable: templateOf(opts.kind).items.checkbox,
      },
    ],
  });
}

export async function notifyNoteSave(opts: {
  noteId: string;
  noteTitle: string;
  actorId: string;
  previousContent: NoteDoc;
  nextContent: NoteDoc;
  notifyMembers: boolean;
}) {
  const actor = await db().query.users.findFirst({
    where: eq(users.id, opts.actorId),
  });
  if (!actor) return;

  const actorName = displayName(actor);
  await notifyTaskCompletions({
    noteId: opts.noteId,
    noteTitle: opts.noteTitle,
    actorId: actor.id,
    actorName,
    previousContent: opts.previousContent,
    nextContent: opts.nextContent,
  });

  const others = await db().query.noteMembers.findMany({
    where: eq(noteMembers.noteId, opts.noteId),
    with: { user: true },
  });

  const mentionTargets: string[] = [];
  const plain = extractPlainText(opts.nextContent);
  const matches = plain.matchAll(/@([a-zA-Z0-9_]{5,32})/g);
  const usernames = [...new Set([...matches].map((m) => m[1].toLowerCase()))];
  for (const uname of usernames) {
    const member = others.find(
      (m) => m.user.username?.toLowerCase() === uname,
    );
    if (member && member.userId !== opts.actorId) {
      mentionTargets.push(member.user.telegramId);
    }
  }

  if (mentionTargets.length) {
    await enqueueNotification({
      type: "note.mention",
      noteId: opts.noteId,
      noteTitle: opts.noteTitle,
      actorId: actor.id,
      actorName,
      targetTelegramIds: mentionTargets,
      mentionSnippet: plain.slice(0, 200),
    });
  }

  if (!opts.notifyMembers) return;

  const updateTargets = others
    .filter((m) => m.userId !== opts.actorId)
    .map((m) => m.user.telegramId)
    .filter((id) => !mentionTargets.includes(id));

  if (updateTargets.length) {
    await enqueueNotification({
      type: "note.updated",
      noteId: opts.noteId,
      noteTitle: opts.noteTitle,
      actorId: actor.id,
      actorName,
      targetTelegramIds: updateTargets,
    });
  }
}

export async function notifyTaskCompletions(opts: {
  noteId: string;
  noteTitle: string;
  actorId: string;
  actorName: string;
  previousContent: NoteDoc;
  nextContent: NoteDoc;
}) {
  const previous = new Map(
    extractTasks(opts.previousContent).map((task) => [task.id, task]),
  );
  const nextTasks = extractTasks(opts.nextContent);
  const reminders = await db().query.noteTaskReminders.findMany({
    where: eq(noteTaskReminders.noteId, opts.noteId),
    with: { remindedBy: true },
  });

  for (const task of nextTasks) {
    const was = previous.get(task.id);
    if (task.checked && (!was || !was.checked)) {
      const due = reminders.filter(
        (row) =>
          row.taskId === task.id &&
          !row.completedNotifiedAt &&
          row.remindedById !== opts.actorId,
      );
      const telegramIds = [
        ...new Set(due.map((row) => row.remindedBy.telegramId)),
      ];
      if (telegramIds.length) {
        await enqueueNotification({
          type: "note.task.done",
          noteId: opts.noteId,
          noteTitle: opts.noteTitle,
          actorId: opts.actorId,
          actorName: opts.actorName,
          targetTelegramIds: telegramIds,
          taskText: task.text || undefined,
        });
        await db()
          .update(noteTaskReminders)
          .set({ completedNotifiedAt: new Date() })
          .where(
            and(
              eq(noteTaskReminders.noteId, opts.noteId),
              eq(noteTaskReminders.taskId, task.id),
            ),
          );
      }
    }

    if (!task.checked && was?.checked) {
      await db()
        .update(noteTaskReminders)
        .set({ completedNotifiedAt: null })
        .where(
          and(
            eq(noteTaskReminders.noteId, opts.noteId),
            eq(noteTaskReminders.taskId, task.id),
          ),
        );
    }
  }
}

export async function pruneTaskReminders(noteId: string, content: NoteDoc) {
  const taskIds = extractTasks(content).map((task) => task.id);
  if (!taskIds.length) {
    await db()
      .delete(noteTaskReminders)
      .where(eq(noteTaskReminders.noteId, noteId));
    return;
  }

  await db()
    .delete(noteTaskReminders)
    .where(
      and(
        eq(noteTaskReminders.noteId, noteId),
        notInArray(noteTaskReminders.taskId, taskIds),
      ),
    );
}
