import type { NoteRecordDto } from "@tg-notes/shared";

/** Local calendar day key; habits are judged by the user's own midnight. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

export function lastDays(count: number, endingToday = new Date()): Date[] {
  const start = new Date(
    endingToday.getFullYear(),
    endingToday.getMonth(),
    endingToday.getDate() - (count - 1),
  );
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

/** Days on which a habit was checked off at least once. */
export function checkedDays(records: NoteRecordDto[]): Set<string> {
  const days = new Set<string>();
  for (const record of records) {
    days.add(dayKey(new Date(record.occurredAt)));
  }
  return days;
}

/**
 * Consecutive checked days ending today. Yesterday still counts as an unbroken
 * streak, so the number does not drop to zero before the day is over.
 */
export function currentStreak(days: Set<string>, today = new Date()): number {
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  if (!days.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(dayKey(cursor))) return 0;
  }

  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** The longest run of checked days anywhere in the window. */
export function bestStreak(days: Set<string>, window: Date[]): number {
  let best = 0;
  let run = 0;
  for (const date of window) {
    if (days.has(dayKey(date))) {
      run++;
      best = Math.max(best, run);
    } else {
      run = 0;
    }
  }
  return best;
}
