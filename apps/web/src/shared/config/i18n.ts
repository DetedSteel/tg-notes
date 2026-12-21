export const locales = ["ru", "en"] as const;

export type AppLocale = (typeof locales)[number];

export const defaultLocale: AppLocale = "ru";

export const defaultTimeZone = "UTC";

export const localeCookieName = "NEXT_LOCALE";

export const timeZoneCookieName = "NEXT_TIMEZONE";

export function isValidTimeZone(value: string): boolean {
  try {
    Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function isAppLocale(value: string): value is AppLocale {
  return (locales as readonly string[]).includes(value);
}

export function localeFromLanguageCode(
  code: string | undefined | null,
): AppLocale | null {
  if (!code) return null;
  const base = code.toLowerCase().split("-")[0];
  if (base === "ru" || base === "en") return base;
  return null;
}

export function localeFromAcceptLanguage(header: string | null): AppLocale | null {
  if (!header) return null;
  const parts = header.split(",").map((part) => part.split(";")[0]?.trim());
  for (const part of parts) {
    const locale = localeFromLanguageCode(part);
    if (locale) return locale;
  }
  return null;
}
