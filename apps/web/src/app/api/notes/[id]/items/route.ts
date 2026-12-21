import { NextResponse } from "next/server";
import { and, asc, eq, isNull, noteItems } from "@tg-notes/db";
import {
  ITEM_TITLE_MAX,
  mergeItemData,
  NOTE_CONTENT_MAX_CHARS,
  positionBetween,
  serializeNoteContent,
  parseNoteContent,
} from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { requireNoteAccess, touchNote } from "@/shared/lib/note-access";
import { toItemDto } from "@/shared/lib/note-dto";
import { itemDataSchema } from "@/shared/lib/item-schema";
import { notifyItemAssigned } from "@/shared/lib/note-notifications";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "read");
  if (error) return error;

  const rows = await db().query.noteItems.findMany({
    where: eq(noteItems.noteId, access.noteId),
    orderBy: [asc(noteItems.position)],
  });

  return NextResponse.json({ items: rows.map(toItemDto) });
}

const createSchema = z.object({
  title: z.string().max(ITEM_TITLE_MAX).optional().default(""),
  parentId: z.string().uuid().nullable().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  status: z.string().max(50).optional(),
  dueAt: z.string().datetime().nullable().optional(),
  allDay: z.boolean().optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  body: z.unknown().optional(),
  data: itemDataSchema.optional(),
  /** Insert directly after this sibling instead of at the end. */
  afterId: z.string().uuid().nullable().optional(),
});

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  const body = createSchema.parse(await req.json().catch(() => ({})));
  const database = db();

  const parentId = body.parentId ?? null;
  const position = await nextPosition(
    access.noteId,
    parentId,
    body.afterId ?? null,
  );

  let storedBody: string | null = null;
  if (body.body !== undefined && body.body !== null) {
    storedBody = serializeNoteContent(parseNoteContent(body.body));
    if (storedBody.length > NOTE_CONTENT_MAX_CHARS) {
      return NextResponse.json({ error: "Content too large" }, { status: 400 });
    }
  }

  const [created] = await database
    .insert(noteItems)
    .values({
      noteId: access.noteId,
      parentId,
      categoryId: body.categoryId ?? null,
      position,
      title: body.title,
      body: storedBody,
      status: body.status ?? "open",
      dueAt: body.dueAt ? new Date(body.dueAt) : null,
      allDay: body.allDay ?? false,
      assigneeId: body.assigneeId ?? null,
      createdById: access.userId,
      data: mergeItemData({}, body.data ?? {}),
    })
    .returning();

  await touchNote(access.noteId);

  if (created.assigneeId) {
    await notifyItemAssigned({
      noteId: access.noteId,
      noteTitle: access.title,
      actorId: access.userId,
      kind: access.kind,
      item: created,
    });
  }

  return NextResponse.json({ item: toItemDto(created) });
}

/**
 * Fractional key for a new row: right after `afterId` when given, otherwise at the
 * end of its sibling list.
 */
async function nextPosition(
  noteId: string,
  parentId: string | null,
  afterId: string | null,
) {
  const database = db();
  const parentFilter = parentId
    ? eq(noteItems.parentId, parentId)
    : isNull(noteItems.parentId);

  const siblings = await database
    .select({ id: noteItems.id, position: noteItems.position })
    .from(noteItems)
    .where(and(eq(noteItems.noteId, noteId), parentFilter))
    .orderBy(asc(noteItems.position));

  if (afterId) {
    const index = siblings.findIndex((row) => row.id === afterId);
    if (index !== -1) {
      return positionBetween(
        siblings[index].position,
        siblings[index + 1]?.position ?? null,
      );
    }
  }

  return positionBetween(siblings.at(-1)?.position ?? null, null);
}
