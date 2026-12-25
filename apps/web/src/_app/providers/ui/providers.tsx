"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, type ThemeProviderProps, useTheme } from "next-themes";
import { I18nProvider } from "@heroui/react";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { createElement, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AuthProvider } from "@/features/auth-telegram";
import { ConfirmDialogProvider } from "@/shared/ui";
import { setPreferenceCookie } from "@/shared/lib/browser-cookies";
import {
  applyAppSchemeToTelegram,
  applyColorScheme,
  applyTelegramThemeParams,
  clearTelegramThemeParams,
  getTelegramWebApp,
  syncTelegramGeometry,
} from "@/shared/lib/telegram";
import {
  timeZoneCookieName,
  type AppLocale,
} from "@/shared/config/i18n";

function AppThemeProvider({
  children,
  ...props
}: ThemeProviderProps & { children: ReactNode }) {
  return createElement(ThemeProvider, props, children);
}

function TelegramThemeSync() {
  const { theme, resolvedTheme } = useTheme();

  useEffect(() => {
    let cancelled = false;
    let detach: (() => void) | undefined;
    let interval: ReturnType<typeof setInterval> | undefined;

    const attach = () => {
      const tg = getTelegramWebApp();
      if (!tg?.initData) return false;

      tg.ready();
      tg.expand?.();

      const sync = () => {
        const userOverrode = theme === "light" || theme === "dark";
        if (userOverrode) {
          clearTelegramThemeParams();
          applyAppSchemeToTelegram(theme);
          return;
        }

        applyColorScheme(tg.colorScheme ?? (resolvedTheme === "dark" ? "dark" : "light"));
        applyTelegramThemeParams(tg.themeParams);
      };

      sync();
      tg.onEvent?.("themeChanged", sync);
      syncTelegramGeometry();
      const events = ["safeAreaChanged", "contentSafeAreaChanged", "viewportChanged"];
      events.forEach(event => tg.onEvent?.(event, syncTelegramGeometry));
      detach = () => {
        tg.offEvent?.("themeChanged", sync);
        events.forEach(event => tg.offEvent?.(event, syncTelegramGeometry));
      };
      return true;
    };

    const viewport = window.visualViewport;
    const resize = () => {
      document.documentElement.style.setProperty("--app-viewport-height", `${viewport?.height ?? window.innerHeight}px`);
      document.documentElement.style.setProperty("--app-viewport-top", `${viewport?.offsetTop ?? 0}px`);
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    window.addEventListener("resize", resize);
    if (!attach()) {
      const started = Date.now();
      interval = setInterval(() => {
        if (cancelled || attach() || Date.now() - started > 3000) {
          if (interval) clearInterval(interval);
        }
      }, 50);
    }

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
      detach?.();
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      window.removeEventListener("resize", resize);
    };
  }, [theme, resolvedTheme]);

  return null;
}

function TimeZoneSync({ timeZone }: { timeZone: string }) {
  const router = useRouter();

  useEffect(() => {
    const sync = () => {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!detected || detected === timeZone) return;
      if (setPreferenceCookie(timeZoneCookieName, detected)) router.refresh();
    };

    sync();
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [timeZone, router]);

  return null;
}

export function AppProviders({
  locale,
  messages,
  timeZone,
  children,
}: {
  locale: AppLocale;
  messages: AbstractIntlMessages;
  timeZone: string;
  children: ReactNode;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale={locale} messages={messages} timeZone={timeZone}>
        <AppThemeProvider
          attribute={["class", "data-theme"]}
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={false}
        >
          <I18nProvider locale={locale}>
            <ConfirmDialogProvider>
              <AuthProvider>
                <TimeZoneSync timeZone={timeZone} />
                <TelegramThemeSync />
                {children}
              </AuthProvider>
            </ConfirmDialogProvider>
          </I18nProvider>
        </AppThemeProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
