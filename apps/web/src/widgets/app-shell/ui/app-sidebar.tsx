"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NoteKindIcon } from "@/entities/note";
import { useMyInvites } from "@/entities/invite";
import { useTranslations } from "next-intl";
import { Button } from "@heroui/react";
import { useAuth } from "@/features/auth-telegram";
import { CreateNoteButton } from "@/features/create-note";
import { LocaleSwitcher } from "@/features/switch-locale";
import { ThemeSwitcher } from "@/features/switch-theme";
import { BellIcon, ClockIcon, UserIcon } from "@/shared/ui";

const sections = [
  { id: "today", icon: <ClockIcon className="size-5" /> },
  { id: "tasks", icon: <NoteKindIcon kind="todo" /> },
  { id: "calendar", icon: <NoteKindIcon kind="events" /> },
  { id: "invites", icon: <UserIcon className="size-5" /> },
  { id: "reminders", icon: <BellIcon className="size-5" /> },
] as const;

const rowClass = "flex w-full min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-accent";

export function AppSidebar({ onNavigate }: {
  onNavigate?: () => void;
}) {
  const t = useTranslations();
  const { user, isTelegram, logout } = useAuth();
  const invites = useMyInvites(Boolean(user));
  const inviteCount = invites.data?.length ?? 0;
  const pathname = usePathname();

  return (
    <div className="flex h-full min-h-[26rem] flex-col md:min-h-full">
      <div className="min-w-0 shrink-0 px-3 pb-1 md:pt-5 md:pb-2">
        <p className="m-0 hidden text-xl font-extrabold tracking-wide md:block">
          {t("notes.brand")}
        </p>
        {user ? (
          <div className="flex min-w-0 items-center gap-3 md:mt-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-background text-[var(--accent-text)]">
              <UserIcon className="size-6" />
            </span>
            <div className="min-w-0">
              <p className="m-0 truncate font-semibold">{user.firstName}</p>
              <p className="m-0 truncate text-xs text-muted">
                {user.username ? `@${user.username}` : isTelegram ? t("auth.source.miniApp") : t("auth.source.browser")}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {user && <div className="shrink-0 px-3"><CreateNoteButton compact onCreated={onNavigate} /></div>}

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-1 md:pb-2" aria-label={t("nav.menu")}>
        {user && (
          <>
            <Link href="/" onClick={onNavigate} aria-current={pathname === "/" ? "page" : undefined}
              className={`${rowClass} no-underline ${pathname === "/" ? "bg-background" : ""}`}>
              <span className="shrink-0 text-[var(--accent-text)]"><NoteKindIcon kind="text" /></span>
              {t("nav.workspace")}
            </Link>
            {sections.map(({ id, icon }) => (
              <Link key={id} href={`/${id}`} onClick={onNavigate} aria-current={pathname === `/${id}` ? "page" : undefined}
                className={`${rowClass} no-underline ${pathname === `/${id}` ? "bg-background" : ""}`}>
                <span className="shrink-0 text-[var(--accent-text)]">{icon}</span>
                <span className="min-w-0 flex-1">{t(`nav.${id}`)}</span>
                {id === "invites" && inviteCount > 0 && (
                  <span className="rounded-full bg-background px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--accent-text)]">{inviteCount}</span>
                )}
              </Link>
            ))}
          </>
        )}
      </nav>

      <div className="flex shrink-0 flex-col gap-2 border-t border-separator px-4 py-2 md:gap-4 md:py-4">
        <div className="flex flex-wrap items-center gap-2">
          <ThemeSwitcher />
          <LocaleSwitcher />
        </div>
        {user && (
          <Button variant="outline" className="min-h-11 w-full" onPress={() => {
            onNavigate?.();
            void logout();
          }}>{t("auth.logout")}</Button>
        )}
      </div>
    </div>
  );
}
