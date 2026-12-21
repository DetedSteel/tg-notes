import { http } from "@/shared/api/http";
import type {
  CreateInvitePayload,
  CreatedInviteDto,
  InviteCandidateDto,
  InviteDto,
  NoteInviteListItemDto,
} from "@tg-notes/shared";

export const inviteKeys = {
  all: ["invites"] as const,
  mine: () => [...inviteKeys.all, "mine"] as const,
  detail: (token: string) => [...inviteKeys.all, "detail", token] as const,
  note: (noteId: string) => [...inviteKeys.all, "note", noteId] as const,
  people: (noteId: string, q: string) =>
    [...inviteKeys.all, "people", noteId, q] as const,
};

export async function getInvite(token: string) {
  const { data } = await http.get<{ invite: InviteDto }>(`/invites/${token}`);
  return data.invite;
}

export async function getMyInvites() {
  const { data } = await http.get<{ invites: InviteDto[] }>("/invites");
  return data.invites;
}

export async function getNoteInvites(noteId: string) {
  const { data } = await http.get<{ invites: NoteInviteListItemDto[] }>(
    `/notes/${noteId}/invites`,
  );
  return data.invites;
}

export async function searchInvitePeople(noteId: string, q: string) {
  const { data } = await http.get<{ people: InviteCandidateDto[] }>(
    `/notes/${noteId}/people`,
    { params: { q } },
  );
  return data.people;
}

export async function acceptInvite(token: string) {
  const { data } = await http.post<{ noteId: string }>(`/invites/${token}`);
  return data;
}

export async function declineInvite(token: string) {
  const { data } = await http.post<{ ok: boolean }>(`/invites/${token}/decline`);
  return data;
}

export async function createInvite(
  noteId: string,
  payload: CreateInvitePayload = {},
) {
  const { data } = await http.post<{ invite: CreatedInviteDto }>(
    `/notes/${noteId}/invites`,
    payload,
  );
  return data.invite;
}

export async function cancelInvite(noteId: string, inviteId: string) {
  await http.delete(`/notes/${noteId}/invites/${inviteId}`);
}
