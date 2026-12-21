import { http } from "@/shared/api/http";
import type { NoteDto, NoteKind } from "@tg-notes/shared";

export async function createNote(title: string, kind: NoteKind) {
  const { data } = await http.post<{ note: NoteDto }>("/notes", {
    title,
    kind,
  });
  return data.note;
}
