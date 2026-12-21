"use client";

import { useCallback } from "react";
import type { NoteAccountDto } from "@tg-notes/shared";
import { useRecordSummary } from "@/entities/note-record";

/**
 * Remaining cash on each account: starting balance minus lifetime expenses
 * plus lifetime income. Period filters on the board must not affect this.
 */
export function useAccountBalances(noteId: string, enabled = true) {
  const expenses = useRecordSummary(
    noteId,
    { kind: "expense" },
    "month",
    enabled,
  );
  const income = useRecordSummary(noteId, { kind: "income" }, "month", enabled);

  const spentOn = useCallback(
    (accountId: string) =>
      expenses.data?.byAccount.find((row) => row.accountId === accountId)
        ?.total ?? 0,
    [expenses.data],
  );

  const receivedOn = useCallback(
    (accountId: string) =>
      income.data?.byAccount.find((row) => row.accountId === accountId)
        ?.total ?? 0,
    [income.data],
  );

  const remainingOf = useCallback(
    (account: Pick<NoteAccountDto, "id" | "initialBalance">) =>
      account.initialBalance - spentOn(account.id) + receivedOn(account.id),
    [spentOn, receivedOn],
  );

  return {
    spentOn,
    receivedOn,
    remainingOf,
    isLoading: expenses.isLoading || income.isLoading,
    isError: expenses.isError || income.isError,
  };
}
