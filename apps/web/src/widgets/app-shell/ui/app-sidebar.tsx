"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNotes, NoteKindIcon } from "@/entities/note";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import { useAuth } from "@/features/auth-telegram";
import { LocaleSwitcher } from "@/features/switch-locale";
import { ThemeSwitcher } from "@/features/switch-theme";

export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations();
  const { user, logout, isTelegram } = useAuth();
  const notes = useNotes("all", Boolean(user));
  const pathname = usePathname();

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-w-0 px-4 pt-5 pb-4">
        <p className="m-0 text-xl font-extrabold tracking-wide">
          {t("notes.brand")}
        </p>
        {user ? (
          <p className="mt-2 mb-0 truncate text-sm text-[var(--subtitle)]">
            {user.firstName}
            {user.username ? ` · @${user.username}` : ""}
            {" · "}
            {isTelegram ? t("auth.source.miniApp") : t("auth.source.browser")}
          </p>
        ) : null}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-4" aria-label={t("notes.workspace")}>
        {user && <Link href="/" onClick={onNavigate} className="mb-3 flex min-h-11 items-center rounded-xl px-3 font-semibold text-foreground">{t("notes.workspace")}</Link>}
        {(notes.data ?? []).map(note => <Link key={note.id} href={`/notes/${note.id}`} onClick={onNavigate}
          aria-current={pathname === `/notes/${note.id}` ? "page" : undefined}
          className={`mb-1 flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 no-underline ${pathname === `/notes/${note.id}` ? "bg-background text-foreground" : "text-muted hover:bg-background"}`}>
          <span className="shrink-0 text-[var(--accent-text)]"><NoteKindIcon kind={note.kind} /></span>
          <span className="min-w-0 truncate text-sm">{note.title}</span>
        </Link>)}
      </nav>

      <div className="flex flex-col gap-4 border-t border-separator px-4 py-4">
        <ThemeSwitcher />
        <LocaleSwitcher />
        {user ? (
          <Button
            variant="outline"
            className="min-h-11 w-full"
            onPress={() => {
              onNavigate?.();
              void logout();
            }}
          >
            {t("auth.logout")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
