import type { Metadata } from "next";
import Script from "next/script";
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
      <body className="bg-background text-foreground min-h-dvh">
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
        <AppProviders locale={appLocale} messages={messages} timeZone={timeZone}>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
