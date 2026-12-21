"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateInvitePayload } from "@tg-notes/shared";
import {
  acceptInvite,
  cancelInvite,
  createInvite,
  declineInvite,
  getInvite,
  getMyInvites,
  getNoteInvites,
  inviteKeys,
  searchInvitePeople,
} from "./invite-api";

export function useInvite(token: string) {
  return useQuery({
    queryKey: inviteKeys.detail(token),
    queryFn: () => getInvite(token),
  });
}

export function useMyInvites(enabled = true) {
  return useQuery({
    queryKey: inviteKeys.mine(),
    queryFn: getMyInvites,
    enabled,
  });
}

export function useNoteInvites(noteId: string, enabled = true) {
  return useQuery({
    queryKey: inviteKeys.note(noteId),
    queryFn: () => getNoteInvites(noteId),
    enabled,
  });
}

export function useInvitePeople(noteId: string, q: string, enabled = true) {
  return useQuery({
    queryKey: inviteKeys.people(noteId, q),
    queryFn: () => searchInvitePeople(noteId, q),
    enabled,
  });
}

function useInviteInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: inviteKeys.all });
    void queryClient.invalidateQueries({ queryKey: ["notes"] });
  };
}

export function useAcceptInvite(token: string) {
  const invalidate = useInviteInvalidation();
  return useMutation({
    mutationFn: () => acceptInvite(token),
    onSuccess: () => invalidate(),
  });
}

export function useDeclineInvite(token: string) {
  const invalidate = useInviteInvalidation();
  return useMutation({
    mutationFn: () => declineInvite(token),
    onSuccess: () => invalidate(),
  });
}

export function useCreateInvite(noteId: string) {
  const invalidate = useInviteInvalidation();
  return useMutation({
    mutationFn: (payload: CreateInvitePayload) => createInvite(noteId, payload),
    onSuccess: () => invalidate(),
  });
}

export function useCancelInvite(noteId: string) {
  const invalidate = useInviteInvalidation();
  return useMutation({
    mutationFn: (inviteId: string) => cancelInvite(noteId, inviteId),
    onSuccess: () => invalidate(),
  });
}
