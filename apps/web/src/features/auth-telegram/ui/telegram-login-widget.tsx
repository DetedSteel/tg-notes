"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "./auth-provider";
import { loginWithWidget } from "../api/auth";

export function TelegramLoginWidget() {
  const t = useTranslations("auth.login");
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { refresh } = useAuth();
  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;

  useEffect(() => {
    window.onTelegramAuth = async (user) => {
      try {
        await loginWithWidget(user);
        await refresh();
        router.push("/");
        router.refresh();
      } catch {
        window.alert(t("startError"));
      }
    };

    if (!containerRef.current || !botUsername || botUsername === "YourBotUsername") {
      return;
    }

    containerRef.current.innerHTML = "";
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.async = true;
    script.setAttribute("data-telegram-login", botUsername);
    script.setAttribute("data-size", "large");
    script.setAttribute("data-radius", "8");
    script.setAttribute("data-onauth", "onTelegramAuth(user)");
    script.setAttribute("data-request-access", "write");
    containerRef.current.appendChild(script);

    return () => {
      delete window.onTelegramAuth;
    };
  }, [botUsername, refresh, router, t]);

  if (!botUsername || botUsername === "YourBotUsername") {
    return (
      <p className="mt-4 rounded-xl border border-separator bg-surface p-3.5 text-sm leading-relaxed text-muted">
        {t("widgetMissing")}
      </p>
    );
  }

  return <div ref={containerRef} className="mt-5 min-h-12" />;
}
