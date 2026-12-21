import "server-only";

import { getDb } from "@tg-notes/db";
import { config } from "dotenv";
import { resolve } from "node:path";

// Load monorepo root .env when running next locally
config({ path: resolve(process.cwd(), "../../.env") });
config({ path: resolve(process.cwd(), ".env") });
config({ path: resolve(process.cwd(), ".env.local") });

export function db() {
  return getDb(process.env.DATABASE_URL);
}
