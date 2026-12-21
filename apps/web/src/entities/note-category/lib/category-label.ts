"use client";

import { useTranslations } from "next-intl";
import { isSeededCategoryKey } from "@tg-notes/shared";

/**
 * Seeded categories are stored as "@groceries" and localised at render time, so a
 * note created in Russian still reads correctly for an English member. Anything
 * the user typed is shown verbatim.
 */
export function useCategoryLabel() {
  const t = useTranslations("notes.finance.categories");

  return (name: string) => {
    if (!name.startsWith("@")) return name;
    const key = name.slice(1);
    return isSeededCategoryKey(key) ? t(key) : key;
  };
}
