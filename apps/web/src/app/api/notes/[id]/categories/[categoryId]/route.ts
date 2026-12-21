import { NextResponse } from "next/server";
import { and, eq, noteCategories } from "@tg-notes/db";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { requireNoteAccess } from "@/shared/lib/note-access";
import { toCategoryDto } from "@/shared/lib/note-dto";

type Ctx = { params: Promise<{ id: string; categoryId: string }> };

const updateSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  kind: z.enum(["expense", "income"]).optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
  icon: z.string().max(32).nullable().optional(),
  archived: z.boolean().optional(),
});

export async function PATCH(req: Request, ctx: Ctx) {
  const { id, categoryId } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  const body = updateSchema.parse(await req.json());

  const [updated] = await db()
    .update(noteCategories)
    .set({
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.kind !== undefined ? { kind: body.kind } : {}),
      ...(body.color !== undefined ? { color: body.color } : {}),
      ...(body.icon !== undefined ? { icon: body.icon } : {}),
      ...(body.archived !== undefined
        ? { archivedAt: body.archived ? new Date() : null }
        : {}),
    })
    .where(
      and(
        eq(noteCategories.id, categoryId),
        eq(noteCategories.noteId, access.noteId),
      ),
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ category: toCategoryDto(updated) });
}

/**
 * Deleting a category leaves its records in place with a null category, so the
 * period totals never change behind the user's back.
 */
export async function DELETE(_req: Request, ctx: Ctx) {
  const { id, categoryId } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  await db()
    .delete(noteCategories)
    .where(
      and(
        eq(noteCategories.id, categoryId),
        eq(noteCategories.noteId, access.noteId),
      ),
    );

  return NextResponse.json({ ok: true });
}
