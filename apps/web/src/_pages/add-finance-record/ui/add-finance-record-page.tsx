"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import { canWrite } from "@tg-notes/shared";
import { useAuth } from "@/features/auth-telegram";
import { useNote } from "@/entities/note";
import { useCategories } from "@/entities/note-category";
import { useAccounts } from "@/entities/note-account";
import { useRecord } from "@/entities/note-record";
import { AddRecordForm, parseKindParam } from "@/features/add-record";
import { AppShell } from "@/widgets/app-shell";

export function AddFinanceRecordPage({ noteId }: { noteId: string }) {
  return <FinanceRecordFormPage noteId={noteId} />;
}

export function EditFinanceRecordPage({
  noteId,
  recordId,
}: {
  noteId: string;
  recordId: string;
}) {
  return <FinanceRecordFormPage noteId={noteId} recordId={recordId} />;
}

function FinanceRecordFormPage({
  noteId,
  recordId,
}: {
  noteId: string;
  recordId?: string;
}) {
  const t = useTranslations("common");

  return (
    <Suspense
      fallback={
        <AppShell>
          <p className="m-0 text-muted">{t("loading")}</p>
        </AppShell>
      }
    >
      <FinanceRecordFormInner noteId={noteId} recordId={recordId} />
    </Suspense>
  );
}

function FinanceRecordFormInner({
  noteId,
  recordId,
}: {
  noteId: string;
  recordId?: string;
}) {
  const t = useTranslations("notes.finance");
  const tCommon = useTranslations("common");
  const tEditor = useTranslations("notes.editor");
  const { user, loading } = useAuth();
  const router = useRouter();
  const search = useSearchParams();
  const initialKind = parseKindParam(search.get("kind"));
  const nextPath = recordId
    ? `/notes/${noteId}/records/${recordId}`
    : `/notes/${noteId}/add`;

  const noteQuery = useNote(noteId, Boolean(user));
  const categoriesQuery = useCategories(noteId, Boolean(user));
  const accountsQuery = useAccounts(noteId, Boolean(user));
  const recordQuery = useRecord(
    noteId,
    recordId ?? "",
    Boolean(user) && Boolean(recordId),
  );

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=${nextPath}`);
    }
  }, [user, loading, nextPath, router]);

  useEffect(() => {
    const note = noteQuery.data;
    if (!note) return;
    if (note.kind !== "finance" || !canWrite(note.role)) {
      router.replace(`/notes/${noteId}`);
    }
  }, [noteQuery.data, noteId, router]);

  const waiting =
    loading ||
    !user ||
    noteQuery.isLoading ||
    categoriesQuery.isLoading ||
    accountsQuery.isLoading ||
    (recordId ? recordQuery.isLoading : false);

  if (waiting) {
    return (
      <AppShell>
        <p className="m-0 text-muted">{tCommon("loading")}</p>
      </AppShell>
    );
  }

  if (noteQuery.isError || !noteQuery.data) {
    return (
      <AppShell>
        <p className="text-danger">{tEditor("notFound")}</p>
      </AppShell>
    );
  }

  if (recordId && (recordQuery.isError || !recordQuery.data)) {
    return (
      <AppShell>
        <p className="text-danger">{tEditor("notFound")}</p>
      </AppShell>
    );
  }

  const note = noteQuery.data;
  if (note.kind !== "finance" || !canWrite(note.role)) {
    return (
      <AppShell>
        <p className="m-0 text-muted">{tCommon("loading")}</p>
      </AppShell>
    );
  }

  const record = recordQuery.data;

  return (
    <AppShell>
      <header className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button
          variant="outline"
          className="min-h-11 w-fit"
          onPress={() => router.push(`/notes/${noteId}`)}
        >
          {t("backToNote")}
        </Button>
      </header>

      <h1 className="mt-0 mb-4 text-2xl font-bold">
        {record ? t("editOperation") : t("addOperation")}
      </h1>

      <AddRecordForm
        noteId={note.id}
        categories={categoriesQuery.data ?? []}
        accounts={accountsQuery.data ?? []}
        currency={note.settings.currency ?? "RUB"}
        initialKind={initialKind}
        record={record}
      />
    </AppShell>
  );
}
