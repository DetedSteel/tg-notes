"use client";

import { Input } from "@heroui/react";
import { useTranslations } from "next-intl";
import {
  INTEREST_PAYOUTS,
  type AccountInterestInput,
} from "@tg-notes/shared";
import { DateField, SegmentedControl } from "@/shared/ui";

export function todayYmd(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function ymdToIso(ymd: string) {
  const [year, month, day] = ymd.split("-").map(Number);
  return new Date(year, month - 1, day, 12).toISOString();
}

function isoToYmd(iso: string | null) {
  if (!iso) return "";
  return todayYmd(new Date(iso));
}

export function defaultInterest(): AccountInterestInput {
  return {
    rate: 16,
    payout: "daily",
    startsOn: todayYmd(),
    endsOn: null,
  };
}

export function interestIsValid(value: AccountInterestInput | null) {
  if (!value) return true;
  if (!(value.rate > 0) || value.rate > 1000) return false;
  if (value.payout === "term" && !value.endsOn) return false;
  if (value.endsOn && value.endsOn < value.startsOn) return false;
  return true;
}

export function AccountInterestFields({
  value,
  onChange,
  onCommit,
}: {
  value: AccountInterestInput | null;
  onChange: (next: AccountInterestInput | null) => void;
  /** Fired for complete edits (toggle, payout, dates, rate blur), not every keystroke. */
  onCommit?: (next: AccountInterestInput | null) => void;
}) {
  const t = useTranslations("notes.finance");

  const set = (next: AccountInterestInput | null, commit = true) => {
    onChange(next);
    if (commit) onCommit?.(next);
  };

  return (
    <div className="flex flex-col gap-2">
      <SegmentedControl value={value ? "on" : "off"} aria-label={t("interestAccount")}
        className="w-full" options={[{id: "off", label: t("interestOff")}, {id: "on", label: t("interestOn")}]}
        onChange={next => set(next === "off" ? null : value ?? defaultInterest())} />

      {value ? (
        <>
          <p className="m-0 text-xs text-muted">{t("interestHint")}</p>
          <label className="flex w-full flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <span className="shrink-0 text-xs text-muted">{t("interestRate")}</span>
            <Input
              type="number"
              inputMode="decimal"
              step="0.01"
              min={0.01}
              max={1000}
              className="min-h-11 min-w-0 flex-1"
              aria-label={t("interestRate")}
              value={Number.isFinite(value.rate) ? String(value.rate) : ""}
              onChange={(event) =>
                set(
                  {
                    ...value,
                    rate: Number(event.target.value.replace(",", ".")),
                  },
                  false,
                )
              }
              onBlur={() => onCommit?.(value)}
            />
          </label>

          <SegmentedControl value={value.payout} aria-label={t("interestPayout")}
            className="w-full" options={INTEREST_PAYOUTS.map(id => ({id, label: t(`interestPayouts.${id}`)}))}
            onChange={payout => set({...value, payout, endsOn: payout === "term" ? (value.endsOn ?? todayYmd()) : value.endsOn})} />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-1">
              <span className="text-xs text-muted">{t("interestStartsOn")}</span>
              <DateField
                ariaLabel={t("interestStartsOn")}
                value={ymdToIso(value.startsOn)}
                onChange={(iso) => {
                  const startsOn = isoToYmd(iso) || todayYmd();
                  set({
                    ...value,
                    startsOn,
                    endsOn:
                      value.endsOn && value.endsOn < startsOn
                        ? startsOn
                        : value.endsOn,
                  });
                }}
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1">
              <span className="text-xs text-muted">{t("interestEndsOn")}</span>
              <DateField
                ariaLabel={t("interestEndsOn")}
                value={value.endsOn ? ymdToIso(value.endsOn) : null}
                onChange={(iso) =>
                  set({
                    ...value,
                    endsOn: iso ? isoToYmd(iso) || null : null,
                  })
                }
              />
            </label>
          </div>
          {value.payout === "term" && !value.endsOn ? (
            <p className="m-0 text-xs text-danger">{t("interestEndsOnRequired")}</p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
