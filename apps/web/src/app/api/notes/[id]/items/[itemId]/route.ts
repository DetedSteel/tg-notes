import { NextResponse } from "next/server";
import { and, eq, noteItems } from "@tg-notes/db";
import {
  ITEM_STATUS_DONE,
  ITEM_TITLE_MAX,
  mergeItemData,
  NOTE_CONTENT_MAX_CHARS,
  parseItemData,
  parseNoteContent,
  serializeNoteContent,
} from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { requireNoteAccess, touchNote } from "@/shared/lib/note-access";
import { toItemDto } from "@/shared/lib/note-dto";
import { itemDataSchema } from "@/shared/lib/item-schema";
import {
  notifyItemAssigned,
  notifyItemDone,
} from "@/shared/lib/note-notifications";

type Ctx = { params: Promise<{ id: string; itemId: string }> };

const updateSchema = z.object({
  title: z.string().max(ITEM_TITLE_MAX).optional(),
  status: z.string().max(50).optional(),
  parentId: z.string().uuid().nullable().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  dueAt: z.string().datetime().nullable().optional(),
  allDay: z.boolean().optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  body: z.unknown().optional(),
  data: itemDataSchema.optional(),
});

export async function PATCH(req: Request, ctx: Ctx) {
  const { id, itemId } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  const body = updateSchema.parse(await req.json());
  const database = db();

  const existing = await database.query.noteItems.findFirst({
    where: and(eq(noteItems.id, itemId), eq(noteItems.noteId, access.noteId)),
  });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let storedBody: string | null | undefined;
  if (body.body !== undefined) {
    if (body.body === null) {
      storedBody = null;
    } else {
      storedBody = serializeNoteContent(parseNoteContent(body.body));
      if (storedBody.length > NOTE_CONTENT_MAX_CHARS) {
        return NextResponse.json(
          { error: "Content too large" },
          { status: 400 },
        );
      }
    }
  }

  const statusChanged =
    body.status !== undefined && body.status !== existing.status;
  const becameDone = statusChanged && body.status === ITEM_STATUS_DONE;

  const [updated] = await database
    .update(noteItems)
    .set({
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.parentId !== undefined ? { parentId: body.parentId } : {}),
      ...(body.categoryId !== undefined
        ? { categoryId: body.categoryId }
        : {}),
      ...(body.dueAt !== undefined
        ? { dueAt: body.dueAt ? new Date(body.dueAt) : null }
        : {}),
      ...(body.allDay !== undefined ? { allDay: body.allDay } : {}),
      ...(body.assigneeId !== undefined
        ? { assigneeId: body.assigneeId }
        : {}),
      ...(storedBody !== undefined ? { body: storedBody } : {}),
      ...(body.data !== undefined
        ? { data: mergeItemData(parseItemData(existing.data), body.data) }
        : {}),
      ...(statusChanged
        ? { checkedAt: becameDone ? new Date() : null }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(noteItems.id, itemId))
    .returning();

  await touchNote(access.noteId);

  if (becameDone) {
    await notifyItemDone({
      noteId: access.noteId,
      noteTitle: access.title,
      actorId: access.userId,
      item: updated,
    });
  }

  if (
    body.assigneeId !== undefined &&
    body.assigneeId !== existing.assigneeId
  ) {
    await notifyItemAssigned({
      noteId: access.noteId,
      noteTitle: access.title,
      actorId: access.userId,
      kind: access.kind,
      item: updated,
    });
  }

  return NextResponse.json({ item: toItemDto(updated) });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id, itemId } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  await db()
    .delete(noteItems)
    .where(
      and(eq(noteItems.id, itemId), eq(noteItems.noteId, access.noteId)),
    );

  await touchNote(access.noteId);

  return NextResponse.json({ ok: true });
}
