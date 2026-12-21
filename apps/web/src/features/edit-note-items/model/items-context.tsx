"use client";

import { createContext, useContext } from "react";
import type {
  NoteCategoryDto,
  NoteItemDto,
  NoteItemsSpec,
  NoteKind,
  NoteMemberDto,
  NoteSettings,
} from "@tg-notes/shared";

export interface ItemsContextValue {
  noteId: string;
  kind: NoteKind;
  spec: NoteItemsSpec;
  settings: NoteSettings;
  writable: boolean;
  currentUserId: string;
  members: NoteMemberDto[];
  categories: NoteCategoryDto[];
  /**
   * Extra controls rendered inside an expanded item. The widget layer supplies
   * these, because a feature may not import a sibling feature.
   */
  renderItemExtras?: (item: NoteItemDto) => React.ReactNode;
}

const ItemsContext = createContext<ItemsContextValue | null>(null);

export function ItemsProvider({
  value,
  children,
}: {
  value: ItemsContextValue;
  children: React.ReactNode;
}) {
  return (
    <ItemsContext.Provider value={value}>{children}</ItemsContext.Provider>
  );
}

export function useItemsContext(): ItemsContextValue {
  const value = useContext(ItemsContext);
  if (!value) {
    throw new Error("useItemsContext must be used inside ItemsProvider");
  }
  return value;
}

export { memberLabel } from "@/shared/lib/member";
