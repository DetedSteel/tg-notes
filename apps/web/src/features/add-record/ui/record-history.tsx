"use client";

import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { useFormatter, useTranslations } from "next-intl";
import {
  categoryColor,
  recordKind,
  type NoteAccountDto,
  type NoteCategoryDto,
  type NoteMemberDto,
} from "@tg-notes/shared";
import {
  useDeleteRecord,
  useRecords,
  type RecordRange,
} from "@/entities/note-record";
import { CategoryMark, useCategoryLabel } from "@/entities/note-category";
import { useAccountLabel } from "@/entities/note-account";
import { memberLabel } from "@/shared/lib/member";
import { TrashIcon, useConfirmDialog } from "@/shared/ui";

export function RecordHistory({
  noteId,
  categories,
  accounts,
  members,
  currency,
  range,
  writable,
}: {
  noteId: string;
  categories: NoteCategoryDto[];
  accounts: NoteAccountDto[];
  members: NoteMemberDto[];
  currency: string;
  range: RecordRange;
  writable: boolean;
}) {
  const t = useTranslations("notes.finance");
  const tCommon = useTranslations("common");
  const format = useFormatter();
  const router = useRouter();
  const confirm = useConfirmDialog();
  const categoryLabel = useCategoryLabel();
  const accountLabel = useAccountLabel();
  const recordsQuery = useRecords(noteId, range);
  const deleteRecord = useDeleteRecord(noteId);

  if (recordsQuery.isLoading) {
    return <p className="m-0 text-muted">{tCommon("loading")}</p>;
  }

  if (recordsQuery.isError) {
    return <p className="m-0 text-danger">{t("loadError")}</p>;
  }

  const records = recordsQuery.data ?? [];

  if (!records.length) {
    return (
      <div className="rounded-2xl border border-dashed border-separator px-6 py-8 text-center text-muted">
        {range.kind === "income" ? t("emptyIncome") : t("emptyExpense")}
      </div>
    );
  }

  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {records.map((record) => {
        const index = categories.findIndex(
          (row) => row.id === record.categoryId,
        );
        const category = index === -1 ? null : categories[index];
        const account = accounts.find((row) => row.id === record.accountId);
        const author =
          members.length > 1
            ? members.find((row) => row.userId === record.createdById)
            : undefined;
        const kind = recordKind(record.amount);
        const absolute = Math.abs(record.amount);
        const canEdit = writable;

        const meta = [
          format.dateTime(new Date(record.occurredAt), { dateStyle: "short" }),
          record.comment && category ? categoryLabel(category.name) : null,
          account ? accountLabel(account.name) : null,
          author ? memberLabel(author) : null,
        ].filter(Boolean);

        const body = (
          <>
            {category ? (
              <CategoryMark
                category={{
                  color: categoryColor(category, index),
                  icon: category.icon,
                }}
                className="size-9"
              />
            ) : (
              <span
                aria-hidden
                className="size-9 shrink-0 rounded-full"
                style={{ background: "var(--muted)" }}
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="m-0 truncate text-sm">
                {record.source === "interest"
                  ? t("interestIncome")
                  : record.comment ||
                    (category ? categoryLabel(category.name) : t("noCategory"))}
              </p>
              <p className="m-0 truncate text-xs text-muted">
                {meta.join(" · ")}
              </p>
            </div>
            <span
              className="shrink-0 text-sm font-semibold tabular-nums"
              style={{
                color:
                  kind === "income" ? "var(--success)" : "var(--danger)",
              }}
            >
              {`${kind === "income" ? "+" : "−"}${format.number(absolute, {
                style: "currency",
                currency,
                maximumFractionDigits: 2,
              })}`}
            </span>
          </>
        );

        return (
          <li
            key={record.id}
            className="flex items-center gap-1 rounded-xl bg-surface pr-1"
          >
            {canEdit ? (
              <button
                type="button"
                className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left transition-colors duration-150 hover:bg-separator"
                title={t("editRecord")}
                onClick={() =>
                  router.push(`/notes/${noteId}/records/${record.id}`)
                }
              >
                {body}
              </button>
            ) : (
              <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-3 py-2">
                {body}
              </div>
            )}
            {writable && (
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                className="min-h-11 min-w-11 shrink-0 text-danger"
                aria-label={tCommon("confirm.delete")}
                onPress={async () => {
                  const ok = await confirm({
                    title: t("deleteConfirm"),
                  });
                  if (!ok) return;
                  deleteRecord.mutate(record.id);
                }}
              >
                <TrashIcon />
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
