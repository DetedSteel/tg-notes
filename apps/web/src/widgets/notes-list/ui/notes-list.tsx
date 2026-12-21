"use client";

import { useTranslations } from "next-intl";
import type { NotesFilter } from "@tg-notes/shared";
import { NoteCard, useNotes } from "@/entities/note";

export function NotesList({ filter }: { filter: NotesFilter }) {
  const t = useTranslations("notes.list");
  const tCommon = useTranslations("common");
  const notesQuery = useNotes(filter);

  if (notesQuery.isLoading) {
    return <p className="m-0 text-muted">{tCommon("loading")}</p>;
  }

  if (notesQuery.isError) {
    return <p className="m-0 text-danger">{t("loadError")}</p>;
  }

  const notes = notesQuery.data ?? [];

  if (notes.length === 0) {
    const emptyKey =
      filter === "personal"
        ? "emptyPersonal"
        : filter === "shared"
          ? "emptyShared"
          : "empty";

    return (
      <div className="rounded-2xl border border-dashed border-separator px-6 py-8 text-center text-muted">
        {t(emptyKey)}
      </div>
    );
  }

  return (
    <ul className="m-0 flex list-none flex-col overflow-hidden rounded-2xl border border-separator bg-surface p-0">
      {notes.map((note) => (
        <li key={note.id} className="border-b border-separator last:border-b-0">
          <NoteCard note={note} />
        </li>
      ))}
    </ul>
  );
}
