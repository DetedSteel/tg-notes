"use client";

import { useMemo, useState } from "react";
import { Button, Input } from "@heroui/react";
import { useTranslations } from "next-intl";
import { isItemDone, type NoteItemDto } from "@tg-notes/shared";
import {
  useCreateItem,
  useItems,
  useReorderItem,
} from "@/entities/note-item";
import { PlusIcon } from "@/shared/ui";
import { useItemsContext } from "../model/items-context";
import { ItemRow } from "./item-row";

export function ItemList({
  emptyMessage,
  addPlaceholder,
  filter,
  sort,
  groupBy,
  defaults,
}: {
  emptyMessage: string;
  addPlaceholder: string;
  /** Extra filtering applied on top of the "hide completed" setting. */
  filter?: (item: NoteItemDto) => boolean;
  /** Overrides the manual ordering, for lists that read by date instead. */
  sort?: (a: NoteItemDto, b: NoteItemDto) => number;
  /** Renders a heading above each group of items. */
  groupBy?: (item: NoteItemDto) => { key: string; label: string };
  /** Field values applied to every item created from this list. */
  defaults?: Parameters<ReturnType<typeof useCreateItem>["mutate"]>[0];
}) {
  const t = useTranslations("notes.items");
  const tCommon = useTranslations("common");
  const { noteId, spec, settings, writable } = useItemsContext();
  const itemsQuery = useItems(noteId);
  const createItem = useCreateItem(noteId);
  const reorderItem = useReorderItem(noteId);
  const [draft, setDraft] = useState("");

  const visible = useMemo(() => {
    let rows = itemsQuery.data ?? [];
    if (filter) rows = rows.filter(filter);
    if (settings.hideCompleted) rows = rows.filter((item) => !isItemDone(item));
    if (sort) {
      rows = [...rows].sort(sort);
    } else if (spec.checkbox && !settings.hideCompleted) {
      // Completed work sinks to the bottom but stays visible.
      rows = [...rows].sort(
        (a, b) => Number(isItemDone(a)) - Number(isItemDone(b)),
      );
    }
    return rows;
  }, [itemsQuery.data, filter, sort, settings.hideCompleted, spec.checkbox]);

  const groups = useMemo(() => {
    if (!groupBy) return [{ key: "", label: "", items: visible }];
    const map = new Map<string, { key: string; label: string; items: NoteItemDto[] }>();
    for (const item of visible) {
      const { key, label } = groupBy(item);
      const group = map.get(key) ?? { key, label, items: [] };
      group.items.push(item);
      map.set(key, group);
    }
    return [...map.values()];
  }, [visible, groupBy]);

  const submitDraft = () => {
    const title = draft.trim();
    if (!title || !writable) return;
    setDraft("");
    createItem.mutate({ ...defaults, title });
  };

  const move = (item: NoteItemDto, direction: -1 | 1) => {
    const siblings = visible.filter((row) => row.parentId === item.parentId);
    const index = siblings.findIndex((row) => row.id === item.id);
    const target = index + direction;
    if (target < 0 || target >= siblings.length) return;

    // Moving down means landing after the neighbour; moving up means landing
    // after whatever precedes it.
    const afterId =
      direction === 1
        ? siblings[target].id
        : (siblings[target - 1]?.id ?? null);

    reorderItem.mutate({ itemId: item.id, afterId });
  };

  if (itemsQuery.isLoading) {
    return <p className="m-0 text-muted">{tCommon("loading")}</p>;
  }

  if (itemsQuery.isError) {
    return <p className="m-0 text-danger">{t("loadError")}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-separator px-6 py-8 text-center text-muted">
          {emptyMessage}
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.key} className="flex flex-col gap-2">
            {group.label && (
              <h2 className="m-0 px-1 text-xs font-semibold tracking-wide text-muted uppercase">
                {group.label}
              </h2>
            )}
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {group.items.map((item, index) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  isFirst={index === 0}
                  isLast={index === group.items.length - 1}
                  onMove={(direction) => move(item, direction)}
                />
              ))}
            </ul>
          </section>
        ))
      )}

      {writable && (
        <div className="flex items-center gap-2">
          <Input
            fullWidth
            value={draft}
            aria-label={addPlaceholder}
            placeholder={addPlaceholder}
            className="min-h-11"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                submitDraft();
              }
            }}
          />
          <Button
            isIconOnly
            className="min-h-11 min-w-11 shrink-0"
            aria-label={t("add")}
            isDisabled={!draft.trim()}
            isPending={createItem.isPending}
            onPress={submitDraft}
          >
            <PlusIcon />
          </Button>
        </div>
      )}
    </div>
  );
}
