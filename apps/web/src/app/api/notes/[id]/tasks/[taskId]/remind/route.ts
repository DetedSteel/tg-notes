import { NextResponse } from "next/server";
import {
  and,
  eq,
  notes,
  noteMembers,
  noteTaskReminders,
  users,
} from "@tg-notes/db";
import {
  canWrite,
  extractTasks,
  isNoteDoc,
  parseNoteContent,
  serializeNoteContent,
  withTaskIds,
  NOTE_CONTENT_MAX_CHARS,
  NOTIFICATION_TODO_LIMIT,
} from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { getSessionFromCookies } from "@/shared/lib/session";
import { displayName, getMembership } from "@/shared/lib/users";
import { enqueueNotification } from "@/shared/lib/queue";
import { toReminderDto } from "@/shared/lib/note-dto";

type Ctx = { params: Promise<{ id: string; taskId: string }> };

const remindSchema = z.object({
  assigneeId: z.string().uuid(),
  content: z.unknown().optional(),
  /** Extra TipTap tasks to include in the same push. The URL task is always in. */
  taskIds: z.array(z.string().min(1)).max(20).optional(),
});

export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, taskId } = await ctx.params;
  const membership = await getMembership(db(), id, session.userId);
  if (!canWrite(membership?.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = remindSchema.parse(await req.json());
  if (body.assigneeId === session.userId) {
    return NextResponse.json(
      { error: "Cannot remind yourself" },
      { status: 400 },
    );
  }

  const note = await db().query.notes.findFirst({
    where: eq(notes.id, id),
  });
  if (!note) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let content = parseNoteContent(note.content);
  if (body.content !== undefined) {
    content = withTaskIds(
      isNoteDoc(body.content) ? body.content : parseNoteContent(body.content),
    );
    const stored = serializeNoteContent(content);
    if (stored.length > NOTE_CONTENT_MAX_CHARS) {
      return NextResponse.json({ error: "Content too large" }, { status: 400 });
    }
    await db()
      .update(notes)
      .set({ content: stored, updatedAt: new Date() })
      .where(eq(notes.id, id));
  }

  const extracted = extractTasks(content);
  const wanted = new Set([taskId, ...(body.taskIds ?? [])]);
  const tasks = extracted.filter((item) => wanted.has(item.id));
  if (!tasks.some((item) => item.id === taskId)) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const assigneeMembership = await db().query.noteMembers.findFirst({
    where: and(
      eq(noteMembers.noteId, id),
      eq(noteMembers.userId, body.assigneeId),
    ),
    with: { user: true },
  });
  if (!assigneeMembership) {
    return NextResponse.json({ error: "Assignee is not a member" }, { status: 400 });
  }

  const actor = await db().query.users.findFirst({
    where: eq(users.id, session.userId),
  });
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let primary = null;
  for (const task of tasks) {
    const [reminder] = await db()
      .insert(noteTaskReminders)
      .values({
        noteId: id,
        taskId: task.id,
        assigneeId: body.assigneeId,
        remindedById: session.userId,
        completedNotifiedAt: task.checked ? new Date() : null,
      })
      .onConflictDoUpdate({
        target: [
          noteTaskReminders.noteId,
          noteTaskReminders.taskId,
          noteTaskReminders.assigneeId,
        ],
        set: {
          remindedById: session.userId,
          completedNotifiedAt: task.checked ? new Date() : null,
        },
      })
      .returning();
    if (task.id === taskId) primary = reminder;
  }

  const open = tasks.filter((task) => !task.checked).slice(0, NOTIFICATION_TODO_LIMIT);
  const listed = open.length ? open : tasks.slice(0, NOTIFICATION_TODO_LIMIT);

  await enqueueNotification({
    type: "note.task.remind",
    noteId: id,
    noteTitle: note.title,
    actorId: actor.id,
    actorName: displayName(actor),
    targetTelegramIds: [assigneeMembership.user.telegramId],
    taskText: listed[0]?.text || undefined,
    taskId: listed[0]?.id,
    todos: listed.map((task) => ({
      id: task.id,
      title: task.text || "…",
      source: "task" as const,
      completable: !task.checked,
    })),
  });

  return NextResponse.json({
    reminder: primary ? toReminderDto(primary) : null,
  });
}
