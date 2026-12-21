import { NextResponse } from "next/server";
import { and, eq, noteAccounts } from "@tg-notes/db";
import {
  parseAccountInterest,
  parseAccountInterestInput,
  withPostedUntil,
} from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { requireNoteAccess } from "@/shared/lib/note-access";
import { toAccountDto } from "@/shared/lib/note-dto";

type Ctx = { params: Promise<{ id: string; accountId: string }> };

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

const updateSchema = z.object({
  name: z.string().min(1).max(80).optional(),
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
  archived: z.boolean().optional(),
  interest: interestInputSchema.optional(),
});

export async function PATCH(req: Request, ctx: Ctx) {
  const { id, accountId } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  const body = updateSchema.parse(await req.json());
  const database = db();

  const [current] = await database
    .select()
    .from(noteAccounts)
    .where(
      and(eq(noteAccounts.id, accountId), eq(noteAccounts.noteId, access.noteId)),
    )
    .limit(1);

  if (!current) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let interestValue: ReturnType<typeof withPostedUntil> | null | undefined;
  if (body.interest === undefined) {
    interestValue = undefined;
  } else if (body.interest === null) {
    interestValue = null;
  } else {
    const parsed = parseAccountInterestInput(body.interest);
    if (!parsed) {
      return NextResponse.json({ error: "Invalid interest" }, { status: 400 });
    }
    const previous = parseAccountInterest(current.interest);
    interestValue = withPostedUntil(parsed, previous?.postedUntil ?? null);
  }

  const [updated] = await database
    .update(noteAccounts)
    .set({
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.color !== undefined ? { color: body.color } : {}),
      ...(body.icon !== undefined ? { icon: body.icon } : {}),
      ...(body.initialBalance !== undefined
        ? { initialBalance: body.initialBalance.toFixed(4) }
        : {}),
      ...(body.archived !== undefined
        ? { archivedAt: body.archived ? new Date() : null }
        : {}),
      ...(interestValue !== undefined ? { interest: interestValue } : {}),
    })
    .where(
      and(eq(noteAccounts.id, accountId), eq(noteAccounts.noteId, access.noteId)),
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ account: toAccountDto(updated) });
}

/**
 * Deleting an account keeps its expenses, they just lose the account — the same
 * rule categories follow, so period totals never change behind the user's back.
 */
export async function DELETE(_req: Request, ctx: Ctx) {
  const { id, accountId } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  await db()
    .delete(noteAccounts)
    .where(
      and(eq(noteAccounts.id, accountId), eq(noteAccounts.noteId, access.noteId)),
    );

  return NextResponse.json({ ok: true });
}
