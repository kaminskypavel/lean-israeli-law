export type TitleEntry = [pageid: number, title: string, year: number | null];

const NIQQUD = /[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7]/g;
const BIDI = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

/** A title or query as search compares them: no niqqud or direction marks, one kind of quote. */
export function normalize(s: string): string {
  return s
    .replace(NIQQUD, "")
    .replace(BIDI, "")
    .replace(/[\u05f4\u201c-\u201e]/g, '"')
    .replace(/[\u05f3\u2018\u2019]/g, "'")
    .replace(/[\u05be\u2013\u2014-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Titles containing the query: title starts first, then word starts, then the rest, shorter first. */
export function search(index: TitleEntry[], query: string, limit = 10): TitleEntry[] {
  const q = normalize(query);
  if (!q) return [];
  const hits: [rank: number, entry: TitleEntry][] = [];
  for (const entry of index) {
    const t = normalize(entry[1]);
    const at = t.indexOf(q);
    if (at < 0) continue;
    hits.push([at === 0 ? 0 : t[at - 1] === " " ? 1 : 2, entry]);
  }
  hits.sort((a, b) => a[0] - b[0] || a[1][1].length - b[1][1].length);
  return hits.slice(0, limit).map((h) => h[1]);
}
