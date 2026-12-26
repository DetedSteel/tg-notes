"use client";

import { useEffect, useState } from "react";
import { Button, Input, Modal } from "@heroui/react";
import { useTranslations } from "next-intl";
import {
  useCancelInvite,
  useCreateInvite,
  useInvitePeople,
  useNoteInvites,
} from "@/entities/invite";
import { getApiErrorMessage } from "@/shared/api/http";
import { SegmentedControl, LinkIcon, UserIcon } from "@/shared/ui";
import { inviteLifetime } from "../lib/invite-lifetime";
import { shareInviteLink } from "../lib/share-invite";

function personLabel(person: {
  firstName: string;
  lastName: string | null;
  username: string | null;
}) {
  const full = [person.firstName, person.lastName].filter(Boolean).join(" ");
  return person.username ? `${full} (@${person.username})` : full || "—";
}

export function InviteDialog({
  noteId,
  noteTitle,
  isOpen,
  onOpenChange,
}: {
  noteId: string;
  noteTitle: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const tClose = useTranslations("common");
  const t = useTranslations("notes.inviteDialog");
  const tRole = useTranslations("notes.role");
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [role, setRole] = useState<"editor" | "viewer">("editor");
  const [status, setStatus] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!isOpen) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setDebounced("");
      setRole("editor");
      setStatus(null);
      setBusyId(null);
    }
  }, [isOpen]);

  const people = useInvitePeople(noteId, debounced, isOpen);
  const pending = useNoteInvites(noteId, isOpen);
  const create = useCreateInvite(noteId);
  const cancel = useCancelInvite(noteId);

  const showError = (error: unknown) => {
    setStatus(getApiErrorMessage(error, t("error")));
  };

  const invitePerson = (userId: string, name: string, inviteRole = role) => {
    setBusyId(userId);
    create.mutate(
      { kind: "user", userId, role: inviteRole },
      {
        onSuccess: () => setStatus(t("sent", { name })),
        onError: showError,
        onSettled: () => setBusyId(null),
      },
    );
  };

  const withLink = (
    action: (invite: {
      webLink: string;
      deepLink: string;
    }) => void | Promise<void>,
    okMessage: string,
  ) => {
    setBusyId("link");
    create.mutate(
      { kind: "link", role },
      {
        onSuccess: async (invite) => {
          await action(invite);
          setStatus(okMessage);
        },
        onError: showError,
        onSettled: () => setBusyId(null),
      },
    );
  };

  const copyLink = () =>
    withLink(async (invite) => {
      await navigator.clipboard
        .writeText(invite.deepLink)
        .catch(() => navigator.clipboard.writeText(invite.webLink));
    }, t("copied"));

  const shareLink = () =>
    withLink(
      (invite) =>
        shareInviteLink({
          deepLink: invite.deepLink,
          webLink: invite.webLink,
          text: t("shareText", { title: noteTitle }),
        }),
      t("shared"),
    );

  const roles: Array<"editor" | "viewer"> = ["editor", "viewer"];

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Backdrop>
        <Modal.Container placement="center" size="md" scroll="inside">
          <Modal.Dialog>
            <Modal.CloseTrigger aria-label={tClose("close")} />
              <Modal.Header>
              <Modal.Heading>{t("title")}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-5">
              <SegmentedControl value={role} onChange={setRole} aria-label={t("role")}
                isPending={create.isPending} className="w-full"
                options={roles.map(id => ({ id, label: tRole(id) }))} />

              <section>
                <h3 className="mt-0 mb-2 text-sm font-semibold">
                  {t("usersTitle")}
                </h3>
                <p className="m-0 mb-3 text-sm text-muted">{t("usersLead")}</p>
                <Input
                  fullWidth
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t("searchPlaceholder")}
                  aria-label={t("searchPlaceholder")}
                />
                <div className="mt-2 flex flex-col gap-1">
                  {people.isError ? (
                    <p className="m-0 text-sm text-danger">{t("error")}</p>
                  ) : people.isLoading ? (
                    <p className="m-0 text-sm text-muted">{t("loading")}</p>
                  ) : (people.data ?? []).length === 0 ? (
                    <p className="m-0 text-sm text-muted">
                      {debounced ? t("emptySearch") : t("emptyCollaborators")}
                    </p>
                  ) : (
                    people.data?.map((person) => {
                      const existing = pending.data?.find((item) => item.invitedUserId === person.id);
                      const invited = existing
                        ? !existing.expiresAt || Date.parse(existing.expiresAt) > now
                        : person.invited;
                      return (
                        <div
                          key={person.id}
                          className="flex min-h-11 items-center gap-2 rounded-xl px-1"
                        >
                          {person.photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={person.photoUrl}
                              alt=""
                              className="size-8 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-muted">
                              <UserIcon />
                            </span>
                          )}
                          <span className="min-w-0 flex-1 break-words text-sm">
                            {personLabel(person)}
                          </span>
                          <Button
                            size="sm"
                            variant={invited ? "ghost" : "outline"}
                            className="min-h-11 shrink-0"
                            isDisabled={invited || create.isPending}
                            isPending={busyId === person.id}
                            onPress={() => invitePerson(person.id, personLabel(person))}
                          >
                            {invited ? t("alreadyInvited") : t("invite")}
                          </Button>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {(pending.data ?? []).length > 0 && (
                <section>
                  <h3 className="mt-0 mb-2 text-sm font-semibold">
                    {t("pendingTitle")}
                  </h3>
                  <ul className="m-0 flex list-none flex-col gap-2 p-0">
                    {pending.data?.map((invite) => {
                      const { invitedUserId, role: originalRole, expiresAt } = invite;
                      const lifetime = inviteLifetime(expiresAt, now);
                      const expired = lifetime.key === "expired";
                      const name = invite.invitedName || invite.invitedUsername || "—";
                      return (
                        <li
                          key={invite.id}
                          className="flex min-h-11 flex-wrap items-center justify-between gap-2"
                        >
                          <span className="min-w-0 flex-[1_1_10rem] break-words text-sm">
                            {name}
                            {invite.invitedName && invite.invitedUsername
                              ? ` (@${invite.invitedUsername})`
                              : ""}{" "}
                            · {tRole(originalRole)}
                            <span className="block text-muted">
                              {t(lifetime.key, lifetime.values)}
                            </span>
                          </span>
                          {expired && invitedUserId && originalRole !== "owner" && (
                            <Button size="sm" variant="outline" className="min-h-11"
                              isDisabled={create.isPending || cancel.isPending}
                              isPending={busyId === invitedUserId}
                              onPress={() => invitePerson(invitedUserId, name, originalRole)}
                            >
                              {t("resend")}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="min-h-11 shrink-0"
                            isPending={cancel.isPending}
                            isDisabled={create.isPending}
                            onPress={() => cancel.mutate(invite.id)}
                          >
                            {expired ? t("remove") : t("cancel")}
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              <section>
                <h3 className="mt-0 mb-2 text-sm font-semibold">
                  {t("contactsTitle")}
                </h3>
                <p className="m-0 mb-3 text-sm text-muted">
                  {t("contactsLead")}
                </p>
                <Button
                  variant="primary"
                  className="min-h-11 w-full sm:w-auto"
                  isPending={busyId === "link" && create.isPending}
                  onPress={shareLink}
                >
                  {t("shareTelegram")}
                </Button>
              </section>

              <section>
                <h3 className="mt-0 mb-2 text-sm font-semibold">
                  {t("linkTitle")}
                </h3>
                <p className="m-0 mb-3 text-sm text-muted">{t("linkLead")}</p>
                <Button
                  variant="outline"
                  className="min-h-11 w-full gap-2 sm:w-auto"
                  isPending={busyId === "link" && create.isPending}
                  onPress={copyLink}
                >
                  <LinkIcon className="size-4" />
                  {t("copyLink")}
                </Button>
              </section>

              {status && (
                <p className="m-0 break-words text-sm text-accent">{status}</p>
              )}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
