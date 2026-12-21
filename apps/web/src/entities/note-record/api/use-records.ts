"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RecordGroupBy } from "@tg-notes/shared";
import { noteKeys } from "@/entities/note";
import {
  createRecord,
  deleteRecord,
  getRecordSummary,
  getRecord,
  getRecords,
  recordKeys,
  updateRecord,
  type RecordRange,
} from "./record-api";

export function useRecords(
  noteId: string,
  range: RecordRange = {},
  enabled = true,
) {
  return useQuery({
    queryKey: recordKeys.list(noteId, range),
    queryFn: () => getRecords(noteId, range),
    enabled,
  });
}

export function useRecord(noteId: string, recordId: string, enabled = true) {
  return useQuery({
    queryKey: recordKeys.detail(noteId, recordId),
    queryFn: () => getRecord(noteId, recordId),
    enabled,
  });
}

export function useRecordSummary(
  noteId: string,
  range: RecordRange,
  groupBy: RecordGroupBy,
  enabled = true,
) {
  return useQuery({
    queryKey: recordKeys.summary(noteId, range, groupBy),
    queryFn: () => getRecordSummary(noteId, range, groupBy),
    enabled,
  });
}

/** Every write invalidates both the rows and the aggregates for this note. */
function useRecordInvalidation(noteId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey[0] === recordKeys.all[0] &&
        query.queryKey[1] === noteId,
    });
    void queryClient.invalidateQueries({
      queryKey: noteKeys.lists(),
      refetchType: "none",
    });
  };
}

export function useCreateRecord(noteId: string) {
  const invalidate = useRecordInvalidation(noteId);
  return useMutation({
    mutationFn: (payload: {
      amount: number;
      kind?: "expense" | "income";
      occurredAt?: string;
      categoryId?: string | null;
      accountId?: string | null;
      itemId?: string | null;
      comment?: string | null;
    }) => createRecord(noteId, payload),
    onSuccess: invalidate,
  });
}

export function useUpdateRecord(noteId: string) {
  const invalidate = useRecordInvalidation(noteId);
  return useMutation({
    mutationFn: ({
      recordId,
      payload,
    }: {
      recordId: string;
      payload: {
        amount?: number;
        kind?: "expense" | "income";
        occurredAt?: string;
        categoryId?: string | null;
        accountId?: string | null;
        comment?: string | null;
      };
    }) => updateRecord(noteId, recordId, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteRecord(noteId: string) {
  const invalidate = useRecordInvalidation(noteId);
  return useMutation({
    mutationFn: (recordId: string) => deleteRecord(noteId, recordId),
    onSuccess: invalidate,
  });
}
