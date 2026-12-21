"use client";

import { useEffect, useState } from "react";
import { SegmentedControl } from "@/shared/ui";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";

function SunIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden
    >
      <circle cx="12" cy="12" r="4" fill="currentColor" />
      <path
        d="M12 3v2.2M12 18.8V21M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M3 12h2.2M18.8 12H21M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d="M20.5 14.3A8.2 8.2 0 0 1 9.7 3.5a8.5 8.5 0 1 0 10.8 10.8Z" />
    </svg>
  );
}

export function ThemeSwitcher() {
  const t = useTranslations("theme");
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="h-12 w-36" aria-hidden />;
  return <SegmentedControl
    value={theme ?? "system"}
    onChange={setTheme}
    aria-label={t("label")}
    options={[
      { id: "light", label: t("light"), icon: <SunIcon className="size-5" /> },
      { id: "system", label: t("system"), icon: <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4" /></svg> },
      { id: "dark", label: t("dark"), icon: <MoonIcon className="size-5" /> },
    ]}
  />;
}
