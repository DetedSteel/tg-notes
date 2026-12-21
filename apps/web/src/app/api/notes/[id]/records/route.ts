import { NextResponse } from "next/server";
import {
  and,
  asc,
  desc,
  eq,
  gt,
  gte,
  lt,
  noteCategories,
  noteRecords,
} from "@tg-notes/db";
import { isCategoryKind, signedAmount } from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { accrueNoteInterest } from "@/shared/lib/accrue-interest";
import { requireNoteAccess, touchNote } from "@/shared/lib/note-access";
import { toRecordDto } from "@/shared/lib/note-dto";
import { parseUuid } from "@/shared/lib/uuid";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "read");
  if (error) return error;

  await accrueNoteInterest(db(), access.noteId);

  const params = new URL(req.url).searchParams;
  const from = parseDate(params.get("from"));
  const to = parseDate(params.get("to"));
  const itemId = parseUuid(params.get("itemId"));
  const accountId = parseUuid(params.get("accountId"));
  const createdById = parseUuid(params.get("createdById"));
  const kindParam = params.get("kind");
  const kind = isCategoryKind(kindParam) ? kindParam : null;
  const limit = Math.min(1000, Number(params.get("limit")) || 200);

  const rows = await db()
    .select()
    .from(noteRecords)
    .where(
      and(
        eq(noteRecords.noteId, access.noteId),
        ...(from ? [gte(noteRecords.occurredAt, from)] : []),
        ...(to ? [lt(noteRecords.occurredAt, to)] : []),
        ...(itemId ? [eq(noteRecords.itemId, itemId)] : []),
        ...(accountId ? [eq(noteRecords.accountId, accountId)] : []),
        ...(createdById ? [eq(noteRecords.createdById, createdById)] : []),
        ...(kind === "expense" ? [gt(noteRecords.amount, "0")] : []),
        ...(kind === "income" ? [lt(noteRecords.amount, "0")] : []),
      ),
    )
    .orderBy(desc(noteRecords.occurredAt), asc(noteRecords.id))
    .limit(limit);

  return NextResponse.json({ records: rows.map(toRecordDto) });
}

const createSchema = z.object({
  amount: z.number().finite().min(-1_000_000_000).max(1_000_000_000),
  kind: z.enum(["expense", "income"]).optional(),
  occurredAt: z.string().datetime().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  accountId: z.string().uuid().nullable().optional(),
  itemId: z.string().uuid().nullable().optional(),
  comment: z.string().max(500).nullable().optional(),
});

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  const body = createSchema.parse(await req.json());
  const database = db();

  let kind = isCategoryKind(body.kind) ? body.kind : null;
  if (!kind && body.categoryId) {
    const [category] = await database
      .select({ kind: noteCategories.kind })
      .from(noteCategories)
      .where(
        and(
          eq(noteCategories.id, body.categoryId),
          eq(noteCategories.noteId, access.noteId),
        ),
      )
      .limit(1);
    if (isCategoryKind(category?.kind)) kind = category.kind;
  }

  const amount = kind ? signedAmount(body.amount, kind) : body.amount;

  const [created] = await database
    .insert(noteRecords)
    .values({
      noteId: access.noteId,
      itemId: body.itemId ?? null,
      categoryId: body.categoryId ?? null,
      accountId: body.accountId ?? null,
      occurredAt: body.occurredAt ? new Date(body.occurredAt) : new Date(),
      // `numeric` round-trips as a string, which is what keeps 0.1 + 0.2 honest.
      amount: amount.toFixed(4),
      comment: body.comment ?? null,
      createdById: access.userId,
    })
    .returning();

  await touchNote(access.noteId);

  return NextResponse.json({ record: toRecordDto(created) });
}

function parseDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
