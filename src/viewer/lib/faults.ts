export type FaultKind = "internal" | "external" | "cross" | "borrowed";
export type FaultLike = { kind: string; ordinal: number | null; targetLaw: string; targetAnchor: string; shown: string };

/** Order and names of the four kinds, as the page groups them. */
export const KINDS: { kind: FaultKind; name: string }[] = [
  { kind: "external", name: "הפניה לדף שאינו בספר החוקים הפתוח" },
  { kind: "internal", name: "הפניה לסעיף שאינו בחוק עצמו" },
  { kind: "cross", name: "הפניה לסעיף שאינו בחוק אחר" },
  { kind: "borrowed", name: "הגדרה שאולה שלא נמצאה" },
];

/**
 * What a fault says, in the words the site uses for every fault: the Wikisource text
 * points somewhere that is not there. It never says the law itself is wrong.
 */
export function faultNote(f: FaultLike): string {
  switch (f.kind) {
    case "internal":
      return `הטקסט בוויקיטקסט מפנה אל "${f.shown || f.targetAnchor}", ואין עוגן כזה בחוק זה.`;
    case "external":
      return `הטקסט בוויקיטקסט מפנה לדף "${f.targetLaw}", שאינו בספר החוקים הפתוח.`;
    case "cross":
      return `הטקסט בוויקיטקסט מפנה אל "${f.shown || f.targetAnchor}" ב${f.targetLaw}, ואין עוגן כזה שם.`;
    case "borrowed":
      return `ההגדרה של "${f.shown}" שאולה מ${f.targetLaw}, אך המונח לא נמצא בין ההגדרות שם. לא תמיד זו שגיאה: לעתים ההגדרה מנוסחת אחרת.`;
    default:
      return "";
  }
}

/** Faults by where the page shows them: at a provision, or in the law-level block. */
export function placeFaults<T extends FaultLike>(faults: T[]): { at: Map<number, T[]>; lawLevel: T[] } {
  const at = new Map<number, T[]>();
  const lawLevel: T[] = [];
  for (const f of faults) {
    if (f.ordinal === null) lawLevel.push(f);
    else at.set(f.ordinal, [...(at.get(f.ordinal) ?? []), f]);
  }
  return { at, lawLevel };
}
