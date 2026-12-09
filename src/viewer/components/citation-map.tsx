import { hierarchy, pack } from "d3-hierarchy";
import Link from "next/link";

import type { LawRow } from "@/db/queries";
import { num } from "@/lib/format";

const SIZE = 480;
// the smallest rank reads at 12px when the map is drawn at its narrowest, 360px
const MIN_RANK = (12 * SIZE) / 360;
const MAX_RANK = 24;

type Node = { law?: LawRow; children?: Node[] };

/** Packed roundels, area proportional to the laws citing each, numbered by their rank in the index. */
export function CitationMap({ laws }: { laws: LawRow[] }) {
  const rank = new Map(laws.map((law, i) => [law.pageid, i + 1]));
  const root = pack<Node>()
    .size([SIZE, SIZE])
    .padding(3)(hierarchy<Node>({ children: laws.map((law) => ({ law })) }).sum((d) => d.law?.citedBy ?? 0));
  return (
    <svg className="citation-map" viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-labelledby="map-title">
      <title id="map-title">{`מפת ${laws.length} החוקים שהכי הרבה חוקים מפנים אליהם, שטח כל עיגול לפי מספר החוקים המפנים`}</title>
      {root.leaves().map((n) => {
        const law = n.data.law!;
        const label = `${rank.get(law.pageid)}. ${law.displayTitle}: ${num(law.citedBy)} חוקים מפנים אליו`;
        const rs = Math.min(MAX_RANK, Math.max(MIN_RANK, n.r * 0.5));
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
