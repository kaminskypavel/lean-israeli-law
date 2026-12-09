import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FaultNotes } from "@/components/fault-note";
import { LawLinks } from "@/components/law-links";
import { Provision } from "@/components/provision";
import type { Fault } from "@/db/queries";
import { isBroken, KINDS, placeFaults } from "@/lib/faults";
import { leanFile, wikisourcePage, wikisourceRevision } from "@/lib/links";
import { getLaw, getLawRow } from "./load";

// Rendered on the first request, then cached until the next deploy.
export const revalidate = false;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ pageid: string }> };

const n = (x: number) => x.toLocaleString("he-IL");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const law = await getLawRow((await params).pageid);
  if (!law) return {};
  const broken = law.faultsInternal + law.faultsExternal + law.faultsCross;
  const description = [
    `${n(law.provisions)} סעיפים`,
    `מפנה ל־${n(law.cites)} חוקים`,
    `${n(law.citedBy)} חוקים מפנים אליו`,
    ...(broken > 0 ? [`${n(broken)} הפניות שבורות בטקסט שבוויקיטקסט`] : []),
    ...(law.faultsBorrowed > 0 ? [`${n(law.faultsBorrowed)} הגדרות שאולות שלא נמצאו`] : []),
  ].join(" · ");
  return {
    title: law.displayTitle,
    description,
    openGraph: { title: law.displayTitle, description, type: "article", locale: "he_IL" },
    twitter: { card: "summary_large_image", title: law.displayTitle, description },
  };
}

export default async function LawPage({ params }: Props) {
  const data = await getLaw((await params).pageid);
  if (!data) notFound();
  const { law, provisions, faults, cites, citedBy, publications } = data;

  const ids = new Map<Fault, string>(faults.map((f, i) => [f, `f-${i}`]));
  const { at, lawLevel } = placeFaults(faults);
  const withId = (fs: Fault[] = []) => fs.map((fault) => ({ fault, id: ids.get(fault)! }));
  const numberOf = new Map(provisions.map((p) => [p.ordinal, p.number || p.anchor]));
  const where = (f: Fault) => (f.ordinal === null ? "ברמת החוק" : `סעיף ${numberOf.get(f.ordinal)}`);
  const broken = faults.filter((f) => isBroken(f.kind)).length;
  const borrowed = faults.length - broken;
  const groups = KINDS.map((k) => ({ ...k, faults: faults.filter((f) => f.kind === k.kind) })).filter(
    (g) => g.faults.length > 0,
  );

  return (
    <main className="law">
      <header className="law-head">
        <h1>{law.displayTitle}</h1>
        <dl className="numbers">
          {law.year !== null && (
            <div>
              <dt>שנה</dt>
              <dd>{law.year}</dd>
            </div>
          )}
          <div>
            <dt>סעיפים</dt>
            <dd>{n(law.provisions)}</dd>
          </div>
          <div>
            <dt>
              <a href="#cites">מפנה לחוקים</a>
            </dt>
            <dd>{n(law.cites)}</dd>
          </div>
          <div>
            <dt>
              <a href="#cited-by">חוקים מפנים אליו</a>
            </dt>
            <dd>{n(law.citedBy)}</dd>
          </div>
          {broken > 0 && (
            <div className="has-faults">
              <dt>
                <a href="#faults">הפניות שבורות</a>
              </dt>
              <dd>{n(broken)}</dd>
            </div>
          )}
          {borrowed > 0 && (
            <div className="has-faults">
              <dt>
                <a href="#faults">הגדרות שלא נמצאו</a>
              </dt>
              <dd>{n(borrowed)}</dd>
            </div>
          )}
        </dl>
        <p className="serial">
          דף בוויקיטקסט <span>{law.pageid}</span>, גרסה <span>{law.revid}</span>, מ־
          <span>{law.timestamp.slice(0, 10)}</span>
        </p>
      </header>

      {groups.length > 0 && (
        <section id="faults" className="fault-summary">
          <h2>תקלות בטקסט שבוויקיטקסט</h2>
          <p className="lede">
            המכונה הוכיחה כל אחת מהתקלות האלה. הפניה שבורה מצביעה על יעד שאינו קיים בספר החוקים הפתוח. זו תקלה
            בטקסט שבוויקיטקסט, לא קביעה שהחוק שגוי; כדי לדעת צריך לבדוק ברשומות.
          </p>
          {groups.map((g) => (
            <details key={g.kind} open={g.faults.length <= 10}>
              <summary>
                {g.name} <span className="count">{n(g.faults.length)}</span>
              </summary>
              {g.kind === "borrowed" && (
                <p className="group-note">
                  החוק שואל את ההגדרה מחוק אחר, והמונח לא נמצא בין ההגדרות שם. לא תמיד זו שגיאה: לעתים ההגדרה
                  מנוסחת אחרת.
                </p>
              )}
              <ul>
                {g.faults.map((f) => (
                  <li key={ids.get(f)}>
                    <a href={`#${ids.get(f)}`}>
                      {where(f)}: {f.shown || f.targetAnchor || f.targetLaw}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </section>
      )}

      <ol className="provisions">
        {provisions.map((p) => (
          <Provision key={p.ordinal} row={p} faults={withId(at.get(p.ordinal))} />
        ))}
      </ol>

      {lawLevel.length > 0 && (
        <section id="law-level" className="law-level">
          <h2>תקלות שאינן משויכות לסעיף אחד</h2>
          <p className="lede">המקום שבו הן מופיעות בטקסט משותף לכמה סעיפים, או שאינו סעיף.</p>
          <FaultNotes faults={withId(lawLevel)} />
        </section>
      )}

      <LawLinks id="cites" title="חוקים שהחוק מפנה אליהם" laws={cites} empty="החוק אינו מפנה לחוקים אחרים בספר החוקים הפתוח." />
      <LawLinks id="cited-by" title="חוקים המפנים לחוק זה" laws={citedBy} empty="אף חוק בספר החוקים הפתוח אינו מפנה לחוק זה." />

      {publications.length > 0 && (
        <section id="publications" className="publications">
          <h2>פרסומים ברשומות</h2>
          <ul>
            {publications.map((p) => (
              <li key={p.ordinal}>
                {p.url ? (
                  <a href={p.url} rel="noopener" target="_blank" className="cite">
                    {p.citation}
                  </a>
                ) : (
                  <span className="cite">{p.citation}</span>
                )}
                {p.label && <span className="label"> {p.label}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="source" className="source">
        <h2>מקור</h2>
        <p>
          הטקסט מתוך <a href={wikisourcePage(law.pageid)}>הדף בוויקיטקסט</a>, בגרסה{" "}
          <a href={wikisourceRevision(law.revid)}>{law.revid}</a> מ־
          <span className="nowrap">{law.timestamp.slice(0, 10)}</span>, מאת תורמי
          ויקיטקסט. ההוכחות בקובץ <a href={leanFile(law.pageid)}>L{law.pageid}.lean</a>.
        </p>
      </section>
    </main>
  );
}
