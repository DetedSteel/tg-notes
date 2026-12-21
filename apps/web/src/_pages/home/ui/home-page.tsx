"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import type { NotesFilter } from "@tg-notes/shared";
import { useAuth } from "@/features/auth-telegram";
import { CreateNoteButton } from "@/features/create-note";
import { NotesFilter as NotesFilterControl } from "@/features/filter-notes";
import { NotesList } from "@/widgets/notes-list";
import { IncomingInvites } from "@/widgets/incoming-invites";
import { AppShell } from "@/widgets/app-shell";

export function HomePage() {
  const t = useTranslations("common");
  const tNotes = useTranslations("notes");
  const { user, loading } = useAuth();
  const router = useRouter();
  const [filter, setFilter] = useState<NotesFilter>("all");

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  if (loading) {
    return (
      <AppShell>
        <p className="m-0 text-muted">{t("loading")}</p>
      </AppShell>
    );
  }

  if (!user) return null;

  return (
    <AppShell>
      <h1 className="mt-0 mb-6 text-2xl font-semibold">{tNotes("workspace")}</h1>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <NotesFilterControl value={filter} onChange={setFilter} />
        <CreateNoteButton />
      </div>
      <IncomingInvites />
      <NotesList filter={filter} />
    </AppShell>
  );
}
