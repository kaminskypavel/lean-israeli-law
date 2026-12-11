import { hierarchy, pack } from "d3-hierarchy";
import Link from "next/link";

import type { LawRow } from "@/db/queries";
import { num, shortTitle } from "@/lib/format";

const SIZE = 480;
// names and ranks read at 12px when the map is drawn at its narrowest, 350px
const TYPE = (12 * SIZE) / 350;
const LEADING = TYPE * 1.05;
const LETTER = TYPE * 0.54;

type Node = { law?: LawRow; children?: Node[] };

/** A law's name without its kind, one or more words to a line, or null when it does not fit the circle. */
function fit(title: string, r: number): string[] | null {
  const words = shortTitle(title).replace(/^(חוק־יסוד:|חוק|פקודת|תקנות) /, "").split(" ");
  for (let n = 1; n <= Math.min(words.length, 3); n++) {
    const lines: string[] = [];
    const per = Math.ceil(words.length / n);
    for (let i = 0; i < words.length; i += per) lines.push(words.slice(i, i + per).join(" "));
    const fits = lines.every((line, i) => {
      const y = Math.abs(i - (lines.length - 1) / 2) * LEADING + TYPE * 0.4;
      return y < r && line.length * LETTER <= 2 * Math.sqrt(r * r - y * y) - 4;
    });
    if (fits) return lines;
  }
  return null;
}

/** Packed roundels, area proportional to the laws citing each: the name where it fits, else its rank in the index. */
export function CitationMap({ laws }: { laws: LawRow[] }) {
  const rank = new Map(laws.map((law, i) => [law.pageid, i + 1]));
  const root = pack<Node>()
    .size([SIZE, SIZE])
    .padding(3)(hierarchy<Node>({ children: laws.map((law) => ({ law })) }).sum((d) => d.law?.citedBy ?? 0));
  return (
    <svg className="citation-map" viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-labelledby="map-title">
      <title id="map-title">{`מפה של ${laws.length} חוקים, שטח כל עיגול לפי מספר החוקים שמפנים אליו`}</title>
      {root.leaves().map((n) => {
        const law = n.data.law!;
        const label = `${rank.get(law.pageid)}. ${law.displayTitle}: ${num(law.citedBy)} חוקים מפנים אליו`;
        const lines = fit(law.displayTitle, n.r) ?? [String(rank.get(law.pageid))];
        return (
          <Link key={law.pageid} href={`/law/${law.pageid}`} prefetch={false} aria-label={label}>
            <title>{label}</title>
            <circle cx={n.x} cy={n.y} r={n.r} />
            <text fontSize={TYPE}>
              {lines.map((line, i) => (
                <tspan key={line} x={n.x} y={n.y + (i - (lines.length - 1) / 2) * LEADING + TYPE * 0.33}>
                  {line}
                </tspan>
              ))}
            </text>
          </Link>
        );
      })}
    </svg>
  );
}
