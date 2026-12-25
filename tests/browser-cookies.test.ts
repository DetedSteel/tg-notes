import { afterEach, describe, expect, test } from "@jest/globals";
import { getPreferenceCookie, requestPreferenceCookieAccess, setPreferenceCookie } from "../apps/web/src/shared/lib/browser-cookies";

type CookieStore = Map<string, string>;

function installCookieStores({
  embedded = true,
  partitioned = new Map<string, string>(),
  unpartitioned = new Map<string, string>(),
  allowPartitioned = true,
  allowUnpartitioned = true,
  supportsPartitioned = true,
}: {
  embedded?: boolean;
  partitioned?: CookieStore;
  unpartitioned?: CookieStore;
  allowPartitioned?: boolean;
  allowUnpartitioned?: boolean;
  supportsPartitioned?: boolean;
} = {}) {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { self: 1, top: embedded ? 2 : 1 },
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      async requestStorageAccess() {
        allowUnpartitioned = true;
      },
      get cookie() {
        const values = [
          ...(allowPartitioned && embedded ? partitioned : []),
          ...(allowUnpartitioned ? unpartitioned : []),
        ];
        return values.map(([name, value]) => `${name}=${value}`).join("; ");
      },
      set cookie(raw: string) {
        const [pair, ...attributes] = raw.split("; ");
        const [name, value] = pair.split("=");
        if (supportsPartitioned && attributes.includes("Partitioned")) {
          if (allowPartitioned) partitioned.set(name, value);
        } else if (allowUnpartitioned) {
          unpartitioned.set(name, value);
        }
      },
    },
  });
  return { partitioned, unpartitioned };
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
  Reflect.deleteProperty(globalThis, "document");
});

describe("preference cookies", () => {
  test.each(["NEXT_LOCALE", "NEXT_TIMEZONE"])("updates both visible versions of %s", (name) => {
    const partitioned = new Map([[name, "old-partitioned"]]);
    const unpartitioned = new Map([[name, "old-unpartitioned"]]);
    installCookieStores({ partitioned, unpartitioned });

    expect(getPreferenceCookie(name)).toBe("old-unpartitioned");
    expect(setPreferenceCookie(name, "new-value")).toBe(true);
    expect(partitioned.get(name)).toBe("new-value");
    expect(unpartitioned.get(name)).toBe("new-value");
    expect(getPreferenceCookie(name)).toBe("new-value");
  });

  test("works while ordinary third-party cookies are blocked", () => {
    const stores = installCookieStores({ allowUnpartitioned: false });
    expect(setPreferenceCookie("NEXT_LOCALE", "en")).toBe(true);
    expect(stores.partitioned.get("NEXT_LOCALE")).toBe("en");
    expect(stores.unpartitioned.size).toBe(0);
  });

  test("keeps the active locale and time zone when storage access exposes older cookies", async () => {
    const partitioned = new Map([["NEXT_LOCALE", "en"], ["NEXT_TIMEZONE", "Europe/London"]]);
    const unpartitioned = new Map([["NEXT_LOCALE", "ru"], ["NEXT_TIMEZONE", "UTC"]]);
    installCookieStores({ partitioned, unpartitioned, allowUnpartitioned: false });

    await requestPreferenceCookieAccess();

    expect(getPreferenceCookie("NEXT_LOCALE")).toBe("en");
    expect(getPreferenceCookie("NEXT_TIMEZONE")).toBe("Europe/London");
    expect(unpartitioned.get("NEXT_LOCALE")).toBe("en");
    expect(unpartitioned.get("NEXT_TIMEZONE")).toBe("Europe/London");
  });

  test("works when the browser ignores Partitioned", () => {
    const stores = installCookieStores({ supportsPartitioned: false });
    expect(setPreferenceCookie("NEXT_LOCALE", "en")).toBe(true);
    expect(stores.unpartitioned.get("NEXT_LOCALE")).toBe("en");
  });

  test("updates an ordinary standalone cookie", () => {
    const stores = installCookieStores({ embedded: false });
    expect(setPreferenceCookie("NEXT_LOCALE", "ru")).toBe(true);
    expect(stores.unpartitioned.get("NEXT_LOCALE")).toBe("ru");
    expect(stores.partitioned.size).toBe(0);
  });

  test("reports failure when both stores are blocked", () => {
    installCookieStores({ allowPartitioned: false, allowUnpartitioned: false });
    expect(setPreferenceCookie("NEXT_LOCALE", "en")).toBe(false);
    expect(getPreferenceCookie("NEXT_LOCALE")).toBeNull();
  });
});
