import { NextResponse } from "next/server";
import { and, asc, eq, isNull, noteItems } from "@tg-notes/db";
import { positionBetween } from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { requireNoteAccess, touchNote } from "@/shared/lib/note-access";
import { toItemDto } from "@/shared/lib/note-dto";

type Ctx = { params: Promise<{ id: string }> };

const reorderSchema = z.object({
  itemId: z.string().uuid(),
  parentId: z.string().uuid().nullable().optional(),
  /** Move directly after this sibling; null means "to the top". */
  afterId: z.string().uuid().nullable(),
});

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  const body = reorderSchema.parse(await req.json());
  const database = db();

  const item = await database.query.noteItems.findFirst({
    where: and(
      eq(noteItems.id, body.itemId),
      eq(noteItems.noteId, access.noteId),
    ),
  });
  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const parentId =
    body.parentId !== undefined ? body.parentId : item.parentId;

  if (parentId === item.id) {
    return NextResponse.json(
      { error: "An item cannot be its own parent" },
      { status: 400 },
    );
  }

  const siblings = await database
    .select({ id: noteItems.id, position: noteItems.position })
    .from(noteItems)
    .where(
      and(
        eq(noteItems.noteId, access.noteId),
        parentId ? eq(noteItems.parentId, parentId) : isNull(noteItems.parentId),
      ),
    )
    .orderBy(asc(noteItems.position));

  const others = siblings.filter((row) => row.id !== item.id);
  const index = body.afterId
    ? others.findIndex((row) => row.id === body.afterId)
    : -1;

  if (body.afterId && index === -1) {
    return NextResponse.json({ error: "Anchor not found" }, { status: 400 });
  }

  const position = positionBetween(
    index === -1 ? null : others[index].position,
    others[index + 1]?.position ?? null,
  );

  const [updated] = await database
    .update(noteItems)
    .set({ position, parentId, updatedAt: new Date() })
    .where(eq(noteItems.id, item.id))
    .returning();

  await touchNote(access.noteId);

  return NextResponse.json({ item: toItemDto(updated) });
}
