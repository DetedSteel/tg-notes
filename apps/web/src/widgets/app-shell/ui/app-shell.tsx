"use client";

import { useState } from "react";
import { Button, Modal } from "@heroui/react";
import { useTranslations } from "next-intl";
import { SafeArea } from "@/shared/ui";
import { AppSidebar } from "./app-sidebar";

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" aria-hidden>
      <path
        d="M4 7h16M4 12h16M4 17h16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AppShell({
  children,
  narrow = false,
}: {
  children: React.ReactNode;
  narrow?: boolean;
}) {
  const t = useTranslations();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <SafeArea className="bg-background">
      <div className="flex bg-background min-h-[calc(100dvh-var(--safe-top)-var(--safe-bottom))]">
        <aside className="hidden w-72 shrink-0 border-r border-separator bg-surface md:flex md:flex-col">
          <AppSidebar />
        </aside>

        <Modal isOpen={menuOpen} onOpenChange={setMenuOpen}>
          <Modal.Backdrop>
            <Modal.Container size="sm" scroll="inside">
              <Modal.Dialog>
                <Modal.CloseTrigger aria-label={t("nav.closeMenu")} />
                <Modal.Header><Modal.Heading>{t("notes.brand")}</Modal.Heading></Modal.Header>
                <Modal.Body><AppSidebar onNavigate={() => setMenuOpen(false)} /></Modal.Body>
              </Modal.Dialog>
            </Modal.Container>
          </Modal.Backdrop>
        </Modal>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-[var(--safe-top)] z-20 flex items-center gap-2 border-b border-separator bg-[var(--header)] px-3 py-2 md:hidden">
            <Button
              isIconOnly
              variant="ghost"
              className="min-h-11 min-w-11"
              aria-label={t("nav.openMenu")}
              onPress={() => setMenuOpen(true)}
            >
              <MenuIcon />
            </Button>
            <p className="m-0 truncate text-base font-extrabold tracking-wide">
              {t("notes.brand")}
            </p>
          </header>

          <main
            className={[
              "mx-auto w-full flex-1 px-4 py-6 pb-12",
              narrow ? "max-w-md" : "max-w-3xl",
            ].join(" ")}
          >
            {children}
          </main>
        </div>
      </div>
    </SafeArea>
  );
}
