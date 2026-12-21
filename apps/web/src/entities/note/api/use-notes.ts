"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NoteDetailDto, NotesFilter } from "@tg-notes/shared";
import {
  deleteNote,
  getNote,
  getNotes,
  updateNote,
  type UpdateNotePayload,
} from "./note-api";
import { noteKeys } from "./note-keys";

export function useNotes(filter: NotesFilter, enabled = true) {
  return useQuery({
    queryKey: noteKeys.list(filter),
    queryFn: () => getNotes(filter),
    enabled,
  });
}

export function useNote(id: string, enabled = true) {
  return useQuery({
    queryKey: noteKeys.detail(id),
    queryFn: () => getNote(id),
    enabled,
  });
}

export function useUpdateNote(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateNotePayload) => updateNote(id, payload),
    onSuccess: (note) => {
      queryClient.setQueryData<NoteDetailDto>(noteKeys.detail(id), (previous) =>
        previous
          ? {
              ...previous,
              ...note,
              members: note.members ?? previous.members,
              reminders: note.reminders ?? previous.reminders,
            }
          : note,
      );
      void queryClient.invalidateQueries({ queryKey: noteKeys.lists() });
    },
  });
}

export function useDeleteNote(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteNote(id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: noteKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: noteKeys.lists() });
    },
  });
}
