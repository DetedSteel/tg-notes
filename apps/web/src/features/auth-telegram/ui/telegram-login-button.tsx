"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import { useAuth } from "./auth-provider";
import { createLoginLink, getLoginStatus } from "../api/auth";
import { getApiErrorMessage } from "@/shared/api/http";
import { getLocalPath } from "@/shared/lib/local-path";

export function TelegramLoginButton() {
  const t = useTranslations("auth.login");
  const router = useRouter();
  const search = useSearchParams();
  const { refresh } = useAuth();
  const next = getLocalPath(search.get("next"));
  const existingToken = search.get("login_token");
  const botUsername = (
    process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "bot"
  ).replace(/^@/, "");
  const [token, setToken] = useState<string | null>(existingToken);

  const startLogin = useMutation({
    mutationFn: () => createLoginLink(next),
    onSuccess: (data) => {
      if (!data.botUrl || !data.token) return;
      window.open(data.botUrl, "_blank", "noopener,noreferrer");
      setToken(data.token);
    },
  });

  const statusQuery = useQuery({
    queryKey: ["auth", "login-status", token],
    queryFn: () => getLoginStatus(token!),
    enabled: Boolean(token),
    refetchInterval: (query) =>
      query.state.data?.status === "pending" ? 1500 : false,
  });

  useEffect(() => {
    const status = statusQuery.data?.status;
    if (status === "confirmed") {
      void refresh().then(() => {
        router.replace(
          getLocalPath(statusQuery.data?.next ?? next),
        );
        router.refresh();
      });
    }
  }, [statusQuery.data, refresh, router, next]);

  const waiting =
    Boolean(token) && statusQuery.data?.status !== "expired";
  const errorMessage =
    statusQuery.data?.status === "expired"
      ? t("expired")
      : startLogin.isError
        ? getApiErrorMessage(startLogin.error, t("startError"))
        : null;

  return (
    <div className="mt-5 grid gap-3">
      <Button
        fullWidth
        size="lg"
        className="min-h-11"
        isPending={waiting || startLogin.isPending}
        isDisabled={waiting}
        onPress={() => startLogin.mutate()}
      >
        {waiting ? t("waiting") : t("submit")}
      </Button>
      {waiting && (
        <p className="m-0 text-sm text-muted">{t("waitingMessage")}</p>
      )}
      {waiting && (
        <p className="m-0 rounded-xl border border-separator bg-surface p-3.5 text-sm leading-relaxed text-muted">
          {t("waitingHint", { bot: botUsername })}
        </p>
      )}
      {errorMessage && <p className="m-0 text-sm text-danger">{errorMessage}</p>}
    </div>
  );
}
