export function inviteLifetime(expiresAt: string | null, now: number): {
  key: "unlimited" | "expired" | "daysLeft" | "hoursLeft" | "minutesLeft";
  values?: Record<string, number>;
} {
  if (!expiresAt) return { key: "unlimited" };
  const remaining = Date.parse(expiresAt) - now;
  if (remaining <= 0) return { key: "expired" };

  const minutes = Math.ceil(remaining / 60_000);
  const hours = Math.floor(minutes / 60);
  if (hours >= 24) {
    return {
      key: "daysLeft",
      values: { days: Math.floor(hours / 24), hours: hours % 24 },
    };
  }
  if (hours > 0) {
    return { key: "hoursLeft", values: { hours, minutes: minutes % 60 } };
  }
  return { key: "minutesLeft", values: { minutes } };
}
