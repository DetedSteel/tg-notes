import { NextResponse } from "next/server";
import { noteRecords, sql } from "@tg-notes/db";
import {
  isCategoryKind,
  isRecordGroupBy,
  safeTimezone,
  type RecordAccountTotalDto,
  type RecordBucketDto,
  type RecordCategoryTotalDto,
  type RecordGroupBy,
  type RecordMemberTotalDto,
} from "@tg-notes/shared";
import { db } from "@/shared/lib/db";
import { accrueNoteInterest } from "@/shared/lib/accrue-interest";
import { requireNoteAccess } from "@/shared/lib/note-access";
import { parseUuid } from "@/shared/lib/uuid";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Period totals and breakdowns by category, account and author, aggregated in
 * Postgres rather than in JS: a year of daily expenses is thousands of rows we
 * never need to ship.
 *
 * Buckets are cut in the caller's timezone, so "today" ends at their midnight.
 */
export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "read");
  if (error) return error;

  await accrueNoteInterest(db(), access.noteId);

  const params = new URL(req.url).searchParams;
  const groupByParam = params.get("groupBy");
  const groupBy: RecordGroupBy = isRecordGroupBy(groupByParam)
    ? groupByParam
    : "day";
  const timezone = safeTimezone(
    params.get("tz") ?? req.headers.get("x-timezone"),
  );

  const now = new Date();
  const from = parseDate(params.get("from")) ?? new Date(0);
  const to = parseDate(params.get("to")) ?? new Date(now.getTime() + 86_400_000);
  const itemId = parseUuid(params.get("itemId"));
  const accountId = parseUuid(params.get("accountId"));
  const createdById = parseUuid(params.get("createdById"));
  const kindParam = params.get("kind");
  const kind = isCategoryKind(kindParam) ? kindParam : null;

  // Every parameter is bound as a string with an explicit cast: the driver does
  // not serialize Date objects, and an untyped text parameter makes
  // `AT TIME ZONE` ambiguous between its text and interval overloads.
  const scope = sql`
    ${noteRecords.noteId} = ${access.noteId}::uuid
    AND ${noteRecords.occurredAt} >= ${from.toISOString()}::timestamptz
    AND ${noteRecords.occurredAt} < ${to.toISOString()}::timestamptz
    ${itemId ? sql`AND ${noteRecords.itemId} = ${itemId}::uuid` : sql``}
    ${accountId ? sql`AND ${noteRecords.accountId} = ${accountId}::uuid` : sql``}
    ${
      createdById
        ? sql`AND ${noteRecords.createdById} = ${createdById}::uuid`
        : sql``
    }
    ${kind === "expense" ? sql`AND ${noteRecords.amount} > 0` : sql``}
    ${kind === "income" ? sql`AND ${noteRecords.amount} < 0` : sql``}
  `;

  const database = db();

  const bucketsResult = await database.execute(sql`
    SELECT date_trunc(${groupBy}::text, ${noteRecords.occurredAt} AT TIME ZONE ${timezone}::text)
             AT TIME ZONE ${timezone}::text AS period,
           COALESCE(SUM(${noteRecords.amount}), 0)::float8 AS total,
           COUNT(*)::int AS count
      FROM ${noteRecords}
     WHERE ${scope}
     GROUP BY 1
     ORDER BY 1
  `);

  const categoriesResult = await database.execute(sql`
    SELECT ${noteRecords.categoryId} AS "categoryId",
           COALESCE(SUM(${noteRecords.amount}), 0)::float8 AS total,
           COUNT(*)::int AS count
      FROM ${noteRecords}
     WHERE ${scope}
     GROUP BY 1
     ORDER BY 2 DESC
  `);

  const accountsResult = await database.execute(sql`
    SELECT ${noteRecords.accountId} AS "accountId",
           COALESCE(SUM(${noteRecords.amount}), 0)::float8 AS total,
           COUNT(*)::int AS count
      FROM ${noteRecords}
     WHERE ${scope}
     GROUP BY 1
     ORDER BY 2 DESC
  `);

  const membersResult = await database.execute(sql`
    SELECT ${noteRecords.createdById} AS "userId",
           COALESCE(SUM(${noteRecords.amount}), 0)::float8 AS total,
           COUNT(*)::int AS count
      FROM ${noteRecords}
     WHERE ${scope}
     GROUP BY 1
     ORDER BY 2 DESC
  `);

  const buckets: RecordBucketDto[] = rows<{
    period: Date | string;
    total: number;
    count: number;
  }>(bucketsResult).map((row) => ({
    period: new Date(row.period).toISOString(),
    total: displayTotal(row.total, kind),
    count: Number(row.count),
  }));

  const byCategory: RecordCategoryTotalDto[] = rows<{
    categoryId: string | null;
    total: number;
    count: number;
  }>(categoriesResult)
    .map((row) => ({
      categoryId: row.categoryId,
      total: displayTotal(row.total, kind),
      count: Number(row.count),
    }))
    .sort((a, b) => b.total - a.total);

  const byAccount: RecordAccountTotalDto[] = rows<{
    accountId: string | null;
    total: number;
    count: number;
  }>(accountsResult)
    .map((row) => ({
      accountId: row.accountId,
      total: displayTotal(row.total, kind),
      count: Number(row.count),
    }))
    .sort((a, b) => b.total - a.total);

  const byMember: RecordMemberTotalDto[] = rows<{
    userId: string;
    total: number;
    count: number;
  }>(membersResult)
    .map((row) => ({
      userId: row.userId,
      total: displayTotal(row.total, kind),
      count: Number(row.count),
    }))
    .sort((a, b) => b.total - a.total);

  return NextResponse.json({
    summary: {
      from: from.toISOString(),
      to: to.toISOString(),
      groupBy,
      total: byCategory.reduce((sum, row) => sum + row.total, 0),
      count: byCategory.reduce((sum, row) => sum + row.count, 0),
      buckets,
      byCategory,
      byAccount,
      byMember,
    },
  });
}

function displayTotal(
  value: number,
  kind: "expense" | "income" | null,
): number {
  const total = Number(value);
  // Income is stored negative; charts and chips always speak in magnitudes.
  return kind === "income" ? -total : total;
}

function rows<T>(result: unknown): T[] {
  return Array.from(result as Iterable<T>);
}

function parseDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
