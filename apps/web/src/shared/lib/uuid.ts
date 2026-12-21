const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Query-string ids go straight into `uuid` comparisons, where a malformed value
 * is a database error rather than an empty result. Anything that is not a uuid
 * is treated as "filter not set".
 */
export function parseUuid(value: string | null | undefined): string | null {
  return value && UUID.test(value) ? value : null;
}
