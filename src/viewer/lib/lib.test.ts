import { describe, expect, mock, test } from "bun:test";

import { cardTitle, visual, wrap } from "./card-text";
import { checkTotals, faultItem, faultLead, faultNote, faultTotals, KINDS, markSpans, placeFaults, placeLabel } from "./faults";
import { loadKnown, parsePageId } from "./ids";
import { outline, tidy } from "./law-text";
import { normalize, search, type TitleEntry } from "./search";

describe("page ids", () => {
  test("digits only", () => {
    expect(parsePageId("279")).toBe(279);
    for (const bad of ["abc", "279x", "-1", "0", "01", "", "1e3"]) expect(parsePageId(bad)).toBeNull();
  });

  test("an unknown id never reaches the database", async () => {
    const query = mock(async (id: number) => ({ id }));
    const known = new Set([279]);
    expect(await loadKnown("abc", known, query)).toBeNull();
    expect(await loadKnown("999999999", known, query)).toBeNull();
    expect(query).toHaveBeenCalledTimes(0);
    expect(await loadKnown("279", known, query)).toEqual({ id: 279 });
    expect(query).toHaveBeenCalledTimes(1);
  });

  test("a failing query throws instead of reading as a missing law", async () => {
    const query = async () => {
      throw new Error("database down");
    };
    expect(loadKnown("279", new Set([279]), query)).rejects.toThrow("database down");
  });
});

describe("title search", () => {
  const index: TitleEntry[] = [
    [1, "חוק הגנת הפרטיות, התשמ״א–1981", 1981],
    [2, "חוק חופש המידע, התשנ״ח–1998", 1998],
    [3, "תקנות הגנת הפרטיות (אבטחת מידע), התשע״ז–2017", 2017],
    [4, "חוק המידע הגנטי", 2000],
  ];

  test("finds a word inside the title", () => {
    expect(search(index, "הפרטיות").map((e) => e[0])).toEqual([1, 3]);
  });

  test("niqqud and quote forms do not matter", () => {
    expect(normalize("ח\u05b9ק")).toBe("חק");
    expect(search(index, 'התשמ"א').map((e) => e[0])).toEqual([1]);
  });

  test("a title that starts with the query comes first", () => {
    expect(search(index, "חוק").map((e) => e[0])).toEqual([4, 2, 1]);
    expect(search(index, "מידע").map((e) => e[0])).toEqual([3, 4, 2]);
  });

  test("results are capped", () => {
    expect(search(index, "ח", 2)).toHaveLength(2);
    expect(search(index, "   ")).toEqual([]);
  });
});

describe("faults", () => {
  const base = { ordinal: null, targetLaw: "", targetAnchor: "", shown: "" };

  test("each kind has its own wording", () => {
    const notes = KINDS.map(({ kind }) =>
      faultNote({ ...base, kind, targetLaw: "חוק א", targetAnchor: "סעיף 9", shown: "המעסיק" }),
    );
    expect(new Set(notes).size).toBe(4);
    expect(notes[0]).toContain("שאינו בספר החוקים הפתוח");
  });

  test("a borrowed definition never reads as a missing page", () => {
    const note = faultNote({ ...base, kind: "borrowed", targetLaw: "חוק א", shown: "המעסיק" });
    expect(note).not.toContain("ספר החוקים הפתוח");
    expect(note).toContain("לא תמיד זו שגיאה");
  });

  test("no note calls the law itself wrong", () => {
    for (const { kind } of KINDS) expect(faultNote({ ...base, kind })).not.toMatch(/סתירה|החוק שגוי/);
  });

  test("only borrowed definitions are not counted as broken references", () => {
    expect(faultTotals({ faultsInternal: 1, faultsExternal: 2, faultsCross: 3, faultsBorrowed: 4 })).toEqual({
      broken: 6,
      borrowed: 4,
      total: 10,
    });
  });

  test("the fault list names each place as the page does", () => {
    const p = { kind: "clause", anchor: "", number: "", heading: "" };
    expect(placeLabel({ ...p, kind: "preamble" })).toBe("פתיח");
    expect(placeLabel({ ...p, anchor: "סעיף 249.21", number: "249.21" })).toBe("סעיף 249.21");
    expect(placeLabel({ ...p, kind: "division", anchor: "תוספת 3" })).toBe("תוספת 3");
    expect(placeLabel({ ...p, anchor: "תוספת 5 פרט 1", number: "1" })).toBe("תוספת 5 פרט 1");
    expect(placeLabel({ ...p, number: "7" })).toBe("סעיף 7");
    expect(placeLabel({ ...p, kind: "division", heading: "פרק ב" })).toBe("פרק ב");
  });

  test("a grouped note keeps the wording rules", () => {
    for (const { kind } of KINDS) {
      expect(faultLead(kind)).toMatch(/:$/);
      expect(faultLead(kind)).not.toMatch(/סתירה|החוק שגוי/);
    }
    expect(faultLead("borrowed")).toContain("לא תמיד זו שגיאה");
    expect(faultItem({ ...base, kind: "cross", targetLaw: "חוק א", shown: "סעיף 9" })).toBe('"סעיף 9" בחוק א');
  });

  test("every fault phrase that occurs once is marked, overlaps and repeats are not", () => {
    const text = "לפי חוק א וחוק ב, וחוק ב שוב; גם חוק אב";
    const spans = markSpans(text, [
      { ...base, kind: "external", shown: "חוק א" },
      { ...base, kind: "borrowed", shown: "חוק ב" },
      { ...base, kind: "external", shown: "גם חוק" },
      { ...base, kind: "external", shown: "חוק אב" },
    ]);
    expect(spans.map((s) => text.slice(s.at, s.end))).toEqual(["גם חוק"]);
    const once = markSpans("א ב ג", [
      { ...base, kind: "borrowed", shown: "ג" },
      { ...base, kind: "external", shown: "א" },
    ]);
    expect(once).toEqual([
      { at: 0, end: 1, kind: "external" },
      { at: 4, end: 5, kind: "borrowed" },
    ]);
  });

  test("a fault with no provision goes to the law-level block", () => {
    const { at, lawLevel } = placeFaults([
      { ...base, kind: "internal", ordinal: 3 },
      { ...base, kind: "internal", ordinal: null },
      { ...base, kind: "cross", ordinal: 3 },
    ]);
    expect(at.get(3)).toHaveLength(2);
    expect(lawLevel).toHaveLength(1);
  });
});

describe("law text", () => {
  const depths = (text: string) => outline(text).map((l) => (l.marked ? l.depth : "-"));

  test("a subsection is set in under the one that holds it", () => {
    const text = "(א) ראש\n(1) אחת\n(2) שתיים\n(א) בתוך שתיים\n(ב) עוד\n(3) שלוש\n(א1) ראש\n(ב) ראש";
    expect(depths(text)).toEqual([0, 1, 1, 2, 2, 1, 0, 0]);
  });

  test("a line may open two levels, and a line without a marker closes the list", () => {
    expect(depths("(א1) (1) בעסק\n(2) הוראה\n(א) עסק\n[ראו צו]\n(ב) בסעיף זה")).toEqual([0, 1, 2, "-", 0]);
    expect(depths("השר רשאי\n(1) אחת\n(2) שתיים\nהגדרה\n(1) אחת")).toEqual(["-", 1, 1, "-", 1]);
  });

  test("the lines cover the text", () => {
    const text = "(א) אחת\n(1) שתיים\nשלוש";
    expect(outline(text).map((l) => text.slice(l.at, l.end)).join("\n")).toBe(text);
  });

  test("an emptied publication history goes, its names stay", () => {
    expect(tidy("חוקים קודמים: פקודת העתיקות: ; ; . פקודת העתיקות (חצרות): .\nחוק חדש: ; , ; .\nחוק חדש.")).toBe(
      "חוקים קודמים: פקודת העתיקות. פקודת העתיקות (חצרות).\nחוק חדש.",
    );
    const law = "בתוקף סמכותי לפי סעיף 2(4) לחוק (להלן – החוק), אני מתקין: תקנות אלה;";
    expect(tidy(law)).toBe(law);
  });
});

test("the broken references are the three kinds, and cross references are not counted twice", () => {
  const run: Record<string, number> = { internal: 10, external: 5, cross: 4, internal_faults: 1, external_faults: 2, cross_faults: 3 };
  expect(checkTotals((k) => run[k]!)).toMatchObject({ checked: 15, broken: 6 });
});

describe("card text", () => {
  test("drops Latin runs and direction marks", () => {
    expect(cardTitle("חוק Lean 4 ו-LLM")).toBe("חוק 4 ו-");
    expect(cardTitle("חוק\u200f הגנת")).toBe("חוק הגנת");
    expect(cardTitle("פקודת החֲבָרות")).toBe("פקודת החברות");
    expect(cardTitle("צו (מתן חיסונים נגד nCoV בבתי ספר)")).toBe("צו (מתן חיסונים נגד בבתי ספר)");
  });

  test("wraps at spaces and marks a cut", () => {
    expect(wrap("אחת שתיים שלוש ארבע", 10, 3)).toEqual(["אחת שתיים", "שלוש ארבע"]);
    expect(wrap("אחת שתיים שלוש ארבע חמש", 10, 2)).toEqual(["אחת שתיים", "שלוש ארבע…"]);
    expect(wrap("אכיפה – מעצרים", 8, 3)).toEqual(["אכיפה –", "מעצרים"]);
  });

  test("display order keeps numbers and mirrors brackets", () => {
    expect(visual("חוק חופש המידע, התשנ״ח–1998")).toBe("1998–ח״נשתה ,עדימה שפוח קוח");
    expect(visual("(סמכויות אכיפה – מעצרים)")).toBe("(םירצעמ – הפיכא תויוכמס)");
    expect(visual("סעיפים 5א ו־5ב")).toBe("ב5־ו א5 םיפיעס");
    expect(visual("123,617 הפניות")).toBe("תוינפה 123,617");
  });
});
