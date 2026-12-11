import Link from "next/link";
import type { CSSProperties } from "react";

import { CitationMap } from "@/components/citation-map";
import { Medallion } from "@/components/medallion";
import { CHECKED } from "@/content/checked";
import { FACTS } from "@/content/facts";
import { getLaws, getMostCiting, getMostPublished, getStat, getTopCited } from "@/db/queries";
import { checkTotals, faultTotals } from "@/lib/faults";
import { num as n, shortTitle } from "@/lib/format";

export default async function Home() {
  const [stat, cited, citing, published, picked] = await Promise.all([
    getStat(),
    getTopCited(),
    getMostCiting(),
    getMostPublished(),
    getLaws(FACTS.map((f) => f.pageid)),
  ]);
  const pickedById = new Map(picked.map((l) => [l.pageid, l]));
  const missing = FACTS.filter((f) => !pickedById.has(f.pageid));
  if (missing.length) throw new Error(`content/facts.ts names unknown page ids: ${missing.map((f) => f.pageid).join(", ")}`);
  const { checked, broken, byKind } = checkTotals(stat);
  const top = cited.slice(0, 20);

  const kinds = [
    { count: byKind.external, name: "לחוק או לדף שאינו בספר" },
    { count: byKind.internal, name: "לסעיף שאינו באותו חוק" },
    { count: byKind.cross, name: "לסעיף שאינו בחוק אחר" },
  ];
  const facts = [
    { law: citing, value: citing.cites, unit: "חוקים שהוא מפנה אליהם", note: "יותר מכל חוק אחר.", fault: false },
    { law: published.law, value: published.publications, unit: "פרסומים ברשומות", note: "החוק המקורי וכל תיקון שלו, יותר מכל חוק אחר.", fault: false },
    ...FACTS.map((f) => {
      const law = pickedById.get(f.pageid)!;
      return { law, value: faultTotals(law).total, unit: "תקלות בטקסט", note: f.note, fault: true };
    }),
  ];

  return (
    <main className="home">
      <section className="hero">
        <div>
          <h1>
            <span>
              <b>{n(checked)}</b> הפניות נבדקו בספר החוקים.
            </span>{" "}
            <span className="broken">
              <b>{n(broken)}</b> לא מובילות לשום מקום בספר.
            </span>
          </h1>
          <p className="lede">
            ספר החוקים הפתוח הוא החקיקה הישראלית בוויקיטקסט. כאן כל חוק כתוב גם ב־Lean, שפת תכנות שבודקת הוכחות, ולכל
            הפניה הוכח אם החוק או הסעיף שהיא מזכירה נמצא בספר.
          </p>
          <p className="lede">
            הפניה שבורה היא תקלה בטקסט שבוויקיטקסט. רק ברשומות אפשר לראות אם הטעות היא בחוק עצמו.
          </p>
        </div>
        <Medallion laws={stat("laws")} checked={checked} broken={broken} />
      </section>

      <section aria-labelledby="kinds-h">
        <h2 id="kinds-h">{n(broken)} ההפניות השבורות, לפי סוג</h2>
        <dl className="kinds" style={{ "--cols": kinds.map((k) => `${k.count}fr`).join(" ") } as CSSProperties}>
          {kinds.map((k) => (
            <div key={k.name} style={{ "--share": `${(k.count / kinds[0]!.count) * 100}%` } as CSSProperties}>
              <dt>{k.name}</dt>
              <dd>{n(k.count)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="checked" aria-labelledby="checked-h">
        <h2 id="checked-h">ארבע מהן, בבדיקה ידנית</h2>
        <p className="lede">כל אחת הושוותה לעותקים אחרים של אותו חוק.</p>
        <ul className="checked">
          {CHECKED.map((c) => (
            <li key={c.pageid}>
              <span className="jump" aria-hidden="true">
                <bdi>{c.from}</bdi>
                <svg viewBox="0 0 40 12" preserveAspectRatio="xMinYMid meet">
                  <path d="M40 6H14" />
                  <path className="cross" d="M2 2l8 8M10 2l-8 8" />
                </svg>
                <bdi>{c.to}</bdi>
              </span>
              <div>
                <h3>
                  {/* a full page load: the router's own scroll misses a section inside a long law */}
                  <a href={`/law/${c.pageid}#p-${c.ordinal}`}>{c.law}</a>
                </h3>
                <p>
                  {c.before}
                  <mark>{c.target}</mark>
                  {c.after}
                </p>
              </div>
              <div className="verdict">
                <strong>{c.verdict}</strong>
                <p>{c.evidence}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="map-h">
        <h2 id="map-h">{n(top.length)} החוקים שמפנים אליהם הכי הרבה</h2>
        <p className="lede">השטח של כל עיגול והמספר ברשימה: כמה חוקים מפנים אליו.</p>
        <div className="map-grid">
          <CitationMap laws={top} />
          <ol className="map-index">
            {top.map((l) => (
              <li key={l.pageid}>
                <Link href={`/law/${l.pageid}`} prefetch={false}>
                  {shortTitle(l.displayTitle)}
                </Link>
                <span className="figure">{n(l.citedBy)}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="facts" aria-labelledby="facts-h">
        <h2 id="facts-h">עוד מהספר</h2>
        <ul>
          {facts.map((f) => (
            <li key={`${f.law.pageid}-${f.unit}`} className={f.fault ? "fault-fact" : undefined}>
              <span className="fact-figure">
                {n(f.value)} <span>{f.unit}</span>
              </span>
              <Link href={`/law/${f.law.pageid}`} prefetch={false} className="fact-law">
                {f.law.displayTitle}
              </Link>
              <span className="fact-note">{f.note}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
