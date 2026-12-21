"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { recordKeys } from "@/entities/note-record";
import {
  accountKeys,
  createAccount,
  deleteAccount,
  getAccounts,
  updateAccount,
  type AccountPayload,
} from "./account-api";

export function useAccounts(noteId: string, enabled = true) {
  return useQuery({
    queryKey: accountKeys.list(noteId),
    queryFn: () => getAccounts(noteId),
    enabled,
  });
}

/**
 * Deleting an account detaches its expenses, so the aggregates have to be
 * refetched alongside the account list.
 */
function useAccountInvalidation(noteId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: accountKeys.list(noteId) });
    void queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey[0] === recordKeys.all[0] && query.queryKey[1] === noteId,
    });
  };
}

export function useCreateAccount(noteId: string) {
  const invalidate = useAccountInvalidation(noteId);
  return useMutation({
    mutationFn: (payload: AccountPayload & { name: string }) =>
      createAccount(noteId, payload),
    onSuccess: invalidate,
  });
}

export function useUpdateAccount(noteId: string) {
  const invalidate = useAccountInvalidation(noteId);
  return useMutation({
    mutationFn: ({
      accountId,
      payload,
    }: {
      accountId: string;
      payload: AccountPayload;
    }) => updateAccount(noteId, accountId, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteAccount(noteId: string) {
  const invalidate = useAccountInvalidation(noteId);
  return useMutation({
    mutationFn: (accountId: string) => deleteAccount(noteId, accountId),
    onSuccess: invalidate,
  });
}
