"use client";

import { useMemo, useState } from "react";
import { Button, Input } from "@heroui/react";
import { useTranslations } from "next-intl";
import type { NoteDetailDto } from "@tg-notes/shared";
import { useCreateItem, useItems } from "@/entities/note-item";
import { useRecords } from "@/entities/note-record";
import { PlusIcon } from "@/shared/ui";
import { MetricCard } from "./metric-card";

const WINDOW_DAYS = 90;

export function NoteMetricsBoard({
  note,
  writable,
}: {
  note: NoteDetailDto;
  writable: boolean;
}) {
  const t = useTranslations("notes.metrics");
  const tCommon = useTranslations("common");
  const itemsQuery = useItems(note.id);
  const createItem = useCreateItem(note.id);
  const [draft, setDraft] = useState("");

  const from = useMemo(() => {
    const date = new Date();
    date.setDate(date.getDate() - WINDOW_DAYS);
    return date.toISOString();
  }, []);
  // One query for the whole note beats one per metric; readings of every metric
  // share the limit, hence the raised ceiling.
  const recordsQuery = useRecords(note.id, { from, limit: 1000 });

  const metrics = itemsQuery.data ?? [];
  const records = recordsQuery.data ?? [];

  const submit = () => {
    const title = draft.trim();
    if (!title) return;
    setDraft("");
    createItem.mutate({ title });
  };

  if (itemsQuery.isLoading) {
    return <p className="m-0 text-muted">{tCommon("loading")}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {metrics.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-separator px-6 py-8 text-center text-muted">
          {t("empty")}
        </div>
      ) : (
        metrics.map((metric) => (
          <MetricCard
            key={metric.id}
            noteId={note.id}
            metric={metric}
            records={records.filter((record) => record.itemId === metric.id)}
            writable={writable}
          />
        ))
      )}

      {writable && (
        <div className="flex gap-2">
          <Input
            fullWidth
            value={draft}
            aria-label={t("addPlaceholder")}
            placeholder={t("addPlaceholder")}
            className="min-h-11"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                submit();
              }
            }}
          />
          <Button
            isIconOnly
            className="min-h-11 min-w-11 shrink-0"
            aria-label={t("add")}
            isDisabled={!draft.trim()}
            isPending={createItem.isPending}
            onPress={submit}
          >
            <PlusIcon />
          </Button>
        </div>
      )}
    </div>
  );
}
