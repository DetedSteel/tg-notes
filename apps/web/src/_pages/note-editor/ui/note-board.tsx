"use client";

import dynamic from "next/dynamic";
import type { NoteDetailDto } from "@tg-notes/shared";
import { NoteTextBoard } from "@/widgets/note-text-board";
import { NoteTodoBoard } from "@/widgets/note-todo-board";
import { NoteShoppingBoard } from "@/widgets/note-shopping-board";
import { NoteEventsBoard } from "@/widgets/note-events-board";
import { NoteCollectionBoard } from "@/widgets/note-collection-board";
import { NoteJournalBoard } from "@/widgets/note-journal-board";
import { NoteHabitsBoard } from "@/widgets/note-habits-board";

// The charting library is heavy and only two templates draw charts, so they are
// split out of the bundle every other note would otherwise pay for.
const NoteFinanceBoard = dynamic(
  () => import("@/widgets/note-finance-board").then((m) => m.NoteFinanceBoard),
  { ssr: false },
);
const NoteMetricsBoard = dynamic(
  () => import("@/widgets/note-metrics-board").then((m) => m.NoteMetricsBoard),
  { ssr: false },
);

/**
 * Picks the board for the note's template. Lives on the pages layer because a
 * widget may not import a sibling widget.
 */
export function NoteBoard({
  note,
  writable,
}: {
  note: NoteDetailDto;
  writable: boolean;
}) {
  switch (note.kind) {
    case "todo":
      return <NoteTodoBoard note={note} writable={writable} />;
    case "shopping":
      return <NoteShoppingBoard note={note} writable={writable} />;
    case "events":
      return <NoteEventsBoard note={note} writable={writable} />;
    case "collection":
      return <NoteCollectionBoard note={note} writable={writable} />;
    case "journal":
      return <NoteJournalBoard note={note} writable={writable} />;
    case "finance":
      return <NoteFinanceBoard note={note} writable={writable} />;
    case "metrics":
      return <NoteMetricsBoard note={note} writable={writable} />;
    case "habits":
      return <NoteHabitsBoard note={note} writable={writable} />;
    case "text":
    default:
      return <NoteTextBoard note={note} writable={writable} />;
  }
}
