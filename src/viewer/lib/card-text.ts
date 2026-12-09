// The card renderer ignores right-to-left direction and misorders a line that mixes
// Hebrew with Latin or Arabic, so card text keeps Hebrew, digits and punctuation only.
const FOREIGN = /[A-Za-z\u00c0-\u024f\u0600-\u06ff]+/g;
const BIDI = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

export function cardTitle(title: string, maxChars = 90): string {
  let t = title.replace(BIDI, "").replace(FOREIGN, "");
  t = t.replace(/\(\s*\)|\[\s*\]/g, "").replace(/\s+([,.;:)\]])/g, "$1").replace(/\s+/g, " ").trim();
  if (t.length <= maxChars) return t;
  const cut = t.lastIndexOf(" ", maxChars - 1);
  return `${t.slice(0, cut > 0 ? cut : maxChars - 1).trim()}…`;
}
