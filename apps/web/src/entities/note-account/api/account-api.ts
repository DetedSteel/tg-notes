import { http } from "@/shared/api/http";
import type { NoteAccountDto } from "@tg-notes/shared";

export const accountKeys = {
  all: ["note-accounts"] as const,
  list: (noteId: string) => [...accountKeys.all, noteId] as const,
};

export interface AccountPayload {
  name?: string;
  color?: string | null;
  icon?: string | null;
  initialBalance?: number;
  archived?: boolean;
  interest?: {
    rate: number;
    payout: "daily" | "monthly" | "term";
    startsOn: string;
    endsOn?: string | null;
  } | null;
}

export async function getAccounts(noteId: string) {
  const { data } = await http.get<{ accounts: NoteAccountDto[] }>(
    `/notes/${noteId}/accounts`,
  );
  return data.accounts;
}

export async function createAccount(
  noteId: string,
  payload: AccountPayload & { name: string },
) {
  const { data } = await http.post<{ account: NoteAccountDto }>(
    `/notes/${noteId}/accounts`,
    payload,
  );
  return data.account;
}

export async function updateAccount(
  noteId: string,
  accountId: string,
  payload: AccountPayload,
) {
  const { data } = await http.patch<{ account: NoteAccountDto }>(
    `/notes/${noteId}/accounts/${accountId}`,
    payload,
  );
  return data.account;
}

export async function deleteAccount(noteId: string, accountId: string) {
  await http.delete(`/notes/${noteId}/accounts/${accountId}`);
}
