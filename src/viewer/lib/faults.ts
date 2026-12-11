export type FaultKind = "internal" | "external" | "cross" | "borrowed";
export type FaultLike = { kind: FaultKind; ordinal: number | null; targetLaw: string; targetAnchor: string; shown: string };

export const KINDS: { kind: FaultKind; name: string }[] = [
  { kind: "external", name: "הפניה לדף שאינו בספר החוקים הפתוח" },
  { kind: "internal", name: "הפניה לסעיף שאינו בחוק עצמו" },
  { kind: "cross", name: "הפניה לסעיף שאינו בחוק אחר" },
  { kind: "borrowed", name: "הגדרה שאולה שלא נמצאה" },
];

export function faultNote(f: FaultLike): string {
  switch (f.kind) {
    case "internal":
      return `הטקסט בוויקיטקסט מפנה אל "${f.shown || f.targetAnchor}", ואין יעד כזה בחוק הזה.`;
    case "external":
      return `הטקסט בוויקיטקסט מפנה לדף "${f.targetLaw}", שאינו בספר החוקים הפתוח.`;
    case "cross":
      return `הטקסט בוויקיטקסט מפנה אל "${f.shown || f.targetAnchor}" ב${f.targetLaw}, ואין שם יעד כזה.`;
    case "borrowed":
      return `"${f.shown}" מוגדר כאן לפי ${f.targetLaw}, והמונח לא נמצא בין ההגדרות שם. לא תמיד זו שגיאה: לפעמים ההגדרה מנוסחת אחרת.`;
  }
}

/** The run's totals: every reference checked, and the broken ones by kind. */
export function checkTotals(stat: (key: string) => number) {
  const byKind = { external: stat("external_faults"), internal: stat("internal_faults"), cross: stat("cross_faults") };
  return { checked: stat("external") + stat("internal"), broken: byKind.external + byKind.internal + byKind.cross, byKind };
}

type FaultCounts = { faultsInternal: number; faultsExternal: number; faultsCross: number; faultsBorrowed: number };

/** Totals for a law row. A borrowed definition that is not found is a fault, but not a broken reference. */
export function faultTotals(l: FaultCounts): { broken: number; borrowed: number; total: number } {
  const broken = l.faultsInternal + l.faultsExternal + l.faultsCross;
  return { broken, borrowed: l.faultsBorrowed, total: broken + l.faultsBorrowed };
}

/** The opening of one note listing several faults of a kind at the same provision. */
export function faultLead(kind: FaultKind): string {
  switch (kind) {
    case "internal":
      return "הטקסט בוויקיטקסט מפנה ליעדים שאינם בחוק הזה:";
    case "external":
      return "הטקסט בוויקיטקסט מפנה לדפים שאינם בספר החוקים הפתוח:";
    case "cross":
      return "הטקסט בוויקיטקסט מפנה לחוקים אחרים, ליעדים שאינם שם:";
    case "borrowed":
      return "מונחים שמוגדרים כאן לפי חוק אחר, ולא נמצאו בין ההגדרות שם (לא תמיד זו שגיאה: לפעמים ההגדרה מנוסחת אחרת):";
  }
}

export function faultItem(f: FaultLike): string {
  switch (f.kind) {
    case "internal":
      return `"${f.shown || f.targetAnchor}"`;
    case "external":
      return `"${f.targetLaw}"`;
    case "cross":
      return `"${f.shown || f.targetAnchor}" ב${f.targetLaw}`;
    case "borrowed":
      return `"${f.shown}" מ${f.targetLaw}`;
  }
}

/** Where to mark faults in a provision's text: each shown phrase that occurs once, without overlaps. */
export function markSpans(text: string, faults: FaultLike[]): { at: number; end: number; kind: FaultKind }[] {
  const spans: { at: number; end: number; kind: FaultKind }[] = [];
  for (const f of faults) {
    const at = f.shown ? text.indexOf(f.shown) : -1;
    if (at < 0 || text.indexOf(f.shown, at + 1) >= 0) continue;
    const end = at + f.shown.length;
    if (spans.some((s) => at < s.end && s.at < end)) continue;
    spans.push({ at, end, kind: f.kind });
  }
  return spans.sort((a, b) => a.at - b.at);
}

export function placeFaults<T extends FaultLike>(faults: T[]): { at: Map<number, T[]>; lawLevel: T[] } {
  const at = new Map<number, T[]>();
  const lawLevel: T[] = [];
  for (const f of faults) {
    if (f.ordinal === null) lawLevel.push(f);
    else at.set(f.ordinal, [...(at.get(f.ordinal) ?? []), f]);
  }
  return { at, lawLevel };
}

type Place = { kind: string; anchor: string; number: string; heading: string };

/** How the fault list names a provision: its anchor ("סעיף 5", "תוספת 3"), else its number or heading, else "". */
export function placeLabel(p: Place): string {
  if (p.kind === "preamble") return "פתיח";
  if (p.anchor) return p.anchor;
  if (p.kind === "clause" && p.number) return `סעיף ${p.number}`;
  return p.number || p.heading;
}
