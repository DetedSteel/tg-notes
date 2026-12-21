"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReminderRule } from "@tg-notes/shared";
import {
  createReminder,
  deleteReminder,
  getReminders,
  reminderKeys,
  updateReminder,
} from "./reminder-api";

export function useReminders(noteId: string, enabled = true) {
  return useQuery({
    queryKey: reminderKeys.list(noteId),
    queryFn: () => getReminders(noteId),
    enabled,
  });
}

function useReminderInvalidation(noteId: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: reminderKeys.list(noteId) });
}

export function useCreateReminder(noteId: string) {
  const invalidate = useReminderInvalidation(noteId);
  return useMutation({
    mutationFn: (payload: {
      itemId?: string | null;
      itemIds?: string[];
      rule: ReminderRule;
      targetUserIds?: string[];
    }) => createReminder(noteId, payload),
    onSuccess: () => void invalidate(),
  });
}

export function useUpdateReminder(noteId: string) {
  const invalidate = useReminderInvalidation(noteId);
  return useMutation({
    mutationFn: ({
      reminderId,
      payload,
    }: {
      reminderId: string;
      payload: {
        rule?: ReminderRule;
        active?: boolean;
        targetUserIds?: string[];
        itemIds?: string[];
      };
    }) => updateReminder(noteId, reminderId, payload),
    onSuccess: () => void invalidate(),
  });
}

export function useDeleteReminder(noteId: string) {
  const invalidate = useReminderInvalidation(noteId);
  return useMutation({
    mutationFn: (reminderId: string) => deleteReminder(noteId, reminderId),
    onSuccess: () => void invalidate(),
  });
}
