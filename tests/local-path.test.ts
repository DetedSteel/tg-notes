import { describe, expect, test } from "@jest/globals";
import { getLocalPath } from "../apps/web/src/shared/lib/local-path";

describe("login return path", () => {
  test.each(["/", "/calendar", "/notes/abc?view=all#details", "/invite/abc?from=telegram", "/tasks"])(
    "preserves the local destination %s",
    (path) => expect(getLocalPath(path)).toBe(path),
  );

  test.each([null, "", "https://example.com", "//example.com", "/\\example.com", "/\t/example.com", "/..//example.com", "javascript:alert(1)"])(
    "falls back to the workspace for %j",
    (path) => expect(getLocalPath(path)).toBe("/"),
  );
});
