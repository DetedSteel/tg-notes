import { getTelegramWebApp } from "@/shared/lib/telegram";

export async function shareInviteLink(opts: {
  deepLink: string;
  webLink: string;
  text: string;
}) {
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(opts.deepLink)}&text=${encodeURIComponent(opts.text)}`;
  const tg = getTelegramWebApp();
  if (typeof tg?.openTelegramLink === "function") {
    tg.openTelegramLink(shareUrl);
    return;
  }
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: opts.text,
        text: opts.text,
        url: opts.deepLink,
      });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    }
  }
  window.open(shareUrl, "_blank", "noopener,noreferrer");
}
