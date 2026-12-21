"use client";

import { CATEGORY_COLORS, CATEGORY_ICON_KEYS } from "@tg-notes/shared";
import { CategoryIcon } from "@/entities/note-category";

export function CategoryAppearance({
  color,
  icon,
  colorLabel,
  iconLabel,
  onColorChange,
  onIconChange,
}: {
  color: string | null;
  icon: string | null;
  colorLabel: string;
  iconLabel: string;
  onColorChange: (next: string) => void;
  onIconChange: (next: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
          {colorLabel}
        </legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((swatch) => {
            const selected = color?.toLowerCase() === swatch.toLowerCase();
            return (
              <button
                key={swatch}
                type="button"
                aria-label={swatch}
                aria-pressed={selected}
                className="size-11 min-h-11 min-w-11 rounded-full border-2"
                style={{
                  background: swatch,
                  borderColor: selected ? "var(--foreground)" : "transparent",
                }}
                onClick={() => onColorChange(swatch)}
              />
            );
          })}
        </div>
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
          {iconLabel}
        </legend>
        <div className="grid grid-cols-6 gap-1 sm:grid-cols-8">
          {CATEGORY_ICON_KEYS.map((key) => {
            const selected = icon === key;
            return (
              <button
                key={key}
                type="button"
                aria-label={key}
                aria-pressed={selected}
                className={`flex min-h-11 min-w-11 items-center justify-center rounded-xl ${
                  selected
                    ? "bg-accent text-accent-foreground"
                    : "bg-background text-foreground"
                }`}
                onClick={() => onIconChange(key)}
              >
                <CategoryIcon icon={key} className="size-5" />
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
