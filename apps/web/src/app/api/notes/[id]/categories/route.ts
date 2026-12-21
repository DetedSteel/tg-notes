import { NextResponse } from "next/server";
import { and, asc, eq, isNull, noteCategories } from "@tg-notes/db";
import { isCategoryKind, positionBetween } from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { requireNoteAccess } from "@/shared/lib/note-access";
import { toCategoryDto } from "@/shared/lib/note-dto";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "read");
  if (error) return error;

  const includeArchived =
    new URL(req.url).searchParams.get("archived") === "true";

  const rows = await db()
    .select()
    .from(noteCategories)
    .where(
      includeArchived
        ? eq(noteCategories.noteId, access.noteId)
        : and(
            eq(noteCategories.noteId, access.noteId),
            isNull(noteCategories.archivedAt),
          ),
    )
    .orderBy(asc(noteCategories.position));

  return NextResponse.json({ categories: rows.map(toCategoryDto) });
}

const createSchema = z.object({
  name: z.string().min(1).max(80),
  kind: z.enum(["expense", "income"]).optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
  icon: z.string().max(32).nullable().optional(),
});

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  const body = createSchema.parse(await req.json());
  const database = db();

  const existing = await database
    .select({ position: noteCategories.position })
    .from(noteCategories)
    .where(eq(noteCategories.noteId, access.noteId))
    .orderBy(asc(noteCategories.position));

  const [created] = await database
    .insert(noteCategories)
    .values({
      noteId: access.noteId,
      name: body.name,
      kind: isCategoryKind(body.kind) ? body.kind : "expense",
      color: body.color ?? null,
      icon: body.icon ?? null,
      position: positionBetween(existing.at(-1)?.position ?? null, null),
    })
    .returning();

  return NextResponse.json({ category: toCategoryDto(created) });
}
