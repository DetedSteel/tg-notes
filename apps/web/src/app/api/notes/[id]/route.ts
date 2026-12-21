import { NextResponse } from "next/server";
import { eq, notes, noteMembers, noteTaskReminders } from "@tg-notes/db";
import {
  NOTE_CONTENT_MAX_CHARS,
  canRead,
  canWrite,
  canManage,
  isNoteDoc,
  parseNoteContent,
  parseNoteSettings,
  serializeNoteContent,
  withTaskIds,
} from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { getSessionFromCookies } from "@/shared/lib/session";
import { getMembership } from "@/shared/lib/users";
import { toNoteDetailDto } from "@/shared/lib/note-dto";
import {
  notifyNoteSave,
  pruneTaskReminders,
} from "@/shared/lib/note-notifications";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;
  const membership = await getMembership(db(), id, session.userId);
  if (!canRead(membership?.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const note = await db().query.notes.findFirst({
    where: eq(notes.id, id),
    with: {
      members: { with: { user: true } },
      taskReminders: true,
    },
  });

  if (!note) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    note: toNoteDetailDto(
      note,
      membership!.role,
      note.members,
      note.taskReminders,
    ),
  });
}

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  content: z.unknown().optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
  notify: z.boolean().optional().default(false),
});

export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;
  const membership = await getMembership(db(), id, session.userId);
  if (!canWrite(membership?.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = updateSchema.parse(await req.json());
  const existing = await db().query.notes.findFirst({
    where: eq(notes.id, id),
  });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const previousContent = parseNoteContent(existing.content);
  let nextContent = previousContent;
  let storedContent: string | undefined;

  if (body.content !== undefined) {
    nextContent = withTaskIds(
      isNoteDoc(body.content)
        ? body.content
        : parseNoteContent(body.content),
    );
    storedContent = serializeNoteContent(nextContent);
    if (storedContent.length > NOTE_CONTENT_MAX_CHARS) {
      return NextResponse.json({ error: "Content too large" }, { status: 400 });
    }
  }

  const [updated] = await db()
    .update(notes)
    .set({
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(storedContent !== undefined ? { content: storedContent } : {}),
      ...(body.settings !== undefined
        ? {
            settings: {
              ...parseNoteSettings(existing.settings),
              ...parseNoteSettings(body.settings),
            },
          }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(notes.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (storedContent !== undefined) {
    await pruneTaskReminders(id, nextContent);
  }

  await notifyNoteSave({
    noteId: id,
    noteTitle: updated.title,
    actorId: session.userId,
    previousContent,
    nextContent,
    notifyMembers: body.notify,
  });

  const [members, reminders] = await Promise.all([
    db().query.noteMembers.findMany({
      where: eq(noteMembers.noteId, id),
      with: { user: true },
    }),
    db().query.noteTaskReminders.findMany({
      where: eq(noteTaskReminders.noteId, id),
    }),
  ]);

  return NextResponse.json({
    note: toNoteDetailDto(updated, membership!.role, members, reminders),
  });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;
  const membership = await getMembership(db(), id, session.userId);
  if (!canManage(membership?.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db().delete(notes).where(eq(notes.id, id));
  return NextResponse.json({ ok: true });
}
