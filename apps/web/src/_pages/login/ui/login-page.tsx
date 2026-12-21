"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { TelegramLoginButton, useAuth } from "@/features/auth-telegram";
import { AppShell } from "@/widgets/app-shell";

function LoginInner() {
  const t = useTranslations();
  const { user, loading, isTelegram } = useAuth();
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") || "/";

  useEffect(() => {
    if (!loading && user) router.replace(next);
  }, [user, loading, router, next]);

  if (loading) {
    return (
      <AppShell narrow>
        <p className="m-0 text-muted">{t("common.loading")}</p>
      </AppShell>
    );
  }

  if (user) return null;

  return (
    <AppShell narrow>
      <h1 className="mt-0 mb-3 text-3xl font-bold">{t("auth.login.title")}</h1>
      <p className="m-0 text-muted">
        {isTelegram
          ? t("auth.login.miniAppFallback")
          : t("auth.login.browserHint")}
      </p>
      <TelegramLoginButton />
    </AppShell>
  );
}

export function LoginPage() {
  const t = useTranslations("common");

  return (
    <Suspense
      fallback={
        <AppShell>
          <p className="m-0 text-muted">{t("loading")}</p>
        </AppShell>
      }
    >
      <LoginInner />
    </Suspense>
  );
}
