// How a provision's text is set on the page. The words are never changed.

const END = "\u0001";
// a colon or a separator with nothing between it and the next separator
const HOLLOW = /\s*(?::\s*[;,.]|[;,]\s*[;,.])(?:\s*[;,.])*\s*|^(?:[;,.]\s*)+/g;
// "amounts updated", "new law", "effect postponed" and the like, saying nothing once their links are gone
const LABEL = new RegExp(
  `(^|${END}|\\. )(?:עדכון|שינוי|תיקון|דחיי?ת|הארכת|קביעת|ביטול תוספ|ביטול התוספ|תחיל|הודע|צווים|שיעורי קנסות|נוסח|חוק (?:קודם|חדש|ישן|נוכחי)|צו תש|תקנות (?:קודמות|חדשות|עדכניות|שעת))[^.:${END}]{0,40}(?=${END})`,
  "g",
);

/**
 * Wikisource opens a law with its publication history. The links of that history are listed at the bottom of
 * the page, so here only labels and separators are left ("חוק חדש: ; ; ; ."): drop them, and keep every name.
 */
export function tidy(text: string): string {
  return text
    .split("\n")
    .map((line) => {
      const marked = line.replace(HOLLOW, END);
      if (marked === line) return line;
      return marked
        .replace(LABEL, "$1")
        .split(END)
        .map((s) => s.trim())
        .filter((s) => s && s !== ".")
        .map((s) => (/[.:;,]$/.test(s) ? s : `${s}.`))
        .join(" ");
    })
    .filter(Boolean)
    .join("\n");
}

export type Line = { at: number; end: number; depth: number; marked: boolean };

const MARKERS = /^(?:\([^()\s]{1,5}\)\s?)+/;
const LETTERS = "אבגדהוזחטיכלמנסעפצקרשת";

/** A subsection marker as its series (letters, numbers, Latin) and its place in it: "ב1" is 2.01. */
function marker(token: string): { series: string; place: number } {
  const num = /^(\d+)/.exec(token);
  if (num) return { series: "number", place: Number(num[1]) };
  const heb = /^([א-ת]+)(\d*)$/.exec(token);
  if (!heb) return { series: "latin", place: /^[iIaA]$/.test(token) ? 1 : 2 };
  const letters = [...heb[1]!].reduce((sum, c) => {
    const i = LETTERS.indexOf(c);
    return sum + (i < 9 ? i + 1 : i < 18 ? (i - 8) * 10 : (i - 17) * 100);
  }, 0);
  return { series: "letter", place: letters + Number(heb[2] || 0) / 100 };
}

/**
 * The lines of a provision with their depth, read from the markers each line opens with:
 * (א) holds (1), which may hold another (א). A first marker opens a level, and a later one
 * continues the deepest open series it can follow.
 */
export function outline(text: string): Line[] {
  const lines: Line[] = [];
  let open: { series: string; place: number }[] = [];
  let base = 0;
  let at = 0;
  for (const line of text.split("\n")) {
    const end = at + line.length;
    const markers = MARKERS.exec(line)?.[0].match(/[^()\s]+/g);
    let depth = 0;
    if (markers) {
      markers.forEach((token, i) => {
        const m = marker(token);
        const first = m.place === 1;
        const top = open.length - 1;
        let level = first
          ? open[top]?.series === m.series ? top : -1
          : open.findLastIndex((o) => o.series === m.series && o.place <= m.place);
        if (level < 0 && !first) level = open.findLastIndex((o) => o.series === m.series);
        if (level < 0) level = open.length;
        open = [...open.slice(0, level), m];
        if (i === 0) depth = Math.min(base + level, 3);
      });
    } else {
      // an unmarked line closes the list above it, and what it introduces sits under it
      open = open[0]?.series === "letter" && base === 0 ? open.slice(0, 1) : [];
      if (open.length === 0) base = 1;
    }
    lines.push({ at, end, depth, marked: Boolean(markers) });
    at = end + 1;
  }
  return lines;
}
