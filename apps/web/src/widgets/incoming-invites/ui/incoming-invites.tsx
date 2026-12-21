"use client";

import { Button, Card } from "@heroui/react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useAcceptInvite, useDeclineInvite, useMyInvites } from "@/entities/invite";
import { getApiErrorMessage } from "@/shared/api/http";

function IncomingInviteCard({
  token,
  noteTitle,
  createdByName,
  role,
}: {
  token: string;
  noteTitle: string;
  createdByName: string | null;
  role: string;
}) {
  const t = useTranslations("invite");
  const tRole = useTranslations("notes.role");
  const router = useRouter();
  const accept = useAcceptInvite(token);
  const decline = useDeclineInvite(token);
  const error = accept.isError
    ? getApiErrorMessage(accept.error, t("respondError"))
    : decline.isError
      ? getApiErrorMessage(decline.error, t("respondError"))
      : null;

  return (
    <Card className="w-full rounded-2xl bg-surface shadow-none">
      <Card.Header>
        <Card.Title className="text-base">{noteTitle}</Card.Title>
      </Card.Header>
      <Card.Content>
        <p className="mt-0 mb-3 text-sm text-muted">
          {createdByName
            ? t("from", { name: createdByName })
            : t("lead")}
          {role === "editor" || role === "viewer"
            ? ` · ${t("asRole", { role: tRole(role) })}`
            : ""}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            className="min-h-11"
            isPending={accept.isPending}
            onPress={() => {
              accept.mutate(undefined, {
                onSuccess: (data) => router.push(`/notes/${data.noteId}`),
              });
            }}
          >
            {accept.isPending ? t("accepting") : t("accept")}
          </Button>
          <Button
            variant="outline"
            className="min-h-11"
            isPending={decline.isPending}
            onPress={() => decline.mutate()}
          >
            {decline.isPending ? t("declining") : t("decline")}
          </Button>
        </div>
        {error && <p className="mt-2 mb-0 text-sm text-danger">{error}</p>}
      </Card.Content>
    </Card>
  );
}

export function IncomingInvites() {
  const t = useTranslations("invite");
  const invites = useMyInvites();

  if (invites.isLoading || !invites.data?.length) return null;

  return (
    <section className="mb-4">
      <h2 className="mt-0 mb-3 text-base font-semibold">{t("inboxTitle")}</h2>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {invites.data.map((invite) => (
          <li key={invite.token}>
            <IncomingInviteCard
              token={invite.token}
              noteTitle={invite.noteTitle}
              createdByName={invite.createdByName}
              role={invite.role}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
