import { http } from "@/shared/api/http";
import type { NoteCategoryDto } from "@tg-notes/shared";

export const categoryKeys = {
  all: ["note-categories"] as const,
  list: (noteId: string) => [...categoryKeys.all, noteId] as const,
};

export async function getCategories(noteId: string) {
  const { data } = await http.get<{ categories: NoteCategoryDto[] }>(
    `/notes/${noteId}/categories`,
  );
  return data.categories;
}

export async function createCategory(
  noteId: string,
  payload: {
    name: string;
    kind?: "expense" | "income";
    color?: string | null;
    icon?: string | null;
  },
) {
  const { data } = await http.post<{ category: NoteCategoryDto }>(
    `/notes/${noteId}/categories`,
    payload,
  );
  return data.category;
}

export async function updateCategory(
  noteId: string,
  categoryId: string,
  payload: {
    name?: string;
    kind?: "expense" | "income";
    color?: string | null;
    icon?: string | null;
    archived?: boolean;
  },
) {
  const { data } = await http.patch<{ category: NoteCategoryDto }>(
    `/notes/${noteId}/categories/${categoryId}`,
    payload,
  );
  return data.category;
}

export async function deleteCategory(noteId: string, categoryId: string) {
  await http.delete(`/notes/${noteId}/categories/${categoryId}`);
}
