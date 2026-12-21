import { http } from "@/shared/api/http";
import type {
  NoteRecordDto,
  RecordGroupBy,
  RecordSummaryDto,
} from "@tg-notes/shared";

export interface RecordRange {
  from?: string;
  to?: string;
  itemId?: string | null;
  accountId?: string | null;
  /** Keeps only the expenses added by this member. */
  createdById?: string | null;
  /** Finance only: expenses (`amount > 0`) or income (`amount < 0`). */
  kind?: "expense" | "income" | null;
  /** Rows to fetch; boards that split records per item need more than the default. */
  limit?: number;
}

export const recordKeys = {
  all: ["note-records"] as const,
  list: (noteId: string, range: RecordRange) =>
    [...recordKeys.all, noteId, "list", range] as const,
  detail: (noteId: string, recordId: string) =>
    [...recordKeys.all, noteId, "detail", recordId] as const,
  summary: (noteId: string, range: RecordRange, groupBy: RecordGroupBy) =>
    [...recordKeys.all, noteId, "summary", range, groupBy] as const,
};

export async function getRecords(noteId: string, range: RecordRange) {
  const { data } = await http.get<{ records: NoteRecordDto[] }>(
    `/notes/${noteId}/records`,
    { params: range },
  );
  return data.records;
}

export async function getRecord(noteId: string, recordId: string) {
  const { data } = await http.get<{ record: NoteRecordDto }>(
    `/notes/${noteId}/records/${recordId}`,
  );
  return data.record;
}

export async function getRecordSummary(
  noteId: string,
  range: RecordRange,
  groupBy: RecordGroupBy,
) {
  const { data } = await http.get<{ summary: RecordSummaryDto }>(
    `/notes/${noteId}/records/summary`,
    { params: { ...range, groupBy } },
  );
  return data.summary;
}

export async function createRecord(
  noteId: string,
  payload: {
    amount: number;
    kind?: "expense" | "income";
    occurredAt?: string;
    categoryId?: string | null;
    accountId?: string | null;
    itemId?: string | null;
    comment?: string | null;
  },
) {
  const { data } = await http.post<{ record: NoteRecordDto }>(
    `/notes/${noteId}/records`,
    payload,
  );
  return data.record;
}

export async function updateRecord(
  noteId: string,
  recordId: string,
  payload: {
    amount?: number;
    kind?: "expense" | "income";
    occurredAt?: string;
    categoryId?: string | null;
    accountId?: string | null;
    comment?: string | null;
  },
) {
  const { data } = await http.patch<{ record: NoteRecordDto }>(
    `/notes/${noteId}/records/${recordId}`,
    payload,
  );
  return data.record;
}

export async function deleteRecord(noteId: string, recordId: string) {
  await http.delete(`/notes/${noteId}/records/${recordId}`);
}
