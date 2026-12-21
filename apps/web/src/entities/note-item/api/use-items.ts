"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mergeItemData, sortItemTree, type NoteItemDto } from "@tg-notes/shared";
import { noteKeys } from "@/entities/note";
import {
  createItem,
  deleteItem,
  getItems,
  reorderItem,
  updateItem,
  type CreateItemPayload,
  type UpdateItemPayload,
} from "./item-api";
import { itemKeys } from "./item-keys";

export function useItems(noteId: string, enabled = true) {
  return useQuery({
    queryKey: itemKeys.list(noteId),
    queryFn: () => getItems(noteId),
    select: sortItemTree,
    enabled,
  });
}

/**
 * Item mutations touch the note's `updatedAt`, so the note list is refreshed too —
 * but lazily, since it is not on screen while you edit items.
 */
function useItemInvalidation(noteId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: itemKeys.list(noteId) });
    void queryClient.invalidateQueries({
      queryKey: noteKeys.lists(),
      refetchType: "none",
    });
  };
}

export function useCreateItem(noteId: string) {
  const queryClient = useQueryClient();
  const invalidate = useItemInvalidation(noteId);

  return useMutation({
    mutationFn: (payload: CreateItemPayload) => createItem(noteId, payload),
    onSuccess: (item) => {
      queryClient.setQueryData<NoteItemDto[]>(
        itemKeys.list(noteId),
        (previous) => [...(previous ?? []), item],
      );
      invalidate();
    },
  });
}

export function useUpdateItem(noteId: string) {
  const queryClient = useQueryClient();
  const invalidate = useItemInvalidation(noteId);
  const key = itemKeys.list(noteId);

  return useMutation({
    mutationFn: ({
      itemId,
      payload,
    }: {
      itemId: string;
      payload: UpdateItemPayload;
    }) => updateItem(noteId, itemId, payload),

    // Ticking a checkbox must feel instant, so the cache is patched before the
    // request leaves and rolled back if it fails.
    onMutate: async ({ itemId, payload }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<NoteItemDto[]>(key);
      queryClient.setQueryData<NoteItemDto[]>(key, (items) =>
        (items ?? []).map((item) =>
          item.id === itemId
            ? {
                ...item,
                ...payload,
                data: mergeItemData(item.data, payload.data ?? {}),
              }
            : item,
        ),
      );
      return { previous };
    },

    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },

    onSuccess: (item) => {
      queryClient.setQueryData<NoteItemDto[]>(key, (items) =>
        (items ?? []).map((row) => (row.id === item.id ? item : row)),
      );
      invalidate();
    },
  });
}

export function useDeleteItem(noteId: string) {
  const queryClient = useQueryClient();
  const invalidate = useItemInvalidation(noteId);
  const key = itemKeys.list(noteId);

  return useMutation({
    mutationFn: (itemId: string) => deleteItem(noteId, itemId),
    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<NoteItemDto[]>(key);
      queryClient.setQueryData<NoteItemDto[]>(key, (items) =>
        (items ?? []).filter(
          (item) => item.id !== itemId && item.parentId !== itemId,
        ),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: invalidate,
  });
}

export function useReorderItem(noteId: string) {
  const queryClient = useQueryClient();
  const invalidate = useItemInvalidation(noteId);
  const key = itemKeys.list(noteId);

  return useMutation({
    mutationFn: (payload: {
      itemId: string;
      afterId: string | null;
      parentId?: string | null;
    }) => reorderItem(noteId, payload),
    onSuccess: (item) => {
      queryClient.setQueryData<NoteItemDto[]>(key, (items) =>
        (items ?? []).map((row) => (row.id === item.id ? item : row)),
      );
      invalidate();
    },
  });
}
