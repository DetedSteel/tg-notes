import { http } from "@/shared/api/http";
import type {
  NoteDetailDto,
  NoteDoc,
  NoteDto,
  NoteSettings,
  NotesFilter,
} from "@tg-notes/shared";

export async function getNotes(filter: NotesFilter) {
  const { data } = await http.get<{ notes: NoteDto[] }>("/notes", {
    params: { filter },
  });
  return data.notes;
}

export async function getNote(id: string) {
  const { data } = await http.get<{ note: NoteDetailDto }>(`/notes/${id}`);
  return data.note;
}

export interface UpdateNotePayload {
  title?: string;
  content?: NoteDoc;
  settings?: NoteSettings;
  notify?: boolean;
}

export async function updateNote(id: string, payload: UpdateNotePayload) {
  const { data } = await http.patch<{ note: NoteDetailDto }>(
    `/notes/${id}`,
    payload,
  );
  return data.note;
}

export async function deleteNote(id: string) {
  await http.delete(`/notes/${id}`);
}
