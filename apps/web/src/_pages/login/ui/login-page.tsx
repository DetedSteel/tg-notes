"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@heroui/react";
import { TelegramLoginButton, useAuth } from "@/features/auth-telegram";
import { AppShell } from "@/widgets/app-shell";
import { getLocalPath } from "@/shared/lib/local-path";

function LoginInner() {
  const t = useTranslations();
  const { user, loading, isTelegram, needsCookieAccess, retryCookieAccess } = useAuth();
  const router = useRouter();
  const search = useSearchParams();
  const next = getLocalPath(search.get("next"));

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

  if (needsCookieAccess) {
    return (
      <AppShell narrow>
        <h1 className="mt-0 mb-3 text-3xl font-bold">{t("auth.login.title")}</h1>
        <p className="m-0 text-muted">{t("auth.login.cookieAccessHint")}</p>
        <div className="mt-5 grid gap-3">
          <Button size="lg" fullWidth onPress={() => void retryCookieAccess()}>
            {t("auth.login.cookieAccessRetry")}
          </Button>
          <Button size="lg" fullWidth variant="outline" onPress={() => window.open(next, "_blank", "noopener,noreferrer")}>
            {t("auth.login.openInBrowser")}
          </Button>
        </div>
      </AppShell>
    );
  }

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
