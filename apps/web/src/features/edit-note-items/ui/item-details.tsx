"use client";

import { Dropdown, Input } from "@heroui/react";
import { useTranslations } from "next-intl";
import {
  DEFAULT_COLLECTION_STATUSES,
  type CollectionStatusDef,
  type NoteItemDto,
} from "@tg-notes/shared";
import { useUpdateItem } from "@/entities/note-item";
import { DateTimeField, StarIcon } from "@/shared/ui";
import { memberLabel, useItemsContext } from "../model/items-context";

const BUILT_IN_STATUS_LABELS = DEFAULT_COLLECTION_STATUSES.map(
  (status) => status.label,
) as ("planned" | "active" | "done")[];

/**
 * Built-in statuses store a message key as their label; a status the user added
 * stores the text they typed.
 */
function isBuiltInStatus(
  label: string,
): label is "planned" | "active" | "done" {
  return (BUILT_IN_STATUS_LABELS as string[]).includes(label);
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="text-xs text-muted">{label}</span>
      {children}
    </label>
  );
}

export function ItemDetails({
  item,
  statuses,
}: {
  item: NoteItemDto;
  statuses: CollectionStatusDef[];
}) {
  const t = useTranslations("notes.items");
  const tStatus = useTranslations("notes.items.statuses");
  const { noteId, spec, writable, members, categories } = useItemsContext();
  const updateItem = useUpdateItem(noteId);

  const patch = (payload: Parameters<typeof updateItem.mutate>[0]["payload"]) =>
    updateItem.mutate({ itemId: item.id, payload });

  const assignee = members.find(
    (member) => member.userId === item.assigneeId,
  );
  const category = categories.find((row) => row.id === item.categoryId);
  const statusLabel = (status: CollectionStatusDef) =>
    isBuiltInStatus(status.label) ? tStatus(status.label) : status.label;
  const currentStatus = statuses.find((row) => row.id === item.status);

  return (
    <div className="flex flex-col gap-3">
      {spec.date && (
        <Field label={t("dueLabel")}>
          <DateTimeField
            value={item.dueAt}
            allDay={item.allDay}
            disabled={!writable}
            dateLabel={t("dueDate")}
            timeLabel={t("dueTime")}
            onChange={(iso) => patch({ dueAt: iso })}
          />
        </Field>
      )}

      {spec.date && item.dueAt && writable && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={item.allDay}
            className="size-4"
            onChange={(event) => patch({ allDay: event.target.checked })}
          />
          {t("allDay")}
        </label>
      )}

      {spec.quantity && (
        <div className="flex flex-wrap gap-2">
          <Field label={t("qtyLabel")}>
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              disabled={!writable}
              aria-label={t("qtyLabel")}
              defaultValue={item.data.qty?.toString() ?? ""}
              onBlur={(event) => {
                const value = event.target.value.trim();
                patch({
                  data: { qty: value === "" ? null : Number(value) },
                });
              }}
            />
          </Field>
          <Field label={t("unitLabel")}>
            <Input
              disabled={!writable}
              aria-label={t("unitLabel")}
              defaultValue={item.data.unit ?? ""}
              onBlur={(event) =>
                patch({ data: { unit: event.target.value.trim() || null } })
              }
            />
          </Field>
        </div>
      )}

      {spec.rating && (
        <Field label={t("ratingLabel")}>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                disabled={!writable}
                aria-label={t("rateTo", { value })}
                aria-pressed={(item.data.rating ?? 0) >= value}
                className="flex size-11 items-center justify-center text-accent"
                onClick={() =>
                  patch({
                    data: {
                      rating: item.data.rating === value ? null : value,
                    },
                  })
                }
              >
                <StarIcon
                  className="size-5"
                  filled={(item.data.rating ?? 0) >= value}
                />
              </button>
            ))}
          </div>
        </Field>
      )}

      {spec.rating && (
        <Field label={t("urlLabel")}>
          <Input
            type="url"
            inputMode="url"
            disabled={!writable}
            aria-label={t("urlLabel")}
            placeholder="https://"
            defaultValue={item.data.url ?? ""}
            onBlur={(event) =>
              patch({ data: { url: event.target.value.trim() || null } })
            }
          />
        </Field>
      )}

      {spec.statuses && statuses.length > 0 && writable && (
        <Field label={t("statusLabel")}>
          <Dropdown>
            <Dropdown.Trigger className="min-h-11 w-full justify-between px-3">
              {currentStatus ? statusLabel(currentStatus) : t("statusLabel")}
            </Dropdown.Trigger>
            <Dropdown.Popover>
              <Dropdown.Menu
                aria-label={t("statusLabel")}
                onAction={(key) => patch({ status: String(key) })}
              >
                {statuses.map((status) => (
                  <Dropdown.Item
                    key={status.id}
                    id={status.id}
                    textValue={statusLabel(status)}
                  >
                    {statusLabel(status)}
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
        </Field>
      )}

      {spec.assignee && writable && members.length > 1 && (
        <Field label={t("assigneeLabel")}>
          <div className="flex flex-wrap items-center gap-2">
            <Dropdown>
              <Dropdown.Trigger className="min-h-11 px-3">
                {assignee ? memberLabel(assignee) : t("assigneeNone")}
              </Dropdown.Trigger>
              <Dropdown.Popover>
                <Dropdown.Menu
                  aria-label={t("assigneeLabel")}
                  onAction={(key) =>
                    patch({
                      assigneeId: key === "__none" ? null : String(key),
                    })
                  }
                >
                  <Dropdown.Item id="__none" textValue={t("assigneeNone")}>
                    {t("assigneeNone")}
                  </Dropdown.Item>
                  {members.map((member) => (
                    <Dropdown.Item
                      key={member.userId}
                      id={member.userId}
                      textValue={memberLabel(member)}
                    >
                      {memberLabel(member)}
                    </Dropdown.Item>
                  ))}
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>
          </div>
        </Field>
      )}

      {categories.length > 0 && writable && (
        <Field label={t("categoryLabel")}>
          <Dropdown>
            <Dropdown.Trigger className="min-h-11 px-3">
              {category?.name ?? t("categoryNone")}
            </Dropdown.Trigger>
            <Dropdown.Popover>
              <Dropdown.Menu
                aria-label={t("categoryLabel")}
                onAction={(key) =>
                  patch({
                    categoryId: key === "__none" ? null : String(key),
                  })
                }
              >
                <Dropdown.Item id="__none" textValue={t("categoryNone")}>
                  {t("categoryNone")}
                </Dropdown.Item>
                {categories.map((row) => (
                  <Dropdown.Item key={row.id} id={row.id} textValue={row.name}>
                    {row.name}
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
        </Field>
      )}

      {item.data.url && (
        <a
          href={item.data.url}
          target="_blank"
          rel="noreferrer noopener"
          className="text-sm break-all text-accent"
        >
          {item.data.url}
        </a>
      )}
    </div>
  );
}
