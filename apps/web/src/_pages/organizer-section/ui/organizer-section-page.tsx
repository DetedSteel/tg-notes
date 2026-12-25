"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "@/features/auth-telegram";
import { AppShell } from "@/widgets/app-shell";

type Section = "today" | "tasks" | "calendar" | "invites" | "reminders";

export function OrganizerSectionPage({ section }: { section: Section }) {
  const t = useTranslations();
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=/${section}`);
  }, [loading, user, router, section]);

  return (
    <AppShell>
      {loading || !user ? (
        <p className="m-0 text-muted">{t("common.loading")}</p>
      ) : (
        <>
          <h1 className="mt-0 mb-6 text-2xl font-semibold">{t(`nav.${section}`)}</h1>
          <div className="rounded-2xl bg-surface px-4 py-10 text-center">
            <p className="m-0 text-muted">{t("nav.inDevelopment")}</p>
          </div>
        </>
      )}
    </AppShell>
  );
}
