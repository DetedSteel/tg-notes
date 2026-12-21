"use client";

import { useMemo, useState } from "react";
import { Button, Input } from "@heroui/react";
import { useFormatter, useTranslations } from "next-intl";
import type { NoteItemDto, NoteRecordDto } from "@tg-notes/shared";
import { useDeleteItem, useUpdateItem } from "@/entities/note-item";
import { useCreateRecord } from "@/entities/note-record";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  PlusIcon,
  TrashIcon,
  useConfirmDialog,
} from "@/shared/ui";
import { LineSeriesChart, type ChartPoint } from "@/shared/ui/chart";

export function MetricCard({
  noteId,
  metric,
  records,
  writable,
}: {
  noteId: string;
  metric: NoteItemDto;
  records: NoteRecordDto[];
  writable: boolean;
}) {
  const t = useTranslations("notes.metrics");
  const tItems = useTranslations("notes.items");
  const format = useFormatter();
  const confirm = useConfirmDialog();
  const updateItem = useUpdateItem(noteId);
  const deleteItem = useDeleteItem(noteId);
  const createRecord = useCreateRecord(noteId);

  const [value, setValue] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const points: ChartPoint[] = useMemo(
    () =>
      [...records]
        .sort(
          (a, b) =>
            new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
        )
        .map((record) => ({
          label: format.dateTime(new Date(record.occurredAt), {
            day: "2-digit",
            month: "2-digit",
          }),
          value: record.amount,
        })),
    [records, format],
  );

  const latest = points.at(-1)?.value ?? null;
  const previous = points.at(-2)?.value ?? null;
  const delta = latest !== null && previous !== null ? latest - previous : null;
  const unit = metric.data.unit ?? "";

  const parsed = Number(value.replace(",", "."));
  const valid = value.trim() !== "" && Number.isFinite(parsed);

  const submit = () => {
    if (!valid) return;
    setValue("");
    createRecord.mutate({ amount: parsed, itemId: metric.id });
  };

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-separator bg-surface p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <input
            defaultValue={metric.title}
            disabled={!writable}
            aria-label={tItems("titleLabel")}
            className="w-full bg-transparent text-sm font-semibold outline-none"
            onBlur={(event) => {
              const title = event.target.value.trim();
              if (title && title !== metric.title) {
                updateItem.mutate({ itemId: metric.id, payload: { title } });
              }
            }}
          />
          <p className="m-0 mt-0.5 text-xs text-muted">
            {latest !== null
              ? `${format.number(latest, { maximumFractionDigits: 2 })}${unit ? ` ${unit}` : ""}`
              : t("noReadings")}
            {delta !== null && delta !== 0 && (
              <span className={delta > 0 ? "text-accent" : "text-danger"}>
                {" "}
                {delta > 0 ? "+" : ""}
                {format.number(delta, { maximumFractionDigits: 2 })}
              </span>
            )}
          </p>
        </div>

        {writable && (
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            className="min-h-11 min-w-11 shrink-0"
            aria-label={settingsOpen ? tItems("collapse") : tItems("expand")}
            aria-expanded={settingsOpen}
            onPress={() => setSettingsOpen((open) => !open)}
          >
            {settingsOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
          </Button>
        )}
      </div>

      {points.length > 1 && (
        <LineSeriesChart
          points={points}
          color={metric.data.color}
          goal={metric.data.goal}
          formatValue={(input) =>
            `${format.number(input, { maximumFractionDigits: 2 })}${unit ? ` ${unit}` : ""}`
          }
        />
      )}

      {writable && (
        <div className="flex gap-2">
          <Input
            fullWidth
            type="text"
            inputMode="decimal"
            aria-label={t("newReading")}
            placeholder={unit ? `${t("newReading")}, ${unit}` : t("newReading")}
            className="min-h-11"
            value={value}
            onChange={(event) => setValue(event.target.value)}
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
            aria-label={t("addReading")}
            isDisabled={!valid}
            isPending={createRecord.isPending}
            onPress={submit}
          >
            <PlusIcon />
          </Button>
        </div>
      )}

      {settingsOpen && writable && (
        <div className="flex flex-col gap-2 border-t border-separator pt-3">
          <div className="flex flex-wrap gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-xs text-muted">{t("unit")}</span>
              <Input
                defaultValue={unit}
                aria-label={t("unit")}
                onBlur={(event) =>
                  updateItem.mutate({
                    itemId: metric.id,
                    payload: {
                      data: { unit: event.target.value.trim() || null },
                    },
                  })
                }
              />
            </label>
            <label className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-xs text-muted">{t("goal")}</span>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                aria-label={t("goal")}
                defaultValue={metric.data.goal?.toString() ?? ""}
                onBlur={(event) => {
                  const next = event.target.value.trim();
                  updateItem.mutate({
                    itemId: metric.id,
                    payload: {
                      data: { goal: next === "" ? null : Number(next) },
                    },
                  });
                }}
              />
            </label>
          </div>

          <Button
            size="sm"
            variant="danger"
            className="min-h-11 w-fit"
            isPending={deleteItem.isPending}
            onPress={async () => {
              const ok = await confirm({
                title: t("deleteConfirm"),
              });
              if (!ok) return;
              deleteItem.mutate(metric.id);
            }}
          >
            <TrashIcon />
            <span className="ml-1">{tItems("delete")}</span>
          </Button>
        </div>
      )}
    </section>
  );
}
