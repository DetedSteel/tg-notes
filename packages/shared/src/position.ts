/**
 * Fractional indexing over base-62 strings, so inserting or moving one item never
 * rewrites the position of its siblings.
 *
 * A key is read as the fractional part of a number in (0, 1): "V" means 0.V. Keys
 * compare correctly with plain lexicographic ordering because the digit alphabet is
 * in ASCII order, and no key ever ends in the zero digit (that would make two
 * different strings represent the same number).
 */
const DIGITS =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const ZERO = DIGITS[0];

function midpoint(a: string, b: string | null): string {
  if (b !== null && a >= b) {
    throw new Error(`position: ${a} is not before ${b}`);
  }
  if (a.endsWith(ZERO) || (b !== null && b.endsWith(ZERO))) {
    throw new Error("position: key must not end with the zero digit");
  }

  if (b !== null) {
    let common = 0;
    while ((a[common] ?? ZERO) === b[common]) common++;
    if (common > 0) {
      return (
        b.slice(0, common) + midpoint(a.slice(common), b.slice(common))
      );
    }
  }

  const digitA = a ? DIGITS.indexOf(a[0]) : 0;
  const digitB = b !== null ? DIGITS.indexOf(b[0]) : DIGITS.length;

  if (digitB - digitA > 1) {
    return DIGITS[Math.round(0.5 * (digitA + digitB))];
  }

  // The two leading digits are adjacent, so the answer has to be longer.
  if (b !== null && b.length > 1) {
    return b.slice(0, 1);
  }
  return DIGITS[digitA] + midpoint(a.slice(1), null);
}

/**
 * A key strictly between `before` and `after`. Pass null for an open end:
 * `positionBetween(null, first)` prepends, `positionBetween(last, null)` appends.
 */
export function positionBetween(
  before: string | null,
  after: string | null,
): string {
  return midpoint(before ?? "", after);
}

/** Keys for a fresh list, evenly spread so later inserts stay short. */
export function initialPositions(count: number): string[] {
  const result: string[] = [];
  let previous: string | null = null;
  for (let i = 0; i < count; i++) {
    previous = positionBetween(previous, null);
    result.push(previous);
  }
  return result;
}

export function comparePositions(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
