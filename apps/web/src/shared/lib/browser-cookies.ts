import { isAppLocale, isValidTimeZone, localeCookieName, timeZoneCookieName } from "../config/i18n";

export function isEmbeddedWindow() {
  return typeof window !== "undefined" && window.self !== window.top;
}

export async function requestPreferenceCookieAccess() {
  if (typeof document.requestStorageAccess !== "function") return;
  const locale = getPreferenceCookie(localeCookieName);
  const timeZone = getPreferenceCookie(timeZoneCookieName);
  await document.requestStorageAccess();
  // Previously hidden unpartitioned cookies can become visible after access is granted.
  if (locale && isAppLocale(locale)) setPreferenceCookie(localeCookieName, locale);
  if (timeZone && isValidTimeZone(timeZone)) setPreferenceCookie(timeZoneCookieName, timeZone);
}

function preferenceCookieValues(name: string) {
  return document.cookie.split(";")
    .map((entry) => entry.trim())
    .filter((entry) => entry.startsWith(`${name}=`))
    .map((entry) => entry.slice(name.length + 1));
}

export function getPreferenceCookie(name: string) {
  if (typeof document === "undefined") return null;
  try {
    // Match Next.js RequestCookies, which retains the last same-name value.
    return preferenceCookieValues(name).at(-1) ?? null;
  } catch {
    return null;
  }
}

export function setPreferenceCookie(name: string, value: string) {
  const attributes = isEmbeddedWindow()
    ? ["SameSite=None; Secure; Partitioned", "SameSite=None; Secure"]
    : ["SameSite=Lax"];

  for (const variant of attributes) {
    try {
      document.cookie = `${name}=${value}; path=/; max-age=31536000; ${variant}`;
    } catch {
      // A blocked cookie store must not prevent writing to the other store.
    }
  }

  try {
    const stored = preferenceCookieValues(name);
    return stored.length > 0 && stored.every((entry) => entry === value);
  } catch {
    return false;
  }
}
