import "server-only";

export function inviteUrls(token: string) {
  const appUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
  const botUsername = process.env.TELEGRAM_BOT_USERNAME;
  const webLink = `${appUrl}/invite/${token}`;
  const deepLink = botUsername
    ? `https://t.me/${botUsername}?start=invite_${token}`
    : webLink;
  return { webLink, deepLink };
}
