"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  categoryKeys,
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "./category-api";

export function useCategories(noteId: string, enabled = true) {
  return useQuery({
    queryKey: categoryKeys.list(noteId),
    queryFn: () => getCategories(noteId),
    enabled,
  });
}

export function useCreateCategory(noteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      kind?: "expense" | "income";
      color?: string | null;
      icon?: string | null;
    }) => createCategory(noteId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: categoryKeys.list(noteId),
      });
    },
  });
}

export function useUpdateCategory(noteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      categoryId,
      payload,
    }: {
      categoryId: string;
      payload: {
        name?: string;
        kind?: "expense" | "income";
        color?: string | null;
        icon?: string | null;
        archived?: boolean;
      };
    }) => updateCategory(noteId, categoryId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: categoryKeys.list(noteId),
      });
    },
  });
}

export function useDeleteCategory(noteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (categoryId: string) => deleteCategory(noteId, categoryId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: categoryKeys.list(noteId),
      });
    },
  });
}
