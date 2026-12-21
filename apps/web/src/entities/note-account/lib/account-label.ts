"use client";

import { useTranslations } from "next-intl";
import { DEFAULT_ACCOUNTS } from "@tg-notes/shared";

type SeededAccount = (typeof DEFAULT_ACCOUNTS)[number];

function isSeeded(key: string): key is SeededAccount {
  return (DEFAULT_ACCOUNTS as readonly string[]).includes(key);
}

/**
 * Seeded accounts are stored as "@cash" and localised at render time, the same
 * way category names are. Anything the user typed is shown verbatim.
 */
export function useAccountLabel() {
  const t = useTranslations("notes.finance.accounts");

  return (name: string) => {
    if (!name.startsWith("@")) return name;
    const key = name.slice(1);
    return isSeeded(key) ? t(key) : key;
  };
}
