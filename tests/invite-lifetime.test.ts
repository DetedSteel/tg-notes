import { describe, expect, test } from "@jest/globals";
import { inviteLifetime } from "../apps/web/src/features/invite-to-note/lib/invite-lifetime";

describe("personal invitation lifetime", () => {
  const now = Date.UTC(2026, 0, 1);
  const after = (ms: number) => inviteLifetime(new Date(now + ms).toISOString(), now);

  test("distinguishes unlimited and expired invitations at the deadline", () => {
    expect(inviteLifetime(null, now).key).toBe("unlimited");
    expect(after(-1).key).toBe("expired");
    expect(after(0).key).toBe("expired");
    expect(after(1)).toEqual({ key: "minutesLeft", values: { minutes: 1 } });
  });

  test("uses hours and days for longer periods", () => {
    expect(after(61 * 60_000)).toEqual({
      key: "hoursLeft", values: { hours: 1, minutes: 1 },
    });
    expect(after(25 * 3_600_000)).toEqual({
      key: "daysLeft", values: { days: 1, hours: 1 },
    });
  });
});
