"use client";

import { useEffect, useState } from "react";
import { Button, Input, Modal } from "@heroui/react";
import { useFormatter, useTranslations } from "next-intl";
import type { AccountInterestInput, NoteAccountDto } from "@tg-notes/shared";
import {
  useAccountLabel,
  useCreateAccount,
  useDeleteAccount,
  useUpdateAccount,
} from "@/entities/note-account";
import { PlusIcon, TrashIcon, useConfirmDialog } from "@/shared/ui";
import { useAccountBalances } from "../model/use-account-balances";
import {
  AccountInterestFields,
  interestIsValid,
} from "./account-interest-fields";

function inputFromAccount(
  account: NoteAccountDto,
): AccountInterestInput | null {
  if (!account.interest) return null;
  return {
    rate: account.interest.rate,
    payout: account.interest.payout,
    startsOn: account.interest.startsOn,
    endsOn: account.interest.endsOn,
  };
}

function sameInterest(
  a: AccountInterestInput | null,
  b: AccountInterestInput | null,
) {
  if (a === null && b === null) return true;
  if (!a || !b) return false;
  return (
    a.rate === b.rate &&
    a.payout === b.payout &&
    a.startsOn === b.startsOn &&
    a.endsOn === b.endsOn
  );
}

export function ManageAccounts({
  noteId,
  accounts,
  currency,
}: {
  noteId: string;
  accounts: NoteAccountDto[];
  currency: string;
}) {
  const tClose = useTranslations("common");
  const t = useTranslations("notes.finance");
  const format = useFormatter();
  const confirm = useConfirmDialog();
  const accountLabel = useAccountLabel();
  const createAccount = useCreateAccount(noteId);
  const updateAccount = useUpdateAccount(noteId);
  const deleteAccount = useDeleteAccount(noteId);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [balance, setBalance] = useState("");
  const [interest, setInterest] = useState<AccountInterestInput | null>(null);

  const { spentOn, receivedOn, remainingOf } = useAccountBalances(
    noteId,
    open,
  );

  const money = (value: number) =>
    format.number(value, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    });

  const submit = () => {
    const next = name.trim();
    if (!next || !interestIsValid(interest)) return;
    const initial = Number(balance.replace(",", "."));
    setName("");
    setBalance("");
    setInterest(null);
    createAccount.mutate({
      name: next,
      initialBalance: Number.isFinite(initial) ? initial : 0,
      interest,
    });
  };

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="min-h-11"
        onPress={() => setOpen(true)}
      >
        {t("manageAccounts")}
      </Button>

      <Modal isOpen={open} onOpenChange={setOpen}>
        <Modal.Backdrop>
          <Modal.Container placement="center" size="md" scroll="inside">
            <Modal.Dialog>
              <Modal.CloseTrigger aria-label={tClose("close")} />
              <Modal.Header>
                <Modal.Heading>{t("manageAccounts")}</Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {accounts.map((account) => {
                    const remaining = remainingOf(account);
                    return (
                      <li
                        key={account.id}
                        className="flex flex-col gap-2 rounded-xl bg-surface px-3 py-3"
                      >
                        <div className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="m-0 truncate text-sm">
                              {accountLabel(account.name)}
                            </p>
                            <p
                              className={`m-0 text-lg font-bold tabular-nums ${
                                remaining < 0
                                  ? "text-danger"
                                  : "text-foreground"
                              }`}
                            >
                              {money(remaining)}
                            </p>
                            <p className="m-0 text-xs text-muted">
                              {t("remaining")}
                              {account.interest
                                ? ` · ${t("interestRateBadge", {
                                    rate: format.number(account.interest.rate, {
                                      maximumFractionDigits: 2,
                                    }),
                                  })}`
                                : ""}
                            </p>
                            {account.pendingInterest > 0 ? (
                              <p className="m-0 text-xs text-muted">
                                {t("interestPending", {
                                  amount: money(account.pendingInterest),
                                })}
                              </p>
                            ) : null}
                          </div>
                          <Button
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            className="min-h-11 min-w-11 text-danger"
                            aria-label={t("deleteAccount")}
                            onPress={async () => {
                              const ok = await confirm({
                                title: t("deleteAccountTitle"),
                                description: t("deleteAccountConfirm"),
                              });
                              if (!ok) return;
                              deleteAccount.mutate(account.id);
                            }}
                          >
                            <TrashIcon />
                          </Button>
                        </div>
                        <p className="m-0 text-xs text-muted">
                          {t("spent", { amount: money(spentOn(account.id)) })}
                          {" · "}
                          {t("received", {
                            amount: money(receivedOn(account.id)),
                          })}
                        </p>
                        <label className="flex w-full items-center gap-2">
                          <span className="shrink-0 text-xs text-muted">
                            {t("initialBalance")}
                          </span>
                          <Input
                            type="number"
                            inputMode="decimal"
                            step="any"
                            className="min-h-11 min-w-0 flex-1"
                            aria-label={t("initialBalance")}
                            defaultValue={account.initialBalance.toString()}
                            onBlur={(event) => {
                              const next = Number(event.target.value);
                              if (
                                !Number.isFinite(next) ||
                                next === account.initialBalance
                              ) {
                                return;
                              }
                              updateAccount.mutate({
                                accountId: account.id,
                                payload: { initialBalance: next },
                              });
                            }}
                          />
                        </label>
                        <AccountInterestEditor
                          account={account}
                          onSave={(next) =>
                            updateAccount.mutate({
                              accountId: account.id,
                              payload: { interest: next },
                            })
                          }
                        />
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-3 flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Input
                      aria-label={t("newAccount")}
                      placeholder={t("newAccount")}
                      className="min-h-11 min-w-0 flex-1"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          submit();
                        }
                      }}
                    />
                    <Input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      aria-label={t("initialBalance")}
                      placeholder={t("initialBalance")}
                      className="min-h-11 w-28"
                      value={balance}
                      onChange={(event) => setBalance(event.target.value)}
                    />
                  </div>
                  <AccountInterestFields value={interest} onChange={setInterest} />
                  <Button
                    className="min-h-11 w-full sm:w-auto"
                    aria-label={t("addAccount")}
                    isDisabled={!name.trim() || !interestIsValid(interest)}
                    isPending={createAccount.isPending}
                    onPress={submit}
                  >
                    <PlusIcon />
                    {t("addAccount")}
                  </Button>
                </div>
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}

function AccountInterestEditor({
  account,
  onSave,
}: {
  account: NoteAccountDto;
  onSave: (interest: AccountInterestInput | null) => void;
}) {
  const saved = inputFromAccount(account);
  const [draft, setDraft] = useState(saved);

  useEffect(() => {
    setDraft(inputFromAccount(account));
  }, [
    account.id,
    account.interest?.rate,
    account.interest?.payout,
    account.interest?.startsOn,
    account.interest?.endsOn,
  ]);

  return (
    <AccountInterestFields
      value={draft}
      onChange={setDraft}
      onCommit={(next) => {
        if (!interestIsValid(next) || sameInterest(next, saved)) return;
        onSave(next);
      }}
    />
  );
}
