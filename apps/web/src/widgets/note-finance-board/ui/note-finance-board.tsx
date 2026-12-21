"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { useFormatter, useTranslations } from "next-intl";
import {
  CATEGORY_KINDS,
  RECORD_GROUP_BY,
  categoryColor,
  CATEGORY_COLORS,
  type CategoryKind,
  type NoteDetailDto,
  type RecordGroupBy,
} from "@tg-notes/shared";
import {
  CategoryMark,
  useCategories,
  useCategoryLabel,
} from "@/entities/note-category";
import { useAccounts } from "@/entities/note-account";
import { useRecordSummary } from "@/entities/note-record";
import { RecordHistory } from "@/features/add-record";
import { ManageCategories } from "@/features/manage-categories";
import {
  ManageAccounts,
  useAccountBalances,
} from "@/features/manage-accounts";
import {
  BarSeriesChart,
  DonutChart,
  type BarSeries,
  type ChartPoint,
  type ChartSlice,
} from "@/shared/ui/chart";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  SegmentedControl,
} from "@/shared/ui";
import { memberLabel } from "@/shared/lib/member";
import { periodRange, toRange } from "@/shared/lib/period";
import { AccountCards } from "./account-cards";
import { FilterRow, type FilterOption } from "./filter-row";

export function NoteFinanceBoard({
  note,
  writable,
}: {
  note: NoteDetailDto;
  writable: boolean;
}) {
  const t = useTranslations("notes.finance");
  const tCommon = useTranslations("common");
  const format = useFormatter();
  const router = useRouter();
  const categoryLabel = useCategoryLabel();

  const [kind, setKind] = useState<CategoryKind>("expense");
  const [unit, setUnit] = useState<RecordGroupBy>("month");
  const [offset, setOffset] = useState(0);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [memberId, setMemberId] = useState<string | null>(null);

  const currency = note.settings.currency ?? "RUB";
  const period = useMemo(() => periodRange(unit, offset), [unit, offset]);
  const periodOnly = useMemo(() => toRange(period), [period]);

  const rangeFilters = useMemo(
    () => ({
      ...periodOnly,
      ...(accountId ? { accountId } : {}),
      ...(memberId ? { createdById: memberId } : {}),
    }),
    [periodOnly, accountId, memberId],
  );

  const expenseRange = useMemo(
    () => ({ ...rangeFilters, kind: "expense" as const }),
    [rangeFilters],
  );
  const incomeRange = useMemo(
    () => ({ ...rangeFilters, kind: "income" as const }),
    [rangeFilters],
  );

  const categoriesQuery = useCategories(note.id);
  const categories = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );
  const accountsQuery = useAccounts(note.id);
  const accounts = useMemo(() => accountsQuery.data ?? [], [accountsQuery.data]);
  const { remainingOf } = useAccountBalances(note.id, accounts.length > 0);

  const expenseQuery = useRecordSummary(note.id, expenseRange, "day");
  const incomeQuery = useRecordSummary(note.id, incomeRange, "day");
  const summaryQuery = kind === "income" ? incomeQuery : expenseQuery;
  const summary = summaryQuery.data;
  const unfiltered = useRecordSummary(
    note.id,
    { ...periodOnly, kind },
    "day",
  ).data;

  const range = useMemo(
    () => ({ ...rangeFilters, kind }),
    [rangeFilters, kind],
  );

  const money = useCallback(
    (value: number) =>
      format.number(value, {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }),
    [format, currency],
  );

  const memberOptions: FilterOption[] = useMemo(
    () =>
      note.members.map((member) => ({
        id: member.userId,
        label: memberLabel(member),
        hint: money(
          unfiltered?.byMember.find((row) => row.userId === member.userId)
            ?.total ?? 0,
        ),
      })),
    [note.members, unfiltered, money],
  );

  const slices: ChartSlice[] = useMemo(() => {
    if (!summary) return [];
    return summary.byCategory
      .filter((row) => row.total > 0)
      .map((row) => {
        const index = categories.findIndex(
          (category) => category.id === row.categoryId,
        );
        const category = index === -1 ? null : categories[index];
        return {
          id: row.categoryId ?? "none",
          label: category ? categoryLabel(category.name) : t("noCategory"),
          value: row.total,
          color: category
            ? categoryColor(category, index)
            : "var(--muted, #8e8e93)",
        };
      });
  }, [summary, categories, categoryLabel, t]);

  const bars: ChartPoint[] = useMemo(() => {
    if (unit === "day") return [];
    const expenseBuckets = expenseQuery.data?.buckets ?? [];
    const incomeBuckets = incomeQuery.data?.buckets ?? [];
    const byPeriod = new Map<
      string,
      { label: string; income: number; expense: number }
    >();
    const add = (
      bucket: { period: string; total: number },
      field: "income" | "expense",
    ) => {
      const current = byPeriod.get(bucket.period) ?? {
        label: format.dateTime(new Date(bucket.period), {
          day: "2-digit",
          month: unit === "month" ? undefined : "2-digit",
        }),
        income: 0,
        expense: 0,
      };
      current[field] = bucket.total;
      byPeriod.set(bucket.period, current);
    };
    for (const bucket of incomeBuckets) add(bucket, "income");
    for (const bucket of expenseBuckets) add(bucket, "expense");
    return [...byPeriod.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([, point]) => ({
        ...point,
        net: point.income - point.expense,
      }));
  }, [expenseQuery.data, incomeQuery.data, unit, format]);

  const barSeries: BarSeries[] = useMemo(
    () => [
      { dataKey: "income", label: t("income"), color: CATEGORY_COLORS[2] },
      { dataKey: "expense", label: t("expense"), color: CATEGORY_COLORS[1] },
      { dataKey: "net", label: t("net") },
    ],
    [t],
  );

  const periodLabel = format.dateTimeRange(
    period.from,
    new Date(period.to.getTime() - 1),
    { dateStyle: "medium" },
  );

  return (
    <div className="flex flex-col gap-4">
      {writable && (
        <Button
          className="min-h-12"
          onPress={() =>
            router.push(`/notes/${note.id}/add?kind=${kind}`)
          }
        >
          <PlusIcon />
          {t("addOperation")}
        </Button>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <SegmentedControl
            aria-label={t("kind")}
            value={kind}
            options={CATEGORY_KINDS.map((option) => ({
              id: option,
              label: t(option),
            }))}
            onChange={setKind}
          />
          <SegmentedControl
            aria-label={t("period.month")}
            value={unit}
            options={RECORD_GROUP_BY.map((option) => ({
              id: option,
              label: t(`period.${option}`),
            }))}
            onChange={(next) => {
              setUnit(next);
              setOffset(0);
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button
            isIconOnly
            size="sm"
            variant="outline"
            className="inline-flex size-11 min-h-11 min-w-11 items-center justify-center rounded-full p-0"
            aria-label={t("range.prev")}
            onPress={() => setOffset((value) => value - 1)}
          >
            <ChevronLeftIcon />
          </Button>
          <span className="min-w-0 flex-1 truncate text-center text-sm text-muted">
            {periodLabel}
          </span>
          <Button
            isIconOnly
            size="sm"
            variant="outline"
            className="inline-flex size-11 min-h-11 min-w-11 items-center justify-center rounded-full p-0"
            aria-label={t("range.next")}
            isDisabled={offset >= 0}
            onPress={() => setOffset((value) => Math.min(0, value + 1))}
          >
            <ChevronRightIcon />
          </Button>
        </div>

        {accounts.length > 0 && (
          <AccountCards
            accounts={accounts}
            selectedId={accountId}
            remainingOf={remainingOf}
            formatMoney={money}
            onChange={setAccountId}
          />
        )}

        {note.members.length > 1 && (
          <FilterRow
            label={t("filterByMember")}
            allLabel={t("allMembers")}
            options={memberOptions}
            value={memberId}
            onChange={setMemberId}
          />
        )}
      </div>

      {summaryQuery.isLoading ? (
        <p className="m-0 text-muted">{tCommon("loading")}</p>
      ) : summaryQuery.isError ? (
        <p className="m-0 text-danger">{t("loadError")}</p>
      ) : (
        <>
          <section className="rounded-2xl border border-separator bg-surface p-3">
            {slices.length ? (
              <>
                <DonutChart
                  slices={slices}
                  formatValue={money}
                  centerValue={money(summary?.total ?? 0)}
                  centerLabel={t("count", { count: summary?.count ?? 0 })}
                />
                <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
                  {slices.map((slice) => {
                    const category = categories.find((row) => row.id === slice.id);
                    return (
                      <li
                        key={slice.id}
                        className="flex items-center gap-2 text-sm"
                      >
                        {category ? (
                          <CategoryMark
                            category={{
                              color: slice.color,
                              icon: category.icon,
                            }}
                            className="size-6"
                          />
                        ) : (
                          <span
                            aria-hidden
                            className="inline-flex size-6 shrink-0 rounded-full"
                            style={{ background: slice.color }}
                          />
                        )}
                        <span className="min-w-0 flex-1 truncate">
                          {slice.label}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {money(slice.value)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <p className="m-0 py-6 text-center text-muted">
                {kind === "income" ? t("emptyIncome") : t("emptyExpense")}
              </p>
            )}
          </section>

          {bars.length > 1 && (
            <section className="rounded-2xl border border-separator bg-surface p-3">
              <h2 className="m-0 mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
                {t("dynamics")}
              </h2>
              <BarSeriesChart
                points={bars}
                series={barSeries}
                formatValue={money}
                height={200}
              />
            </section>
          )}
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-xs font-semibold tracking-wide text-muted uppercase">
          {t("recent")}
        </h2>
        {writable && (
          <div className="flex flex-wrap gap-2">
            <ManageAccounts
              noteId={note.id}
              accounts={accounts}
              currency={currency}
            />
            <ManageCategories noteId={note.id} categories={categories} />
          </div>
        )}
      </div>

      <RecordHistory
        noteId={note.id}
        categories={categories}
        accounts={accounts}
        members={note.members}
        currency={currency}
        range={range}
        writable={writable}
      />
    </div>
  );
}
