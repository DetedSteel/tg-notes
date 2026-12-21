import { NextResponse } from "next/server";
import { and, eq, noteReminders, noteReminderTargets } from "@tg-notes/db";
import { computeNextRun, parseReminderRule, safeTimezone } from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { requireNoteAccess } from "@/shared/lib/note-access";
import { toReminderScheduleDto } from "@/shared/lib/note-dto";
import {
  earliestDueAt,
  loadReminderItemIds,
  replaceReminderItems,
} from "@/shared/lib/reminder-items";
import { ruleSchema } from "@/shared/lib/reminder-schema";

type Ctx = { params: Promise<{ id: string; reminderId: string }> };

const updateSchema = z.object({
  rule: ruleSchema.optional(),
  active: z.boolean().optional(),
  targetUserIds: z.array(z.string().uuid()).max(50).optional(),
  itemIds: z.array(z.string().uuid()).max(50).optional(),
  timezone: z.string().max(64).optional(),
});

export async function PATCH(req: Request, ctx: Ctx) {
  const { id, reminderId } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  const body = updateSchema.parse(await req.json());
  const database = db();

  const existing = await database.query.noteReminders.findFirst({
    where: and(
      eq(noteReminders.id, reminderId),
      eq(noteReminders.noteId, access.noteId),
    ),
    with: { targets: true, linkedItems: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const rule =
    (body.rule as ReturnType<typeof parseReminderRule>) ??
    parseReminderRule(existing.rule);
  if (!rule) {
    return NextResponse.json({ error: "Invalid rule" }, { status: 400 });
  }

  const timezone = safeTimezone(body.timezone ?? existing.timezone);
  const active = body.active ?? existing.active;

  const itemIds =
    body.itemIds !== undefined
      ? await replaceReminderItems(reminderId, access.noteId, body.itemIds)
      : existing.linkedItems.length
        ? existing.linkedItems.map((link) => link.itemId)
        : await loadReminderItemIds(reminderId);

  const dueAt = await earliestDueAt(itemIds);

  // Any edit re-derives the schedule; a paused reminder simply has no next run.
  const nextRunAt = active
    ? computeNextRun(rule, timezone, new Date(), dueAt)
    : null;

  const [updated] = await database
    .update(noteReminders)
    .set({
      rule,
      timezone,
      itemId: itemIds[0] ?? null,
      active: active && (nextRunAt !== null || !body.active),
      nextRunAt,
    })
    .where(eq(noteReminders.id, reminderId))
    .returning();

  let targetIds = existing.targets.map((target) => target.userId);
  if (body.targetUserIds) {
    await database
      .delete(noteReminderTargets)
      .where(eq(noteReminderTargets.reminderId, reminderId));
    targetIds = body.targetUserIds.length
      ? body.targetUserIds
      : [access.userId];
    await database
      .insert(noteReminderTargets)
      .values(targetIds.map((userId) => ({ reminderId, userId })));
  }

  return NextResponse.json({
    reminder: toReminderScheduleDto(updated, targetIds, itemIds),
  });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id, reminderId } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "write");
  if (error) return error;

  await db()
    .delete(noteReminders)
    .where(
      and(
        eq(noteReminders.id, reminderId),
        eq(noteReminders.noteId, access.noteId),
      ),
    );

  return NextResponse.json({ ok: true });
}
