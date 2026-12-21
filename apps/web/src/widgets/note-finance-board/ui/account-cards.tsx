"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { NoteAccountDto } from "@tg-notes/shared";
import { useAccountLabel } from "@/entities/note-account";

function interestDetail(
  account: NoteAccountDto,
  t: ReturnType<typeof useTranslations<"notes.finance">>,
  formatMoney: (value: number) => string,
  formatDate: (on: string) => string,
) {
  if (!account.interest) return null;
  const rate = t("interestRateBadge", {
    rate: String(account.interest.rate),
  });
  const payout = t(`interestPayouts.${account.interest.payout}`);
  const until = account.interest.endsOn
    ? t("interestUntil", { date: formatDate(account.interest.endsOn) })
    : null;
  const pending =
    account.pendingInterest > 0
      ? t("interestPending", { amount: formatMoney(account.pendingInterest) })
      : null;
  return [rate, payout, until, pending].filter(Boolean).join(" · ");
}

/**
 * Account picker that leads with remaining balance — the filter chips only
 * showed period turnover, which hid how much is actually left.
 */
export function AccountCards({
  accounts,
  selectedId,
  remainingOf,
  formatMoney,
  onChange,
}: {
  accounts: NoteAccountDto[];
  selectedId: string | null;
  remainingOf: (account: NoteAccountDto) => number;
  formatMoney: (value: number) => string;
  onChange: (next: string | null) => void;
}) {
  const t = useTranslations("notes.finance");
  const format = useFormatter();
  const accountLabel = useAccountLabel();
  const total = accounts.reduce((sum, account) => sum + remainingOf(account), 0);

  const formatDate = (on: string) => {
    const [year, month, day] = on.split("-").map(Number);
    return format.dateTime(new Date(year, month - 1, day), {
      day: "numeric",
      month: "short",
    });
  };

  return (
    <div
      role="group"
      aria-label={t("filterByAccount")}
      className="grid grid-cols-2 gap-2 sm:grid-cols-3"
    >
      <AccountCard
        name={t("allAccounts")}
        remaining={total}
        formatMoney={formatMoney}
        remainingLabel={t("remaining")}
        selected={selectedId === null}
        onPress={() => onChange(null)}
      />
      {accounts.map((account) => (
        <AccountCard
          key={account.id}
          name={accountLabel(account.name)}
          remaining={remainingOf(account)}
          formatMoney={formatMoney}
          remainingLabel={t("remaining")}
          detail={interestDetail(account, t, formatMoney, formatDate)}
          selected={selectedId === account.id}
          onPress={() =>
            onChange(selectedId === account.id ? null : account.id)
          }
        />
      ))}
    </div>
  );
}

function AccountCard({
  name,
  remaining,
  remainingLabel,
  detail,
  formatMoney,
  selected,
  onPress,
}: {
  name: string;
  remaining: number;
  remainingLabel: string;
  detail?: string | null;
  formatMoney: (value: number) => string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`flex min-h-14 min-w-0 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-2xl border px-3 py-2 text-left transition-colors duration-150 ${
        selected
          ? "border-accent bg-accent/10"
          : "border-separator bg-surface hover:border-accent hover:bg-accent/10"
      }`}
      onClick={onPress}
    >
      <span className="w-full truncate text-xs text-muted">{name}</span>
      <span
        className={`w-full text-base leading-tight font-bold break-all tabular-nums ${
          remaining < 0 ? "text-danger" : "text-foreground"
        }`}
      >
        {formatMoney(remaining)}
      </span>
      <span className="text-[11px] text-muted">{remainingLabel}</span>
      {detail ? (
        <span className="w-full text-[11px] leading-tight break-words text-muted">
          {detail}
        </span>
      ) : null}
    </button>
  );
}
