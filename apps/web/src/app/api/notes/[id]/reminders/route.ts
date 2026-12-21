import { NextResponse } from "next/server";
import {
  and,
  asc,
  eq,
  inArray,
  noteMembers,
  noteReminders,
  noteReminderTargets,
  users,
} from "@tg-notes/db";
import { computeNextRun, safeTimezone } from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { requireNoteAccess } from "@/shared/lib/note-access";
import { toReminderScheduleDto } from "@/shared/lib/note-dto";
import {
  earliestDueAt,
  replaceReminderItems,
  resolveNoteItemIds,
} from "@/shared/lib/reminder-items";
import { ruleSchema } from "@/shared/lib/reminder-schema";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "read");
  if (error) return error;

  const rows = await db().query.noteReminders.findMany({
    where: eq(noteReminders.noteId, access.noteId),
    with: { targets: true, linkedItems: true },
    orderBy: [asc(noteReminders.createdAt)],
  });

  return NextResponse.json({
    reminders: rows.map((row) =>
      toReminderScheduleDto(
        row,
        row.targets.map((target) => target.userId),
        linkedItemIds(row),
      ),
    ),
  });
}

const createSchema = z.object({
  itemId: z.string().uuid().nullable().optional(),
  itemIds: z.array(z.string().uuid()).max(50).optional(),
  rule: ruleSchema,
  /** Members to notify. Defaults to the creator alone. */
  targetUserIds: z.array(z.string().uuid()).max(50).optional(),
  timezone: z.string().max(64).optional(),
});

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  const body = createSchema.parse(await req.json());
  const database = db();

  const requestedItemIds = await resolveNoteItemIds(
    access.noteId,
    requestedIds(body.itemId, body.itemIds),
  );

  const creator = await database.query.users.findFirst({
    where: eq(users.id, access.userId),
  });
  const timezone = safeTimezone(
    body.timezone ??
      req.headers.get("x-timezone") ??
      creator?.timezone ??
      "UTC",
  );

  const rule = body.rule as Parameters<typeof computeNextRun>[0];
  const dueAt = await earliestDueAt(requestedItemIds);
  const nextRunAt = computeNextRun(rule, timezone, new Date(), dueAt);

  if (!nextRunAt) {
    return NextResponse.json(
      { error: "This reminder would never fire" },
      { status: 400 },
    );
  }

  const targetIds = await resolveTargets(
    access.noteId,
    access.userId,
    body.targetUserIds,
  );

  const [created] = await database
    .insert(noteReminders)
    .values({
      noteId: access.noteId,
      itemId: requestedItemIds[0] ?? null,
      rule,
      timezone,
      nextRunAt,
      createdById: access.userId,
    })
    .returning();

  await database.insert(noteReminderTargets).values(
    targetIds.map((userId) => ({
      reminderId: created.id,
      userId,
    })),
  );

  const itemIds = await replaceReminderItems(
    created.id,
    access.noteId,
    requestedItemIds,
  );

  return NextResponse.json({
    reminder: toReminderScheduleDto(
      { ...created, itemId: itemIds[0] ?? null },
      targetIds,
      itemIds,
    ),
  });
}

function requestedIds(
  itemId: string | null | undefined,
  itemIds: string[] | undefined,
) {
  if (itemIds?.length) return [...new Set(itemIds)];
  return itemId ? [itemId] : [];
}

function linkedItemIds(row: {
  itemId: string | null;
  linkedItems: { itemId: string }[];
}) {
  if (row.linkedItems.length) {
    return row.linkedItems.map((link) => link.itemId);
  }
  return row.itemId ? [row.itemId] : [];
}

/** Keeps a reminder from targeting somebody who cannot even open the note. */
async function resolveTargets(
  noteId: string,
  fallbackUserId: string,
  requested: string[] | undefined,
) {
  if (!requested?.length) return [fallbackUserId];

  const members = await db()
    .select({ userId: noteMembers.userId })
    .from(noteMembers)
    .where(
      and(
        eq(noteMembers.noteId, noteId),
        inArray(noteMembers.userId, requested),
      ),
    );

  const ids = members.map((row) => row.userId);
  return ids.length ? ids : [fallbackUserId];
}
