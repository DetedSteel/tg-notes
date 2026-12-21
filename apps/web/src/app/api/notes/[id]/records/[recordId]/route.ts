import { NextResponse } from "next/server";
import { and, eq, noteRecords } from "@tg-notes/db";
import { isCategoryKind, recordKind, signedAmount } from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { requireNoteAccess, touchNote } from "@/shared/lib/note-access";
import { toRecordDto } from "@/shared/lib/note-dto";
import { parseUuid } from "@/shared/lib/uuid";

type Ctx = { params: Promise<{ id: string; recordId: string }> };

const updateSchema = z.object({
  amount: z.number().finite().min(-1_000_000_000).max(1_000_000_000).optional(),
  kind: z.enum(["expense", "income"]).optional(),
  occurredAt: z.string().datetime().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  accountId: z.string().uuid().nullable().optional(),
  comment: z.string().max(500).nullable().optional(),
});

export async function GET(_req: Request, ctx: Ctx) {
  const { id, recordId } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "read");
  if (error) return error;

  const row = await loadRecord(access.noteId, recordId);
  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ record: toRecordDto(row) });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id, recordId } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  const current = await loadRecord(access.noteId, recordId);
  if (!current) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = updateSchema.parse(await req.json());
  let amount: string | undefined;
  if (body.amount !== undefined || body.kind !== undefined) {
    const kind = isCategoryKind(body.kind)
      ? body.kind
      : recordKind(Number(current.amount));
    const magnitude =
      body.amount !== undefined
        ? Math.abs(body.amount)
        : Math.abs(Number(current.amount));
    amount = signedAmount(magnitude, kind).toFixed(4);
  }

  const [updated] = await db()
    .update(noteRecords)
    .set({
      ...(amount !== undefined ? { amount } : {}),
      ...(body.occurredAt !== undefined
        ? { occurredAt: new Date(body.occurredAt) }
        : {}),
      ...(body.categoryId !== undefined
        ? { categoryId: body.categoryId }
        : {}),
      ...(body.accountId !== undefined ? { accountId: body.accountId } : {}),
      ...(body.comment !== undefined ? { comment: body.comment } : {}),
    })
    .where(
      and(
        eq(noteRecords.id, current.id),
        eq(noteRecords.noteId, access.noteId),
      ),
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await touchNote(access.noteId);

  return NextResponse.json({ record: toRecordDto(updated) });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id, recordId } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  await db()
    .delete(noteRecords)
    .where(
      and(
        eq(noteRecords.id, recordId),
        eq(noteRecords.noteId, access.noteId),
      ),
    );

  await touchNote(access.noteId);

  return NextResponse.json({ ok: true });
}

async function loadRecord(noteId: string, recordId: string) {
  const id = parseUuid(recordId);
  if (!id) return null;

  const [row] = await db()
    .select()
    .from(noteRecords)
    .where(and(eq(noteRecords.id, id), eq(noteRecords.noteId, noteId)))
    .limit(1);

  return row ?? null;
}
