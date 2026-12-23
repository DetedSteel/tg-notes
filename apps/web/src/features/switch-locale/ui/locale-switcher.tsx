"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SegmentedControl } from "@/shared/ui";
import { setPreferenceCookie } from "@/shared/lib/browser-cookies";
import { useLocale, useTranslations } from "next-intl";
import {
  isAppLocale,
  localeCookieName,
  locales,
  type AppLocale,
} from "@/shared/config/i18n";

export function LocaleSwitcher() {
  const t = useTranslations("locale");
  const locale = useLocale();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  function setLocale(next: AppLocale) {
    if (setPreferenceCookie(localeCookieName, next)) router.refresh();
  }

  if (!mounted) {
    return <div className="h-16 w-full" aria-hidden />;
  }

  return <SegmentedControl
    value={locale} aria-label={t("label")}
    options={locales.map(id => ({ id, label: id.toUpperCase() }))}
    onChange={value => { if (isAppLocale(value)) setLocale(value); }}
  />;
}
