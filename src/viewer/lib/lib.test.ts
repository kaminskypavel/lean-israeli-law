import { describe, expect, mock, test } from "bun:test";

import { cardTitle } from "./card-text";
import { faultNote, KINDS, placeFaults } from "./faults";
import { loadKnown, parsePageId } from "./ids";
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

describe("card text", () => {
  test("drops Latin runs and direction marks", () => {
    expect(cardTitle("חוק Lean 4 ו-LLM")).toBe("חוק 4 ו-");
    expect(cardTitle("חוק\u200f הגנת")).toBe("חוק הגנת");
  });

  test("keeps Hebrew punctuation and years", () => {
    expect(cardTitle("חוק סדר הדין הפלילי (סמכויות אכיפה – מעצרים), התשנ״ו–1996")).toBe(
      "חוק סדר הדין הפלילי (סמכויות אכיפה – מעצרים), התשנ״ו–1996",
    );
  });

  test("cuts a long title at a word", () => {
    const t = cardTitle("מילה ".repeat(60));
    expect(t.length).toBeLessThanOrEqual(90);
    expect(t.endsWith("מילה…")).toBe(true);
  });
});
