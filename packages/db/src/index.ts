import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.js";

export * from "./schema.js";
export {
  eq,
  and,
  or,
  not,
  desc,
  asc,
  sql,
  ne,
  gt,
  gte,
  lt,
  lte,
  between,
  isNull,
  isNotNull,
  inArray,
  notInArray,
  ilike,
  like,
} from "drizzle-orm";

let client: ReturnType<typeof postgres> | null = null;
let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }
  if (!dbInstance) {
    client = postgres(connectionString, { max: 10 });
    dbInstance = drizzle(client, { schema });
  }
  return dbInstance;
}

export type Db = ReturnType<typeof getDb>;
