"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "@/features/auth-telegram";
import { NoteEditorChrome } from "@/widgets/note-editor-chrome";
import { AppShell } from "@/widgets/app-shell";
import { NoteBoard } from "./note-board";

export function NoteEditorPage({ noteId }: { noteId: string }) {
  const t = useTranslations("common");
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=/notes/${noteId}`);
    }
  }, [user, loading, noteId, router]);

  if (loading || !user) {
    return (
      <AppShell>
        <p className="m-0 text-muted">{t("loading")}</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <NoteEditorChrome noteId={noteId}>
        {(note, writable) => <NoteBoard note={note} writable={writable} />}
      </NoteEditorChrome>
    </AppShell>
  );
}
