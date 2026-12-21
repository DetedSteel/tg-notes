"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import type { NoteKind } from "@tg-notes/shared";
import { noteKeys } from "@/entities/note";
import { createNote } from "../api/create-note";

export function useCreateNote() {
  const queryClient = useQueryClient();
  const t = useTranslations("notes.kinds");

  return useMutation({
    mutationFn: (kind: NoteKind) => createNote(t(`${kind}.defaultTitle`), kind),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: noteKeys.lists() });
    },
  });
}
