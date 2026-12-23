"use client";

import { useEffect, useState } from "react";
import { Button, Drawer } from "@heroui/react";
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

  useEffect(() => {
    if (!menuOpen) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    function closeAtDesktop() {
      if (desktop.matches) setMenuOpen(false);
    }
    closeAtDesktop();
    desktop.addEventListener("change", closeAtDesktop);
    return () => desktop.removeEventListener("change", closeAtDesktop);
  }, [menuOpen]);

  return (
    <SafeArea className="bg-background">
      <div className="flex bg-background min-h-[calc(100dvh-var(--safe-top)-var(--safe-bottom))]">
        <aside className="hidden w-72 shrink-0 border-r border-separator bg-surface md:flex md:flex-col">
          <AppSidebar />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-[var(--safe-top)] z-20 flex items-center gap-2 border-b border-separator bg-[var(--header)] px-3 py-2 md:hidden">
            <Drawer isOpen={menuOpen} onOpenChange={setMenuOpen}>
              <Button isIconOnly variant="ghost" className="min-h-11 min-w-11" aria-label={t("nav.openMenu")}>
                <MenuIcon />
              </Button>
              <Drawer.Backdrop className="app-menu-viewport">
                <Drawer.Content placement="left" className="app-menu-viewport">
                  <Drawer.Dialog className="app-menu-panel">
                    <Drawer.Header className="relative min-h-11 shrink-0 justify-center pl-3 pr-14">
                      <Drawer.Heading className="text-xl font-extrabold tracking-wide">{t("notes.brand")}</Drawer.Heading>
                      <Drawer.CloseTrigger className="!top-0 !right-1 min-h-11 min-w-11" aria-label={t("nav.closeMenu")} />
                    </Drawer.Header>
                    <Drawer.Body className="!m-0 !p-0 text-foreground">
                      <AppSidebar onNavigate={() => setMenuOpen(false)} />
                    </Drawer.Body>
                  </Drawer.Dialog>
                </Drawer.Content>
              </Drawer.Backdrop>
            </Drawer>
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
