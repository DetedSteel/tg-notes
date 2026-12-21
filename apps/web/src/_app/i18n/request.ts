import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import {
  defaultLocale,
  defaultTimeZone,
  isAppLocale,
  isValidTimeZone,
  localeCookieName,
  localeFromAcceptLanguage,
  timeZoneCookieName,
  type AppLocale,
} from "@/shared/config/i18n";
import en from "@/shared/i18n/messages/en.json";
import ru from "@/shared/i18n/messages/ru.json";

const catalogs = { en, ru } as const;

async function detectLocale(): Promise<AppLocale> {
  const store = await cookies();
  const cookieLocale = store.get(localeCookieName)?.value;
  if (cookieLocale && isAppLocale(cookieLocale)) return cookieLocale;

  const acceptLanguage = (await headers()).get("accept-language");
  return localeFromAcceptLanguage(acceptLanguage) ?? defaultLocale;
}

async function detectTimeZone(): Promise<string> {
  const store = await cookies();
  const cookieTimeZone = store.get(timeZoneCookieName)?.value;
  if (cookieTimeZone && isValidTimeZone(cookieTimeZone)) return cookieTimeZone;
  return defaultTimeZone;
}

export default getRequestConfig(async () => {
  const locale = await detectLocale();
  const timeZone = await detectTimeZone();

  return { locale, messages: catalogs[locale], timeZone };
});
