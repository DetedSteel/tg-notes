import { Queue } from "bullmq";
import type { Redis } from "ioredis";
import {
  and,
  eq,
  getDb,
  inArray,
  isNotNull,
  isNull,
  noteItems,
  noteReminderItems,
  noteReminders,
  noteReminderTargets,
  notes,
  sql,
  users,
} from "@tg-notes/db";
import {
  ITEM_STATUS_DONE,
  NOTIFICATION_TODO_LIMIT,
  QUEUE_NOTIFICATIONS,
  computeNextRun,
  isNoteKind,
  parseReminderRule,
  safeTimezone,
  templateOf,
  type NotificationEventType,
  type NotificationJobPayload,
  type NotificationTodo,
} from "@tg-notes/shared";

const TICK_MS = 60_000;
/** Cap per tick so a backlog cannot monopolise the process. */
const BATCH_SIZE = 200;

type DueReminder = {
  id: string;
  noteId: string;
  itemId: string | null;
  rule: unknown;
  timezone: string;
};

/**
 * Claims reminders that came due, in a single statement so two workers can never
 * pick up the same row. `next_run_at` is nulled on claim and recomputed after the
 * job is queued, which also stops a crashed tick from firing the same reminder
 * twice.
 */
async function claimDue(db: ReturnType<typeof getDb>): Promise<DueReminder[]> {
  const rows = await db.execute(sql`
    UPDATE ${noteReminders}
       SET next_run_at = NULL,
           last_run_at = now()
     WHERE id IN (
       SELECT id
         FROM ${noteReminders}
        WHERE active = true
          AND next_run_at IS NOT NULL
          AND next_run_at <= now()
        ORDER BY next_run_at
        LIMIT ${BATCH_SIZE}
        FOR UPDATE SKIP LOCKED
     )
    RETURNING id, note_id AS "noteId", item_id AS "itemId", rule, timezone
  `);

  return Array.from(rows as unknown as Iterable<DueReminder>);
}

function eventTypeFor(kind: string, hasItem: boolean): NotificationEventType {
  if (kind === "habits") return "note.habit.remind";
  if (kind === "events") return "note.event.soon";
  return hasItem ? "note.item.remind" : "note.item.scheduled";
}

type ReminderItem = {
  id: string;
  title: string;
  status: string;
  dueAt: Date | null;
};

async function loadLinkedItems(
  db: ReturnType<typeof getDb>,
  reminder: { id: string; itemId: string | null },
): Promise<ReminderItem[] | "gone"> {
  const links = await db
    .select({ itemId: noteReminderItems.itemId })
    .from(noteReminderItems)
    .where(eq(noteReminderItems.reminderId, reminder.id));

  const ids = links.length
    ? links.map((link) => link.itemId)
    : reminder.itemId
      ? [reminder.itemId]
      : [];

  if (!ids.length) return [];

  const rows = await db.query.noteItems.findMany({
    where: inArray(noteItems.id, ids),
  });

  if (!rows.length) return "gone";

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    status: row.status,
    dueAt: row.dueAt,
  }));
}

async function loadOpenCheckboxItems(
  db: ReturnType<typeof getDb>,
  noteId: string,
): Promise<ReminderItem[]> {
  const rows = await db.query.noteItems.findMany({
    where: and(eq(noteItems.noteId, noteId), eq(noteItems.status, "open")),
  });
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    status: row.status,
    dueAt: row.dueAt,
  }));
}

function earliestDue(items: ReminderItem[]): Date | null {
  const dates = items
    .map((item) => item.dueAt)
    .filter((value): value is Date => value instanceof Date);
  if (!dates.length) return null;
  return dates.reduce((earliest, due) =>
    due.getTime() < earliest.getTime() ? due : earliest,
  );
}

async function dispatch(
  db: ReturnType<typeof getDb>,
  queue: Queue<NotificationJobPayload>,
  reminder: DueReminder,
) {
  const rule = parseReminderRule(reminder.rule);
  if (!rule) {
    await db
      .update(noteReminders)
      .set({ active: false })
      .where(eq(noteReminders.id, reminder.id));
    return;
  }

  const note = await db.query.notes.findFirst({
    where: eq(notes.id, reminder.noteId),
  });
  if (!note) return;

  const linked = await loadLinkedItems(db, reminder);
  if (linked === "gone") {
    await db.delete(noteReminders).where(eq(noteReminders.id, reminder.id));
    return;
  }

  const kind = isNoteKind(note.kind) ? note.kind : "text";
  const checkbox = templateOf(kind).items.checkbox;
  let items = linked;
  if (!items.length && checkbox) {
    items = await loadOpenCheckboxItems(db, note.id);
  }

  const listed = checkbox
    ? items.filter((item) => item.status !== ITEM_STATUS_DONE)
    : items;
  const todos: NotificationTodo[] = listed
    .slice(0, NOTIFICATION_TODO_LIMIT)
    .map((item) => ({
      id: item.id,
      title: item.title || "…",
      source: "item",
      completable: checkbox,
    }));

  const targets = await db
    .select({ telegramId: users.telegramId })
    .from(noteReminderTargets)
    .innerJoin(users, eq(users.id, noteReminderTargets.userId))
    .where(eq(noteReminderTargets.reminderId, reminder.id));

  const telegramIds = [...new Set(targets.map((row) => row.telegramId))];
  const hasWork = !checkbox || listed.length > 0;

  if (telegramIds.length && hasWork) {
    const first = listed[0] ?? items[0];
    await queue.add(eventTypeFor(note.kind, listed.length > 0), {
      type: eventTypeFor(note.kind, listed.length > 0),
      noteId: note.id,
      noteTitle: note.title,
      actorId: "scheduler",
      actorName: "",
      targetTelegramIds: telegramIds,
      taskText: first?.title || undefined,
      itemId: first?.id,
      dueLabel: first?.dueAt ? first.dueAt.toISOString() : undefined,
      todos: todos.length ? todos : undefined,
    });
  }

  const timezone = safeTimezone(reminder.timezone);
  const nextRunAt = computeNextRun(
    rule,
    timezone,
    new Date(),
    earliestDue(items),
  );

  await db
    .update(noteReminders)
    .set(
      nextRunAt ? { nextRunAt } : { nextRunAt: null, active: false },
    )
    .where(eq(noteReminders.id, reminder.id));
}

/**
 * Repairs reminders left without a next run — after a deploy that changed the
 * rule format, or a row created while the scheduler was down.
 */
async function backfillMissingRuns(db: ReturnType<typeof getDb>) {
  const stale = await db
    .select({
      id: noteReminders.id,
      itemId: noteReminders.itemId,
      rule: noteReminders.rule,
      timezone: noteReminders.timezone,
    })
    .from(noteReminders)
    .where(
      and(
        eq(noteReminders.active, true),
        isNull(noteReminders.nextRunAt),
        isNotNull(noteReminders.lastRunAt),
      ),
    )
    .limit(BATCH_SIZE);

  for (const row of stale) {
    const rule = parseReminderRule(row.rule);
    if (!rule) continue;

    const linked = await loadLinkedItems(db, row);
    const items = linked === "gone" ? [] : linked;

    const nextRunAt = computeNextRun(
      rule,
      safeTimezone(row.timezone),
      new Date(),
      earliestDue(items),
    );

    await db
      .update(noteReminders)
      .set(nextRunAt ? { nextRunAt } : { active: false })
      .where(eq(noteReminders.id, row.id));
  }
}

export function startScheduler(connection: Redis) {
  if (!process.env.DATABASE_URL) {
    console.warn("[scheduler] DATABASE_URL is not set — reminders are disabled");
    return () => {};
  }

  const db = getDb();
  const queue = new Queue<NotificationJobPayload>(QUEUE_NOTIFICATIONS, {
    connection,
  });

  let running = false;

  const tick = async () => {
    // A slow tick must not overlap the next one, or reminders double-fire.
    if (running) return;
    running = true;
    try {
      const due = await claimDue(db);
      for (const reminder of due) {
        try {
          await dispatch(db, queue, reminder);
        } catch (err) {
          console.error(
            `[scheduler] reminder ${reminder.id} failed:`,
            err instanceof Error ? err.message : err,
          );
          await db
            .update(noteReminders)
            .set({ failureCount: sql`${noteReminders.failureCount} + 1` })
            .where(eq(noteReminders.id, reminder.id));
        }
      }
      if (due.length) {
        console.log(`[scheduler] dispatched ${due.length} reminder(s)`);
      }
      await backfillMissingRuns(db);
    } catch (err) {
      console.error(
        "[scheduler] tick failed:",
        err instanceof Error ? err.message : err,
      );
    } finally {
      running = false;
    }
  };

  void tick();
  const timer = setInterval(() => void tick(), TICK_MS);
  console.log("[scheduler] ticking every", TICK_MS / 1000, "s");

  return async () => {
    clearInterval(timer);
    await queue.close();
  };
}
