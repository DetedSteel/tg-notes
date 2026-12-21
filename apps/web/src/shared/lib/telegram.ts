export type TelegramThemeParams = {
  section_bg_color?: string;
  header_bg_color?: string;
  bottom_bar_bg_color?: string;
  link_color?: string;
  accent_text_color?: string;
  section_header_text_color?: string;
  subtitle_text_color?: string;
  section_separator_color?: string;
  destructive_text_color?: string;
  bg_color?: string;
  text_color?: string;
  hint_color?: string;
  button_color?: string;
  button_text_color?: string;
  secondary_bg_color?: string;
};

export type TelegramWebAppUser = {
  language_code?: string;
};

export type TelegramWebApp = {
  safeAreaInset?: Partial<Record<"top" | "bottom" | "left" | "right", number>>;
  contentSafeAreaInset?: Partial<Record<"top" | "bottom" | "left" | "right", number>>;
  initData: string;
  initDataUnsafe?: { user?: TelegramWebAppUser };
  ready: () => void;
  expand: () => void;
  themeParams?: TelegramThemeParams;
  colorScheme?: "light" | "dark";
  onEvent?: (event: string, handler: () => void) => void;
  offEvent?: (event: string, handler: () => void) => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
  openLink?: (url: string) => void;
};

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
    onTelegramAuth?: (user: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
      photo_url?: string;
      auth_date: number;
      hash: string;
    }) => void;
  }
}

export function getTelegramWebApp() {
  if (typeof window === "undefined") return undefined;
  return window.Telegram?.WebApp;
}

const THEME_MAP: Partial<Record<keyof TelegramThemeParams, string>> = {
  secondary_bg_color: "--background", section_bg_color: "--surface",
  text_color: "--foreground", hint_color: "--muted", link_color: "--link",
  button_color: "--accent", button_text_color: "--accent-foreground",
  header_bg_color: "--header", bottom_bar_bg_color: "--bottom-bar",
  accent_text_color: "--accent-text", section_header_text_color: "--section-heading",
  subtitle_text_color: "--subtitle", section_separator_color: "--separator",
  destructive_text_color: "--danger",
};

function luminance(color: string) {
  const matched = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!matched) return null;
  const hex = matched.length === 3 ? [...matched].map(c => c + c).join("") : matched;
  const values = [0, 2, 4].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}

function syncNativeColors() {
  const styles = getComputedStyle(document.documentElement);
  const tg = getTelegramWebApp();
  for (const [method, token] of [[tg?.setBackgroundColor, "--background"],
    [tg?.setHeaderColor, "--header"], [tg?.setBottomBarColor, "--bottom-bar"]] as const) {
    try { method?.call(tg, styles.getPropertyValue(token).trim()); } catch { /* Optional host capability. */ }
  }
}

export function clearTelegramThemeParams() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  for (const name of [...Object.values(THEME_MAP), "--overlay", "--border",
    "--tg-theme-bg-color", "--tg-theme-text-color", "--tg-theme-secondary-bg-color"]) root.style.removeProperty(name);
  for (const element of [root, document.body]) {
    element.style.removeProperty("background-color");
    element.style.removeProperty("color");
  }
}

export function applyTelegramThemeParams(params: TelegramThemeParams = {}) {
  if (typeof document === "undefined") return;
  clearTelegramThemeParams();
  const root = document.documentElement;
  for (const [key, token] of Object.entries(THEME_MAP)) {
    const value = params[key as keyof TelegramThemeParams];
    if (value) root.style.setProperty(token, value);
  }
  // Grouped background surrounds sections; older hosts use bg_color for sections.
  if (!params.secondary_bg_color && params.bg_color) root.style.setProperty("--background", params.bg_color);
  if (!params.section_bg_color && params.bg_color) root.style.setProperty("--surface", params.bg_color);
  const style = getComputedStyle(root);
  const bg = luminance(style.getPropertyValue("--accent"));
  const fg = luminance(style.getPropertyValue("--accent-foreground"));
  if (bg !== null && fg !== null && (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05) < 4.5) {
    root.style.setProperty("--accent-foreground", bg > 0.179 ? "#000000" : "#ffffff");
  }
  syncNativeColors();
}

export function applyColorScheme(scheme: "light" | "dark") {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", scheme === "dark");
  root.classList.toggle("light", scheme === "light");
  root.setAttribute("data-theme", scheme);
}

export function applyAppSchemeToTelegram(scheme: "light" | "dark") {
  clearTelegramThemeParams();
  applyColorScheme(scheme);
  syncNativeColors();
}

export function syncTelegramGeometry() {
  const tg = getTelegramWebApp();
  for (const side of ["top", "bottom", "left", "right"] as const) {
    for (const [name, value] of [["device", tg?.safeAreaInset?.[side]], ["content", tg?.contentSafeAreaInset?.[side]]] as const) {
      const token = `--tg-${name}-${side}`;
      if (value !== undefined) document.documentElement.style.setProperty(token, `${Math.max(0, value)}px`);
      else document.documentElement.style.removeProperty(token);
    }
  }
}
