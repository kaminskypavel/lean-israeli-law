/** A page id from a URL segment, or null when it is not digits only. */
export function parsePageId(segment: string): number | null {
  return /^[1-9][0-9]{0,9}$/.test(segment) ? Number(segment) : null;
}

/**
 * Load a law only when its page id is one the build knows: an unknown id is refused
 * without a query, a query that finds nothing is a miss, and a query that fails throws
 * (so a database outage is never cached as a missing page).
 */
export async function loadKnown<T>(
  segment: string,
  known: ReadonlySet<number>,
  query: (pageid: number) => Promise<T | null>,
): Promise<T | null> {
  const pageid = parsePageId(segment);
  if (pageid === null || !known.has(pageid)) return null;
  return query(pageid);
}
