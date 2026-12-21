"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@heroui/react";
import { useTranslations } from "next-intl";
import {
  CATEGORY_KINDS,
  categoryColor,
  isCategoryKind,
  recordKind,
  type CategoryKind,
  type NoteAccountDto,
  type NoteCategoryDto,
  type NoteRecordDto,
} from "@tg-notes/shared";
import { useCreateRecord, useUpdateRecord } from "@/entities/note-record";
import { CategoryMark, useCategoryLabel } from "@/entities/note-category";
import { useAccountLabel } from "@/entities/note-account";
import { DateField, SegmentedControl } from "@/shared/ui";
import { getApiErrorMessage } from "@/shared/api/http";

export function AddRecordForm({
  noteId,
  categories,
  accounts,
  currency,
  initialKind = "expense",
  record,
}: {
  noteId: string;
  categories: NoteCategoryDto[];
  accounts: NoteAccountDto[];
  currency: string;
  initialKind?: CategoryKind;
  record?: NoteRecordDto;
}) {
  const t = useTranslations("notes.finance");
  const router = useRouter();
  const categoryLabel = useCategoryLabel();
  const accountLabel = useAccountLabel();
  const createRecord = useCreateRecord(noteId);
  const updateRecord = useUpdateRecord(noteId);
  const editing = Boolean(record);
  const interestRecord = record?.source === "interest";

  const [kind, setKind] = useState<CategoryKind>(
    record ? recordKind(record.amount) : initialKind,
  );
  const [amount, setAmount] = useState(() =>
    record ? amountInputValue(record.amount) : "",
  );
  const [categoryId, setCategoryId] = useState<string | null>(
    record?.categoryId ?? null,
  );
  const [accountId, setAccountId] = useState<string | null>(
    record?.accountId ?? null,
  );
  const [comment, setComment] = useState(record?.comment ?? "");
  const [occurredAt, setOccurredAt] = useState<string | null>(
    record?.occurredAt ?? new Date().toISOString(),
  );

  useEffect(() => {
    if (editing) return;
    setKind(initialKind);
  }, [editing, initialKind]);

  useEffect(() => {
    if (!accounts.length) return;
    setAccountId((current) =>
      current && accounts.some((row) => row.id === current)
        ? current
        : accounts[0].id,
    );
  }, [accounts]);

  const matching = useMemo(
    () => categories.filter((category) => category.kind === kind),
    [categories, kind],
  );

  useEffect(() => {
    setCategoryId((current) =>
      current && matching.some((row) => row.id === current) ? current : null,
    );
  }, [matching]);

  const parsed = Number(amount.replace(",", "."));
  const valid =
    amount.trim() !== "" &&
    Number.isFinite(parsed) &&
    parsed > 0 &&
    (accounts.length === 0 || accountId !== null);
  const saving = editing ? updateRecord : createRecord;

  const submit = () => {
    if (!valid) return;
    const payload = {
      amount: parsed,
      kind: interestRecord ? "income" : kind,
      categoryId,
      accountId,
      comment: comment.trim() || null,
      occurredAt: occurredAt ?? undefined,
    };
    const onSuccess = () => router.push(`/notes/${noteId}`);
    if (record) {
      updateRecord.mutate({ recordId: record.id, payload }, { onSuccess });
      return;
    }
    createRecord.mutate(payload, { onSuccess });
  };

  return (
    <section className="flex flex-col gap-4">
      {interestRecord ? (
        <p className="m-0 text-sm text-muted">{t("interestEditHint")}</p>
      ) : (
        <SegmentedControl
          aria-label={t("kind")}
          size="md"
          className="w-full"
          value={kind}
          options={CATEGORY_KINDS.map((option) => ({
            id: option,
            label: t(option),
          }))}
          onChange={setKind}
        />
      )}

      <Input
        fullWidth
        type="text"
        inputMode="decimal"
        aria-label={t("amount")}
        placeholder={`${t("amount")}, ${currency}`}
        className="min-h-12 text-lg"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            submit();
          }
        }}
      />

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
          {t("category")}
        </legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <button
            type="button"
            aria-pressed={categoryId === null}
            className={`flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-center text-xs transition-colors duration-150 ${
              categoryId === null
                ? "border-accent bg-accent/10"
                : "border-separator bg-surface hover:border-accent hover:bg-accent/10"
            }`}
            onClick={() => setCategoryId(null)}
          >
            <span className="size-9 rounded-full bg-muted/30" aria-hidden />
            <span className="line-clamp-2">{t("noCategory")}</span>
          </button>
          {matching.map((category, index) => {
            const selected = categoryId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={selected}
                className={`flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-center text-xs transition-colors duration-150 ${
                  selected
                    ? "border-accent bg-accent/10"
                    : "border-separator bg-surface hover:border-accent hover:bg-accent/10"
                }`}
                onClick={() => setCategoryId(category.id)}
              >
                <CategoryMark
                  category={{
                    color: categoryColor(category, index),
                    icon: category.icon,
                  }}
                />
                <span className="line-clamp-2">
                  {categoryLabel(category.name)}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {accounts.length > 0 && (
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
            {t("account")}
          </legend>
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
            {accounts.map((account) => (
              <Button
                key={account.id}
                size="sm"
                variant={accountId === account.id ? "primary" : "outline"}
                className="min-h-11 shrink-0"
                aria-pressed={accountId === account.id}
                onPress={() => setAccountId(account.id)}
              >
                {accountLabel(account.name)}
              </Button>
            ))}
          </div>
        </fieldset>
      )}

      <DateField
        value={occurredAt}
        ariaLabel={t("date")}
        className="min-w-0"
        onChange={setOccurredAt}
      />

      <Input
        fullWidth
        aria-label={t("comment")}
        placeholder={t("comment")}
        className="min-h-11"
        value={comment}
        onChange={(event) => setComment(event.target.value)}
      />

      {saving.isError && (
        <p className="m-0 text-sm text-danger">
          {getApiErrorMessage(saving.error, t("loadError"))}
        </p>
      )}

      <Button
        className="min-h-12"
        isDisabled={!valid}
        isPending={saving.isPending}
        onPress={submit}
      >
        {editing
          ? t("saveChanges")
          : kind === "income"
            ? t("saveIncome")
            : t("saveExpense")}
      </Button>
    </section>
  );
}

export function parseKindParam(value: string | null): CategoryKind {
  return isCategoryKind(value) ? value : "expense";
}

function amountInputValue(amount: number) {
  return String(Number(Math.abs(amount).toFixed(2)));
}
