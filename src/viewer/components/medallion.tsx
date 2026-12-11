import { num } from "@/lib/format";
import { wedge } from "@/lib/guilloche";

const C = 300;
const INNER = 148;
const OUTER = 298;

/** The rosette stands for every reference checked; the red sliver is the share that is broken, to scale. */
export function Medallion({ laws, checked, broken }: { laws: number; checked: number; broken: number }) {
  return (
    <figure className="medallion">
      <svg viewBox="0 0 600 600" aria-hidden="true">
        <image href="/rosette.svg" width="600" height="600" />
        <path d={wedge(C, INNER, OUTER, broken / checked)} />
        <text className="medallion-figure" x={C} y={C + 18}>
          {num(laws)}
        </text>
        <text className="medallion-unit" x={C} y={C + 62}>
          חוקים ותקנות
        </text>
      </svg>
      <figcaption>
        הפס האדום: {num(broken)} מתוך {num(checked)}
      </figcaption>
    </figure>
  );
}
