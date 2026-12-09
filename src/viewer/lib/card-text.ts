// The card renderer (Satori in next/og) applies no bidirectional algorithm: it draws every
// line left to right in logical order, and misorders Latin or Arabic mixed into Hebrew.
// So card text keeps Hebrew, digits and punctuation only, is wrapped here, and each line
// is put into display order before it reaches the renderer.
import { BIDI, NIQQUD } from "./search";

const FOREIGN = /[A-Za-z\u00c0-\u024f\u0600-\u06ff]+/g;
const NUMBER = /[0-9]+(?:[.,:/][0-9]+)*%?/g;
const MIRROR: Record<string, string> = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<", "«": "»", "»": "«" };

export function cardTitle(title: string): string {
  return title
    .replace(BIDI, "")
    // points would land on the wrong letter once a line is reversed for display
    .replace(NIQQUD, "")
    .replace(FOREIGN, "")
    .replace(/\(\s*\)|\[\s*\]/g, "")
    .replace(/\s+([,.;:)\]])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function wrap(text: string, perLine: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  // a lone dash stays with the word before it, so no line starts with one
  for (const word of text.replace(/ ([\u2013\u2014-]) /g, "\u00a0$1 ").split(" ")) {
    if (line && line.length + 1 + word.length > perLine) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  for (let i = 0; i < lines.length; i++) lines[i] = lines[i]!.replace(/\u00a0/g, " ");
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  const last = kept[maxLines - 1]!;
  kept[maxLines - 1] = `${last.length >= perLine ? last.slice(0, last.lastIndexOf(" ")) : last}…`;
  return kept;
}

const flip = (run: string) => [...run].reverse().map((c) => MIRROR[c] ?? c).join("");

/** One right-to-left line in display (left to right) order: runs reversed, numbers kept, brackets mirrored. */
export function visual(line: string): string {
  const runs: string[] = [];
  let at = 0;
  for (const m of line.matchAll(NUMBER)) {
    if (m.index > at) runs.push(flip(line.slice(at, m.index)));
    runs.push(m[0]);
    at = m.index + m[0].length;
  }
  if (at < line.length) runs.push(flip(line.slice(at)));
  return runs.reverse().join("");
}
