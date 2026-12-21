import "server-only";

import { noteAccounts, noteCategories, type Db } from "@tg-notes/db";
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_CATEGORY_APPEARANCE,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  initialPositions,
  type NoteKind,
} from "@tg-notes/shared";

/**
 * Starter content a freshly created note needs to be usable straight away.
 * Category and account names are message keys resolved by the client, so a note
 * created in Russian still reads correctly for an English member.
 */
export async function seedNoteTemplate(
  database: Db,
  noteId: string,
  kind: NoteKind,
) {
  if (kind !== "finance") return;

  const expenseNames = DEFAULT_EXPENSE_CATEGORIES;
  const incomeNames = DEFAULT_INCOME_CATEGORIES;
  const categoryPositions = initialPositions(
    expenseNames.length + incomeNames.length,
  );

  await database.insert(noteCategories).values([
    ...expenseNames.map((name, index) => ({
      noteId,
      name: `@${name}`,
      kind: "expense" as const,
      color: DEFAULT_CATEGORY_APPEARANCE[name].color,
      icon: DEFAULT_CATEGORY_APPEARANCE[name].icon,
      position: categoryPositions[index],
    })),
    ...incomeNames.map((name, index) => ({
      noteId,
      name: `@${name}`,
      kind: "income" as const,
      color: DEFAULT_CATEGORY_APPEARANCE[name].color,
      icon: DEFAULT_CATEGORY_APPEARANCE[name].icon,
      position: categoryPositions[expenseNames.length + index],
    })),
  ]);

  const accountPositions = initialPositions(DEFAULT_ACCOUNTS.length);
  await database.insert(noteAccounts).values(
    DEFAULT_ACCOUNTS.map((name, index) => ({
      noteId,
      name: `@${name}`,
      position: accountPositions[index],
    })),
  );
}

/**
 * Category and account names prefixed with "@" are built-in and localised on the
 * client. Everything else is a name the user typed.
 */
export function isSeededCategoryName(name: string): boolean {
  return name.startsWith("@");
}
