"use client";

import { useTranslations } from "next-intl";
import type { NoteItemDto } from "@tg-notes/shared";
import { useUpdateItem } from "@/entities/note-item";

const MOODS = ["great", "good", "okay", "low", "bad"] as const;
const FACES: Record<(typeof MOODS)[number], string> = {
  great: "😄",
  good: "🙂",
  okay: "😐",
  low: "🙁",
  bad: "😞",
};

export function MoodPicker({
  noteId,
  item,
  writable,
}: {
  noteId: string;
  item: NoteItemDto;
  writable: boolean;
}) {
  const t = useTranslations("notes.journal");
  const tMood = useTranslations("notes.journal.moods");
  const updateItem = useUpdateItem(noteId);

  if (!writable && !item.data.mood) return null;

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted">{t("mood")}</span>
      <div className="flex gap-1" role="group" aria-label={t("mood")}>
        {MOODS.map((mood) => {
          const active = item.data.mood === mood;
          return (
            <button
              key={mood}
              type="button"
              disabled={!writable}
              aria-label={tMood(mood)}
              aria-pressed={active}
              className={[
                "flex size-11 items-center justify-center rounded-xl border text-lg transition-colors",
                active
                  ? "border-accent bg-accent/10"
                  : "border-separator bg-background",
              ].join(" ")}
              onClick={() =>
                updateItem.mutate({
                  itemId: item.id,
                  payload: { data: { mood: active ? null : mood } },
                })
              }
            >
              {FACES[mood]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
