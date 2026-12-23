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
import { getPreferenceCookie, isEmbeddedWindow, requestPreferenceCookieAccess, setPreferenceCookie } from "@/shared/lib/browser-cookies";
import {
  isAppLocale,
  localeCookieName,
  localeFromLanguageCode,
} from "@/shared/config/i18n";

type AuthContextValue = {
  user: PublicUser | null;
  loading: boolean;
  isTelegram: boolean;
  needsCookieAccess: boolean;
  refresh: () => Promise<void>;
  retryCookieAccess: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function establishTelegramSession(initData: string, unpartitioned = false) {
  const nextUser = await loginWithWebApp(initData, unpartitioned);
  const sessionUser = await getMe().catch(() => null);
  return sessionUser?.id === nextUser.id ? sessionUser : null;
}

async function activateGrantedStorageAccess() {
  if (typeof document.requestStorageAccess !== "function") return;
  try {
    const permission = await navigator.permissions.query({ name: "storage-access" as PermissionName });
    if (permission.state === "granted") await requestPreferenceCookieAccess();
  } catch {
    // The browser may not support querying this permission.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isTelegram, setIsTelegram] = useState(false);
  const [needsCookieAccess, setNeedsCookieAccess] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const nextUser = await getMe();
      setUser(nextUser);
      if (nextUser) setNeedsCookieAccess(false);
    } catch {
      setUser(null);
    }
  }, []);

  const retryCookieAccess = useCallback(async () => {
    const tg = getTelegramWebApp();
    if (!tg?.initData) {
      setNeedsCookieAccess(false);
      return;
    }

    setLoading(true);
    try {
      // Call directly from the button's user gesture, before awaiting anything else.
      await requestPreferenceCookieAccess().catch(() => undefined);
      const nextUser = await establishTelegramSession(tg.initData, true);
      setUser(nextUser);
      setNeedsCookieAccess(!nextUser);
    } catch {
      setUser(null);
      setNeedsCookieAccess(true);
    } finally {
      setLoading(false);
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
          const preferred = getPreferenceCookie(localeCookieName);
          if (!preferred || !isAppLocale(preferred)) {
            const fromTelegram = localeFromLanguageCode(
              tg.initDataUnsafe?.user?.language_code,
            );
            if (fromTelegram && setPreferenceCookie(localeCookieName, fromTelegram)) {
              router.refresh();
            }
          }

          try {
            let sessionUser = await establishTelegramSession(tg.initData);
            if (cancelled) return;

            if (!sessionUser && isEmbeddedWindow()) {
              await activateGrantedStorageAccess();
              if (cancelled) return;
              sessionUser = await establishTelegramSession(tg.initData, true).catch(() => null);
            }

            if (cancelled) return;
            setUser(sessionUser);
            setNeedsCookieAccess(!sessionUser && isEmbeddedWindow());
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
    () => ({ user, loading, isTelegram, needsCookieAccess, refresh, retryCookieAccess, logout }),
    [user, loading, isTelegram, needsCookieAccess, refresh, retryCookieAccess, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
