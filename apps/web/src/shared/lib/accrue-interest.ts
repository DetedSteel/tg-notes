import "server-only";

import {
  and,
  eq,
  isNull,
  noteAccounts,
  noteCategories,
  noteRecords,
  notes,
  users,
  type Db,
} from "@tg-notes/db";
import {
  calendarDayInZone,
  instantAtLocalNoon,
  interestMayNeedAccrual,
  interestRecordData,
  parseAccountInterest,
  planInterest,
  safeTimezone,
  signedAmount,
} from "@tg-notes/shared";

/**
 * Writes due deposit interest as income rows. Safe to call on reads: a lock on
 * the account rows stops two overlapping requests from posting the same day.
 */
export async function accrueNoteInterest(database: Db, noteId: string) {
  try {
    await accrueNoteInterestInner(database, noteId);
  } catch (err) {
    console.error(
      "[interest] accrue failed:",
      err instanceof Error ? err.message : err,
    );
  }
}

async function accrueNoteInterestInner(database: Db, noteId: string) {
  const note = await database.query.notes.findFirst({
    where: eq(notes.id, noteId),
  });
  if (!note || note.kind !== "finance") return;

  const owner = await database.query.users.findFirst({
    where: eq(users.id, note.ownerId),
  });
  const timezone = safeTimezone(owner?.timezone);
  const now = new Date();
  const today = calendarDayInZone(now, timezone);

  const accounts = await database
    .select()
    .from(noteAccounts)
    .where(and(eq(noteAccounts.noteId, noteId), isNull(noteAccounts.archivedAt)));

  const due = accounts.filter((account) => {
    const interest = parseAccountInterest(account.interest);
    return interest ? interestMayNeedAccrual(interest, today) : false;
  });
  if (due.length === 0) return;

  const [investments] = await database
    .select({ id: noteCategories.id })
    .from(noteCategories)
    .where(
      and(
        eq(noteCategories.noteId, noteId),
        eq(noteCategories.name, "@investments"),
      ),
    )
    .limit(1);

  const createdById = owner?.id ?? note.ownerId;

  await database.transaction(async (tx) => {
    const locked = await tx
      .select()
      .from(noteAccounts)
      .where(
        and(eq(noteAccounts.noteId, noteId), isNull(noteAccounts.archivedAt)),
      )
      .for("update");

    const interestAccounts = locked.filter((account) =>
      parseAccountInterest(account.interest),
    );
    if (interestAccounts.length === 0) return;

    const ids = interestAccounts.map((account) => account.id);
    const ledger = await tx
      .select({
        accountId: noteRecords.accountId,
        occurredAt: noteRecords.occurredAt,
        amount: noteRecords.amount,
      })
      .from(noteRecords)
      .where(eq(noteRecords.noteId, noteId));

    const rowsByAccount = new Map<
      string,
      { occurredAt: Date; amount: number }[]
    >();
    for (const id of ids) rowsByAccount.set(id, []);
    for (const row of ledger) {
      if (!row.accountId) continue;
      const list = rowsByAccount.get(row.accountId);
      if (!list) continue;
      list.push({ occurredAt: row.occurredAt, amount: Number(row.amount) });
    }

    for (const account of interestAccounts) {
      const interest = parseAccountInterest(account.interest);
      if (!interest) continue;

      const plan = planInterest(
        interest,
        Number(account.initialBalance),
        rowsByAccount.get(account.id) ?? [],
        now,
        timezone,
      );

      if (plan.postings.length) {
        await tx.insert(noteRecords).values(
          plan.postings.map((posting) => ({
            noteId,
            accountId: account.id,
            categoryId: investments?.id ?? null,
            occurredAt: instantAtLocalNoon(posting.on, timezone),
            amount: signedAmount(posting.amount, "income").toFixed(4),
            data: interestRecordData(posting.on),
            createdById,
          })),
        );

        const posted = rowsByAccount.get(account.id) ?? [];
        for (const posting of plan.postings) {
          posted.push({
            occurredAt: instantAtLocalNoon(posting.on, timezone),
            amount: signedAmount(posting.amount, "income"),
          });
        }
        rowsByAccount.set(account.id, posted);
      }

      if (plan.postedUntil !== interest.postedUntil) {
        await tx
          .update(noteAccounts)
          .set({
            interest: { ...interest, postedUntil: plan.postedUntil },
          })
          .where(eq(noteAccounts.id, account.id));
      }
    }
  });
}

export async function pendingInterestByAccount(
  database: Db,
  noteId: string,
): Promise<Map<string, number>> {
  const pending = new Map<string, number>();
  const note = await database.query.notes.findFirst({
    where: eq(notes.id, noteId),
  });
  if (!note) return pending;

  const owner = await database.query.users.findFirst({
    where: eq(users.id, note.ownerId),
  });
  const timezone = safeTimezone(owner?.timezone);
  const now = new Date();

  const accounts = await database
    .select()
    .from(noteAccounts)
    .where(and(eq(noteAccounts.noteId, noteId), isNull(noteAccounts.archivedAt)));

  const interestAccounts = accounts.filter((account) =>
    parseAccountInterest(account.interest),
  );
  if (interestAccounts.length === 0) return pending;

  const ledger = await database
    .select({
      accountId: noteRecords.accountId,
      occurredAt: noteRecords.occurredAt,
      amount: noteRecords.amount,
    })
    .from(noteRecords)
    .where(eq(noteRecords.noteId, noteId));

  const rowsByAccount = new Map<
    string,
    { occurredAt: Date; amount: number }[]
  >();
  for (const account of interestAccounts) {
    rowsByAccount.set(account.id, []);
  }
  for (const row of ledger) {
    if (!row.accountId) continue;
    const list = rowsByAccount.get(row.accountId);
    if (!list) continue;
    list.push({ occurredAt: row.occurredAt, amount: Number(row.amount) });
  }

  for (const account of interestAccounts) {
    const interest = parseAccountInterest(account.interest);
    if (!interest) continue;
    const plan = planInterest(
      interest,
      Number(account.initialBalance),
      rowsByAccount.get(account.id) ?? [],
      now,
      timezone,
    );
    pending.set(account.id, plan.pending);
  }

  return pending;
}
