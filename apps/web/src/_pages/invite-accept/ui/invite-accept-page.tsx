"use client";

import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import { useAuth } from "@/features/auth-telegram";
import {
  useAcceptInvite,
  useDeclineInvite,
  useInvite,
} from "@/entities/invite";
import { AppShell } from "@/widgets/app-shell";
import { getApiErrorMessage } from "@/shared/api/http";

export function InviteAcceptPage({ token }: { token: string }) {
  const t = useTranslations();
  const tRole = useTranslations("notes.role");
  const { user, loading } = useAuth();
  const router = useRouter();
  const inviteQuery = useInvite(token);
  const accept = useAcceptInvite(token);
  const decline = useDeclineInvite(token);

  const error =
    inviteQuery.isError
      ? getApiErrorMessage(inviteQuery.error, t("invite.unavailable"))
      : accept.isError
        ? getApiErrorMessage(accept.error, t("common.error"))
        : decline.isError
          ? getApiErrorMessage(decline.error, t("common.error"))
          : null;

  if (loading || inviteQuery.isLoading) {
    return (
      <AppShell narrow>
        <p className="m-0 text-muted">{t("common.loading")}</p>
      </AppShell>
    );
  }

  const invite = inviteQuery.data;

  return (
    <AppShell narrow>
      <h1 className="mt-0 mb-3 text-3xl font-bold">{t("invite.title")}</h1>
      {error || !invite ? (
        <p className="text-danger">{error ?? t("invite.unavailable")}</p>
      ) : (
        <>
          <p>
            {invite.createdByName
              ? t("invite.fromLead", {
                  name: invite.createdByName,
                  title: invite.noteTitle,
                })
              : t("invite.lead")}{" "}
            {!invite.createdByName ? (
              <strong>{invite.noteTitle}</strong>
            ) : null}
            {invite.role === "editor" || invite.role === "viewer"
              ? ` ${t("invite.asRole", { role: tRole(invite.role) })}`
              : ""}
            .
          </p>
          {!user ? (
            <Button
              className="mt-3 min-h-11"
              onPress={() => router.push(`/login?next=/invite/${token}`)}
            >
              {t("invite.login")}
            </Button>
          ) : invite.alreadyMember ? (
            <Button
              className="mt-3 min-h-11"
              onPress={() => router.replace(`/notes/${invite.noteId}`)}
            >
              {t("invite.openNote")}
            </Button>
          ) : invite.canRespond ? (
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Button
                className="min-h-11"
                isPending={accept.isPending}
                onPress={() => {
                  accept.mutate(undefined, {
                    onSuccess: (data) =>
                      router.replace(`/notes/${data.noteId}`),
                  });
                }}
              >
                {accept.isPending ? t("invite.accepting") : t("invite.accept")}
              </Button>
              <Button
                variant="outline"
                className="min-h-11"
                isPending={decline.isPending}
                onPress={() => {
                  decline.mutate(undefined, {
                    onSuccess: () => router.replace("/"),
                  });
                }}
              >
                {decline.isPending ? t("invite.declining") : t("invite.decline")}
              </Button>
            </div>
          ) : (
            <p className="text-muted">{t("invite.forSomeoneElse")}</p>
          )}
        </>
      )}
    </AppShell>
  );
}
