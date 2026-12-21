import type ru from "./messages/ru.json";
import type { AppLocale } from "@/shared/config/i18n";

declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: typeof ru;
  }
}
