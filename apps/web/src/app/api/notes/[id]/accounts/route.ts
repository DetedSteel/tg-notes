import { NextResponse } from "next/server";
import { and, asc, eq, isNull, noteAccounts } from "@tg-notes/db";
import {
  parseAccountInterestInput,
  positionBetween,
  withPostedUntil,
} from "@tg-notes/shared";
import { z } from "zod";
import {
  accrueNoteInterest,
  pendingInterestByAccount,
} from "@/shared/lib/accrue-interest";
import { db } from "@/shared/lib/db";
import { requireNoteAccess } from "@/shared/lib/note-access";
import { toAccountDto } from "@/shared/lib/note-dto";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "read");
  if (error) return error;

  const includeArchived =
    new URL(req.url).searchParams.get("archived") === "true";

  const database = db();
  await accrueNoteInterest(database, access.noteId);
  const pending = await pendingInterestByAccount(database, access.noteId);

  const rows = await database
    .select()
    .from(noteAccounts)
    .where(
      includeArchived
        ? eq(noteAccounts.noteId, access.noteId)
        : and(
            eq(noteAccounts.noteId, access.noteId),
            isNull(noteAccounts.archivedAt),
          ),
    )
    .orderBy(asc(noteAccounts.position));

  return NextResponse.json({
    accounts: rows.map((row) =>
      toAccountDto(row, pending.get(row.id) ?? 0),
    ),
  });
}

const interestInputSchema = z
  .object({
    rate: z.number().finite().gt(0).max(1000),
    payout: z.enum(["daily", "monthly", "term"]),
    startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endsOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
  })
  .nullable();

const createSchema = z.object({
  name: z.string().min(1).max(80),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
  icon: z.string().max(20).nullable().optional(),
  initialBalance: z
    .number()
    .finite()
    .min(-1_000_000_000)
    .max(1_000_000_000)
    .optional(),
  interest: interestInputSchema.optional(),
});

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  const body = createSchema.parse(await req.json());
  const interest = parseAccountInterestInput(body.interest ?? null);
  if (body.interest && !interest) {
    return NextResponse.json({ error: "Invalid interest" }, { status: 400 });
  }
  const database = db();

  const existing = await database
    .select({ position: noteAccounts.position })
    .from(noteAccounts)
    .where(eq(noteAccounts.noteId, access.noteId))
    .orderBy(asc(noteAccounts.position));

  const [created] = await database
    .insert(noteAccounts)
    .values({
      noteId: access.noteId,
      name: body.name,
      color: body.color ?? null,
      icon: body.icon ?? null,
      initialBalance: (body.initialBalance ?? 0).toFixed(4),
      interest: interest ? withPostedUntil(interest, null) : null,
      position: positionBetween(existing.at(-1)?.position ?? null, null),
    })
    .returning();

  return NextResponse.json({ account: toAccountDto(created) });
}
