"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import {
  ITEM_STATUS_DONE,
  ITEM_STATUS_OPEN,
  isItemDone,
  statusesOf,
  type NoteItemDto,
} from "@tg-notes/shared";
import { useDeleteItem, useUpdateItem } from "@/entities/note-item";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  TrashIcon,
  useConfirmDialog,
} from "@/shared/ui";
import { useItemsContext } from "../model/items-context";
import { ItemBodyEditor } from "./item-body-editor";
import { ItemDetails } from "./item-details";
import { ItemBadges } from "./item-badges";

export function ItemRow({
  item,
  isFirst,
  isLast,
  onMove,
}: {
  item: NoteItemDto;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: -1 | 1) => void;
}) {
  const t = useTranslations("notes.items");
  const { noteId, kind, spec, settings, writable, renderItemExtras } =
    useItemsContext();
  const confirm = useConfirmDialog();
  const updateItem = useUpdateItem(noteId);
  const deleteItem = useDeleteItem(noteId);

  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState(item.title);
  const committedTitle = useRef(item.title);

  useEffect(() => {
    // Adopt remote edits only when this row is not being typed into.
    if (item.title !== committedTitle.current) {
      committedTitle.current = item.title;
      setTitle(item.title);
    }
  }, [item.title]);

  const done = isItemDone(item);
  const statuses = statusesOf(kind, settings);

  const commitTitle = () => {
    const next = title.trim();
    if (!writable || next === committedTitle.current) return;
    committedTitle.current = next;
    updateItem.mutate({ itemId: item.id, payload: { title: next } });
  };

  const toggleDone = () => {
    if (!writable) return;
    updateItem.mutate({
      itemId: item.id,
      payload: { status: done ? ITEM_STATUS_OPEN : ITEM_STATUS_DONE },
    });
  };

  const expandable =
    spec.body ||
    spec.date ||
    spec.assignee ||
    spec.rating ||
    spec.quantity ||
    spec.statuses ||
    Boolean(renderItemExtras);

  return (
    <li
      className={[
        "rounded-2xl border border-separator bg-surface transition-colors",
        done ? "opacity-70" : "",
      ].join(" ")}
    >
      <div className="flex items-start gap-1 p-2">
        {spec.checkbox && (
          <button
            type="button"
            role="checkbox"
            aria-checked={done}
            aria-label={t("toggleDone")}
            disabled={!writable}
            onClick={toggleDone}
            className="flex size-11 shrink-0 items-center justify-center"
          >
            <span
              className={[
                "flex size-5 items-center justify-center rounded-md border-2 transition-colors",
                done
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-separator",
              ].join(" ")}
            >
              {done && (
                <svg viewBox="0 0 24 24" className="size-3.5" aria-hidden>
                  <path
                    d="M5 13l4 4 10-10"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </span>
          </button>
        )}

        <div className="min-w-0 flex-1 py-1.5">
          <input
            value={title}
            disabled={!writable}
            aria-label={t("titleLabel")}
            placeholder={t("titlePlaceholder")}
            className={[
              "w-full min-w-0 bg-transparent text-sm outline-none",
              done ? "text-muted line-through" : "text-foreground",
            ].join(" ")}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={commitTitle}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
          <ItemBadges item={item} />
        </div>

        <div className="flex shrink-0 items-center">
          {expandable && (
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              className="min-h-11 min-w-11"
              aria-label={expanded ? t("collapse") : t("expand")}
              aria-expanded={expanded}
              onPress={() => setExpanded((open) => !open)}
            >
              {expanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
            </Button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="flex flex-col gap-3 border-t border-separator p-3">
          <ItemDetails item={item} statuses={statuses} />

          {spec.body && (
            <ItemBodyEditor
              value={item.body}
              writable={writable}
              onSave={(doc) =>
                updateItem.mutate({ itemId: item.id, payload: { body: doc } })
              }
            />
          )}

          {renderItemExtras?.(item)}

          {writable && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {spec.reorder ? (
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-11"
                    isDisabled={isFirst}
                    onPress={() => onMove(-1)}
                  >
                    {t("moveUp")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-11"
                    isDisabled={isLast}
                    onPress={() => onMove(1)}
                  >
                    {t("moveDown")}
                  </Button>
                </div>
              ) : (
                <span />
              )}

              <Button
                size="sm"
                variant="danger"
                className="min-h-11"
                isPending={deleteItem.isPending}
                onPress={async () => {
                  const ok = await confirm({
                    title: t("deleteConfirm"),
                  });
                  if (!ok) return;
                  deleteItem.mutate(item.id);
                }}
              >
                <TrashIcon />
                <span className="ml-1">{t("delete")}</span>
              </Button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
