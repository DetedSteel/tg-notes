"use client";

import { useMemo, useState } from "react";
import { Button, Dropdown, Input } from "@heroui/react";
import { useTranslations } from "next-intl";
import type { NoteItemDto, NoteRecordDto, TrackPeriod } from "@tg-notes/shared";
import { useDeleteItem, useUpdateItem } from "@/entities/note-item";
import { useCreateRecord, useDeleteRecord } from "@/entities/note-record";
import { ReminderList } from "@/features/schedule-reminder";
import {
  bestStreak,
  checkedDays,
  currentStreak,
  dayKey,
  lastDays,
} from "@/shared/lib/habits";
import { periodRange } from "@/shared/lib/period";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  TrashIcon,
  useConfirmDialog,
} from "@/shared/ui";
import { GRID_DAYS, HabitGrid } from "./habit-grid";

const PERIODS: TrackPeriod[] = ["day", "week", "month"];

export function HabitCard({
  noteId,
  habit,
  records,
  writable,
}: {
  noteId: string;
  habit: NoteItemDto;
  records: NoteRecordDto[];
  writable: boolean;
}) {
  const t = useTranslations("notes.habits");
  const tItems = useTranslations("notes.items");
  const confirm = useConfirmDialog();
  const updateItem = useUpdateItem(noteId);
  const deleteItem = useDeleteItem(noteId);
  const createRecord = useCreateRecord(noteId);
  const deleteRecord = useDeleteRecord(noteId);
  const [open, setOpen] = useState(false);

  const period = habit.data.period ?? "day";
  const target = habit.data.target ?? 1;

  const days = useMemo(() => checkedDays(records), [records]);
  const streak = currentStreak(days);
  const best = useMemo(
    () => bestStreak(days, lastDays(GRID_DAYS)),
    [days],
  );

  const doneThisPeriod = useMemo(() => {
    const { from, to } = periodRange(period);
    return records.filter((record) => {
      const at = new Date(record.occurredAt);
      return at >= from && at < to;
    }).length;
  }, [records, period]);

  const markedToday = days.has(dayKey(new Date()));

  const toggleDay = (date: Date) => {
    if (!writable) return;
    const key = dayKey(date);
    const existing = records.filter(
      (record) => dayKey(new Date(record.occurredAt)) === key,
    );

    if (existing.length > 0) {
      for (const record of existing) deleteRecord.mutate(record.id);
      return;
    }

    // Noon keeps the mark on the intended day even if the clock shifts.
    const at = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      12,
    );
    createRecord.mutate({
      amount: 1,
      itemId: habit.id,
      occurredAt: at.toISOString(),
    });
  };

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-separator bg-surface p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <input
            defaultValue={habit.title}
            disabled={!writable}
            aria-label={tItems("titleLabel")}
            className="w-full bg-transparent text-sm font-semibold outline-none"
            onBlur={(event) => {
              const title = event.target.value.trim();
              if (title && title !== habit.title) {
                updateItem.mutate({ itemId: habit.id, payload: { title } });
              }
            }}
          />
          <p className="m-0 mt-0.5 text-xs text-muted">
            {t("streak", { count: streak })} · {t("best", { count: best })} ·{" "}
            {t("progress", { done: doneThisPeriod, target })}
          </p>
        </div>

        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          className="min-h-11 min-w-11 shrink-0"
          aria-label={open ? tItems("collapse") : tItems("expand")}
          aria-expanded={open}
          onPress={() => setOpen((value) => !value)}
        >
          {open ? <ChevronUpIcon /> : <ChevronDownIcon />}
        </Button>
      </div>

      <HabitGrid
        days={days}
        color={habit.data.color}
        writable={writable}
        onToggle={toggleDay}
      />

      {writable && (
        <Button
          size="sm"
          variant={markedToday ? "primary" : "outline"}
          className="min-h-11 w-fit"
          aria-pressed={markedToday}
          onPress={() => toggleDay(new Date())}
        >
          {markedToday ? t("markedToday") : t("markToday")}
        </Button>
      )}

      {open && (
        <div className="flex flex-col gap-3 border-t border-separator pt-3">
          {writable && (
            <div className="flex flex-wrap gap-2">
              <label className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-xs text-muted">{t("periodLabel")}</span>
                <Dropdown>
                  <Dropdown.Trigger className="min-h-11 w-full justify-between px-3">
                    {t(`periods.${period}`)}
                  </Dropdown.Trigger>
                  <Dropdown.Popover>
                    <Dropdown.Menu
                      aria-label={t("periodLabel")}
                      onAction={(key) =>
                        updateItem.mutate({
                          itemId: habit.id,
                          payload: { data: { period: key as TrackPeriod } },
                        })
                      }
                    >
                      {PERIODS.map((option) => (
                        <Dropdown.Item
                          key={option}
                          id={option}
                          textValue={t(`periods.${option}`)}
                        >
                          {t(`periods.${option}`)}
                        </Dropdown.Item>
                      ))}
                    </Dropdown.Menu>
                  </Dropdown.Popover>
                </Dropdown>
              </label>

              <label className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-xs text-muted">{t("targetLabel")}</span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  aria-label={t("targetLabel")}
                  defaultValue={target.toString()}
                  onBlur={(event) => {
                    const next = Number(event.target.value);
                    if (!Number.isInteger(next) || next < 1) return;
                    updateItem.mutate({
                      itemId: habit.id,
                      payload: { data: { target: next } },
                    });
                  }}
                />
              </label>
            </div>
          )}

          <ReminderList
            noteId={noteId}
            itemId={habit.id}
            writable={writable}
            allowLeadTime={false}
          />

          {writable && (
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
                deleteItem.mutate(habit.id);
              }}
            >
              <TrashIcon />
              <span className="ml-1">{tItems("delete")}</span>
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
