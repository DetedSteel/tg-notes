import { http } from "@/shared/api/http";
import type { NoteDoc, NoteItemDataInput, NoteItemDto } from "@tg-notes/shared";

export interface CreateItemPayload {
  title?: string;
  parentId?: string | null;
  categoryId?: string | null;
  status?: string;
  dueAt?: string | null;
  allDay?: boolean;
  assigneeId?: string | null;
  body?: NoteDoc | null;
  data?: NoteItemDataInput;
  afterId?: string | null;
}

export interface UpdateItemPayload {
  title?: string;
  status?: string;
  parentId?: string | null;
  categoryId?: string | null;
  dueAt?: string | null;
  allDay?: boolean;
  assigneeId?: string | null;
  body?: NoteDoc | null;
  data?: NoteItemDataInput;
}

export async function getItems(noteId: string) {
  const { data } = await http.get<{ items: NoteItemDto[] }>(
    `/notes/${noteId}/items`,
  );
  return data.items;
}

export async function createItem(noteId: string, payload: CreateItemPayload) {
  const { data } = await http.post<{ item: NoteItemDto }>(
    `/notes/${noteId}/items`,
    payload,
  );
  return data.item;
}

export async function updateItem(
  noteId: string,
  itemId: string,
  payload: UpdateItemPayload,
) {
  const { data } = await http.patch<{ item: NoteItemDto }>(
    `/notes/${noteId}/items/${itemId}`,
    payload,
  );
  return data.item;
}

export async function deleteItem(noteId: string, itemId: string) {
  await http.delete(`/notes/${noteId}/items/${itemId}`);
}

export async function reorderItem(
  noteId: string,
  payload: { itemId: string; afterId: string | null; parentId?: string | null },
) {
  const { data } = await http.post<{ item: NoteItemDto }>(
    `/notes/${noteId}/items/reorder`,
    payload,
  );
  return data.item;
}
