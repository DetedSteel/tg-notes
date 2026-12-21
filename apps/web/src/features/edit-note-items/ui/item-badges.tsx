"use client";

import { Chip } from "@heroui/react";
import { useFormatter, useTranslations } from "next-intl";
import { statusesOf, type NoteItemDto } from "@tg-notes/shared";
import { ClockIcon, StarIcon, UserIcon } from "@/shared/ui";
import { memberLabel, useItemsContext } from "../model/items-context";

/** The compact summary line under an item title, so details stay collapsed. */
export function ItemBadges({ item }: { item: NoteItemDto }) {
  const t = useTranslations("notes.items");
  const format = useFormatter();
  const { kind, spec, settings, members, categories } = useItemsContext();

  const assignee = item.assigneeId
    ? members.find((member) => member.userId === item.assigneeId)
    : null;
  const category = item.categoryId
    ? categories.find((row) => row.id === item.categoryId)
    : null;
  const status = spec.statuses
    ? statusesOf(kind, settings).find((row) => row.id === item.status)
    : null;
  const overdue =
    item.dueAt !== null &&
    new Date(item.dueAt).getTime() < Date.now() &&
    item.status !== "done";

  const badges: React.ReactNode[] = [];

  if (spec.quantity && (item.data.qty !== undefined || item.data.unit)) {
    badges.push(
      <span key="qty" className="text-xs text-muted">
        {item.data.qty ?? 1}
        {item.data.unit ? ` ${item.data.unit}` : ""}
      </span>,
    );
  }

  if (status) {
    badges.push(
      <Chip key="status" size="sm" variant="soft">
        <Chip.Label>{status.label}</Chip.Label>
      </Chip>,
    );
  }

  if (spec.rating && item.data.rating) {
    badges.push(
      <span
        key="rating"
        className="flex items-center gap-0.5 text-xs text-muted"
        aria-label={t("ratingLabel")}
      >
        {item.data.rating}
        <StarIcon className="size-3" filled />
      </span>,
    );
  }

  if (spec.date && item.dueAt) {
    badges.push(
      <span
        key="due"
        className={[
          "flex items-center gap-1 text-xs",
          overdue ? "text-danger" : "text-muted",
        ].join(" ")}
      >
        <ClockIcon className="size-3" />
        {format.dateTime(
          new Date(item.dueAt),
          item.allDay
            ? { dateStyle: "short" }
            : { dateStyle: "short", timeStyle: "short" },
        )}
      </span>,
    );
  }

  if (spec.assignee && assignee) {
    badges.push(
      <span
        key="assignee"
        className="flex items-center gap-1 text-xs text-muted"
      >
        <UserIcon className="size-3" />
        {memberLabel(assignee)}
      </span>,
    );
  }

  if (item.data.mood) {
    badges.push(
      <Chip key="mood" size="sm" variant="soft">
        <Chip.Label>{item.data.mood}</Chip.Label>
      </Chip>,
    );
  }

  if (item.data.location) {
    badges.push(
      <span key="location" className="truncate text-xs text-muted">
        {item.data.location}
      </span>,
    );
  }

  if (category) {
    badges.push(
      <Chip key="category" size="sm" variant="soft">
        <Chip.Label>{category.name}</Chip.Label>
      </Chip>,
    );
  }

  if (!badges.length) return null;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
      {badges}
    </div>
  );
}
