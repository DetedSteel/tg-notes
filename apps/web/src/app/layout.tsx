import type { Metadata } from "next";
import { getLocale, getMessages, getTimeZone, getTranslations } from "next-intl/server";
import { AppProviders } from "@/_app/providers/ui/providers";
import { isAppLocale } from "@/shared/config/i18n";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();
  const timeZone = await getTimeZone();
  const appLocale = isAppLocale(locale) ? locale : "ru";

  return (
    <html lang={appLocale} dir="ltr" suppressHydrationWarning>
      <head>
        <script src="https://telegram.org/js/telegram-web-app.js" async />
      </head>
      <body className="bg-background text-foreground min-h-dvh">
        <AppProviders locale={appLocale} messages={messages} timeZone={timeZone}>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
