"use client";

import { SegmentedControl } from "@/shared/ui";
import { useTranslations } from "next-intl";
import type { NotesFilter } from "@tg-notes/shared";

const FILTERS: NotesFilter[] = ["all", "personal", "shared"];

export function NotesFilter({
  value,
  onChange,
}: {
  value: NotesFilter;
  onChange: (filter: NotesFilter) => void;
}) {
  const t = useTranslations("notes.filters");
  return <SegmentedControl value={value} onChange={onChange}
    aria-label={t("aria")} className="w-full sm:w-auto"
    options={FILTERS.map(id => ({ id, label: t(id) }))} />;
}
