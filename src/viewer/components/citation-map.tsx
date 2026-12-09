import { hierarchy, pack } from "d3-hierarchy";
import Link from "next/link";

import type { LawRow } from "@/db/queries";

const SIZE = 480;

/** The short name of a law: its title up to the year or the first bracket. */
export function shortTitle(title: string): string {
  return title.split(/,| \[| \(/)[0]!.trim();
}

/**
 * The most-cited laws as packed roundels, area proportional to the laws citing each. Laid out at build.
 * Every roundel carries its rank in the index beside it, where the names are.
 */
export function CitationMap({ laws }: { laws: LawRow[] }) {
  const rank = new Map(laws.map((law, i) => [law.pageid, i + 1]));
  const root = pack<{ law?: LawRow; children?: unknown[] }>()
    .size([SIZE, SIZE])
    .padding(3)(hierarchy<{ law?: LawRow; children?: unknown[] }>({ children: laws.map((law) => ({ law })) }).sum((d) => d.law?.citedBy ?? 0));
  return (
    <svg className="citation-map" viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-labelledby="map-title">
      <title id="map-title">מפת ארבעים החוקים שהכי הרבה חוקים מפנים אליהם, שטח כל עיגול לפי מספר החוקים המפנים</title>
      {root.leaves().map((n) => {
        const law = n.data.law!;
        const label = `${rank.get(law.pageid)}. ${law.displayTitle}: ${law.citedBy.toLocaleString("he-IL")} חוקים מפנים אליו`;
        // at least 16 units, so the rank reads at 12px when the map is drawn 360px wide
        const rs = Math.min(24, Math.max(16, n.r * 0.5));
        return (
          <Link key={law.pageid} href={`/law/${law.pageid}`} prefetch={false} aria-label={label}>
            <title>{label}</title>
            <circle cx={n.x} cy={n.y} r={n.r} />
            <text className="map-rank" x={n.x} y={n.y + rs * 0.36} fontSize={rs}>
              {rank.get(law.pageid)}
            </text>
          </Link>
        );
      })}
    </svg>
  );
}
