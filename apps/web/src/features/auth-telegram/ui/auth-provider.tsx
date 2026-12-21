"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { PublicUser } from "@tg-notes/shared";
import {
  getMe,
  loginWithWebApp,
  logoutRequest,
} from "../api/auth";
import {
  getTelegramWebApp,
} from "@/shared/lib/telegram";
import {
  isAppLocale,
  localeCookieName,
  localeFromLanguageCode,
} from "@/shared/config/i18n";

type AuthContextValue = {
  user: PublicUser | null;
  loading: boolean;
  isTelegram: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readLocaleCookie() {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${localeCookieName}=`));
  return match?.split("=")[1] ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isTelegram, setIsTelegram] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const nextUser = await getMe();
      setUser(nextUser);
    } catch {
      setUser(null);
    }
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        const tg = getTelegramWebApp();
        if (tg?.initData) {
          setIsTelegram(true);
          const preferred = readLocaleCookie();
          if (!preferred || !isAppLocale(preferred)) {
            const fromTelegram = localeFromLanguageCode(
              tg.initDataUnsafe?.user?.language_code,
            );
            if (fromTelegram) {
              document.cookie = `${localeCookieName}=${fromTelegram}; path=/; max-age=31536000; SameSite=Lax`;
              router.refresh();
            }
          }

          try {
            const nextUser = await loginWithWebApp(tg.initData);
            if (!cancelled) setUser(nextUser);
            return;
          } catch {
            // Mini App auth failed — fall back to cookie session / login page
          }
        }

        await refresh();
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, [refresh, router]);

  const value = useMemo(
    () => ({ user, loading, isTelegram, refresh, logout }),
    [user, loading, isTelegram, refresh, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
