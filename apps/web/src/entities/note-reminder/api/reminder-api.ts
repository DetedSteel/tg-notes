import { http } from "@/shared/api/http";
import type { NoteReminderDto, ReminderRule } from "@tg-notes/shared";

export const reminderKeys = {
  all: ["note-reminders"] as const,
  list: (noteId: string) => [...reminderKeys.all, noteId] as const,
};

export async function getReminders(noteId: string) {
  const { data } = await http.get<{ reminders: NoteReminderDto[] }>(
    `/notes/${noteId}/reminders`,
  );
  return data.reminders;
}

export async function createReminder(
  noteId: string,
    payload: {
      itemId?: string | null;
      itemIds?: string[];
      rule: ReminderRule;
      targetUserIds?: string[];
    },
) {
  const { data } = await http.post<{ reminder: NoteReminderDto }>(
    `/notes/${noteId}/reminders`,
    payload,
  );
  return data.reminder;
}

export async function updateReminder(
  noteId: string,
  reminderId: string,
    payload: {
      rule?: ReminderRule;
      active?: boolean;
      targetUserIds?: string[];
      itemIds?: string[];
    },
) {
  const { data } = await http.patch<{ reminder: NoteReminderDto }>(
    `/notes/${noteId}/reminders/${reminderId}`,
    payload,
  );
  return data.reminder;
}

export async function deleteReminder(noteId: string, reminderId: string) {
  await http.delete(`/notes/${noteId}/reminders/${reminderId}`);
}
