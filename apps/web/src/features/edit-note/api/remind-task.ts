import { http } from "@/shared/api/http";
import type { NoteDoc, TaskReminderDto } from "@tg-notes/shared";

export async function remindTask(
  noteId: string,
  taskId: string,
  payload: { assigneeId: string; content: NoteDoc; taskIds?: string[] },
) {
  const { data } = await http.post<{ reminder: TaskReminderDto }>(
    `/notes/${noteId}/tasks/${taskId}/remind`,
    payload,
  );
  return data.reminder;
}
