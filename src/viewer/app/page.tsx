import Link from "next/link";

import { CitationMap } from "@/components/citation-map";
import { FACTS } from "@/content/facts";
import { getLaws, getMostCiting, getMostPublished, getStats, getTopCited } from "@/db/queries";
import { faultTotals } from "@/lib/faults";
import { num as n } from "@/lib/format";

/** The short name of a law: its title up to the year or the first bracket. */
const shortTitle = (title: string) => title.split(/,| \[| \(/)[0]!.trim();

export default async function Home() {
  const [stats, top, citing, published, picked] = await Promise.all([
    getStats(),
    getTopCited(),
    getMostCiting(),
    getMostPublished(),
    getLaws(FACTS.map((f) => f.pageid)),
  ]);
  const pickedById = new Map(picked.map((l) => [l.pageid, l]));
  const missing = FACTS.filter((f) => !pickedById.has(f.pageid));
  if (missing.length) throw new Error(`content/facts.ts names unknown page ids: ${missing.map((f) => f.pageid).join(", ")}`);
  const stat = (key: string) => {
    const v = stats[key];
    if (typeof v !== "number") throw new Error(`meta has no number for ${key}`);
    return v;
  };
  const mostCited = top[0]!;

  const facts = [
    { law: mostCited, value: mostCited.citedBy, unit: "חוקים מפנים אליו", note: "החוק שהכי הרבה חוקים מפנים אליו.", fault: false },
    { law: citing, value: citing.cites, unit: "חוקים שהוא מפנה אליהם", note: "החוק שמפנה להכי הרבה חוקים אחרים.", fault: false },
    { law: published.law, value: published.publications, unit: "פרסומים ברשומות", note: "החוק עם הכי הרבה פרסומים ברשומות: החוק עצמו וכל תיקון שלו.", fault: false },
    ...FACTS.map((f) => {
      const law = pickedById.get(f.pageid)!;
      return { law, value: faultTotals(law).total, unit: "תקלות בטקסט", note: f.note, fault: true };
    }),
  ];

  return (
    <main className="home">
      <section className="hero">
        <h1>
          <span className="numeral">{n(stat("external"))}</span>
          <span className="claim">הפניות מחוק לחוק בספר החוקים הפתוח, וכל אחת מהן נבדקה בהוכחה ממוכנת.</span>
        </h1>
        <p className="lede">
          הספר הוא ספר החוקים הפתוח של ויקיטקסט העברי. כל חוק בו הוא קובץ Lean, וההוכחה בודקת שכל הפניה מגיעה ליעד
          שקיים בספר. ההפניות שהיעד שלהן חסר הן תקלות בטקסט שבוויקיטקסט, לא קביעה שהחוק שגוי: כדי לדעת צריך לבדוק
          ברשומות.
        </p>
      </section>

      <dl className="ledger">
        <div>
          <dt>חוקים ותקנות</dt>
          <dd>{n(stat("laws"))}</dd>
        </div>
        <div>
          <dt>מונחים מוגדרים</dt>
          <dd>{n(stat("definitions"))}</dd>
        </div>
        <div className="red">
          <dt>הפניות לחוק או לדף שאינו בספר</dt>
          <dd>{n(stat("external_faults"))}</dd>
        </div>
        <div className="red">
          <dt>הפניות לסעיף שאינו קיים באותו חוק</dt>
          <dd>{n(stat("internal_faults"))}</dd>
        </div>
      </dl>
      <section className="map-section" aria-labelledby="map-h">
        <h2 id="map-h">החוקים שכל השאר מפנים אליהם</h2>
        <p className="lede">{n(top.length)} החוקים שהכי הרבה חוקים מפנים אליהם. שטח כל עיגול לפי מספר החוקים המפנים.</p>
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
        <h2 id="facts-h">מן הספר</h2>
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
