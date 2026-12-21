"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { NoteDoc } from "@tg-notes/shared";
import { noteKeys } from "@/entities/note";
import { remindTask } from "../api/remind-task";

export function useRemindTask(noteId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      taskId: string;
      assigneeId: string;
      content: NoteDoc;
      taskIds?: string[];
    }) =>
      remindTask(noteId, payload.taskId, {
        assigneeId: payload.assigneeId,
        content: payload.content,
        taskIds: payload.taskIds,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: noteKeys.detail(noteId) });
    },
  });
}
