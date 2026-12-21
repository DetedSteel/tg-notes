"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { NoteMemberDto, TaskReminderDto } from "@tg-notes/shared";

export type NoteEditorMeta = {
  noteId: string;
  currentUserId: string;
  writable: boolean;
  members: NoteMemberDto[];
  reminders: TaskReminderDto[];
};

const NoteEditorMetaContext = createContext<NoteEditorMeta | null>(null);

export function NoteEditorMetaProvider({
  value,
  children,
}: {
  value: NoteEditorMeta;
  children: ReactNode;
}) {
  return (
    <NoteEditorMetaContext.Provider value={value}>
      {children}
    </NoteEditorMetaContext.Provider>
  );
}

export function useNoteEditorMeta() {
  const ctx = useContext(NoteEditorMetaContext);
  if (!ctx) {
    throw new Error("useNoteEditorMeta must be used within NoteEditorMetaProvider");
  }
  return ctx;
}

export function memberLabel(member: NoteMemberDto) {
  return member.username
    ? `${member.firstName} (@${member.username})`
    : member.firstName;
}
