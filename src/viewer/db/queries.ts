import { asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { cache } from "react";

import type { FaultKind } from "@/lib/faults";

import { db } from "./client";
import { citation, fault, law, meta, provision, publication, topCited } from "./schema";

export type LawRow = typeof law.$inferSelect;
export type Provision = typeof provision.$inferSelect;
export type Fault = Omit<typeof fault.$inferSelect, "kind"> & { kind: FaultKind };
export type Publication = typeof publication.$inferSelect;
export type LinkedLaw = { pageid: number; displayTitle: string; refs: number };
export type Law = {
  law: LawRow;
  provisions: Provision[];
  faults: Fault[];
  cites: LinkedLaw[];
  citedBy: LinkedLaw[];
  publications: Publication[];
};

/** The run's counts (data/results/summary.json) and the digest of the files it wrote. */
export const getStats = cache(async (): Promise<Record<string, number>> => {
  const rows = await db.select().from(meta);
  return Object.fromEntries(rows.map((r) => [r.key, JSON.parse(r.value)]));
});

/** One count of the run; a count that is missing fails the build. */
export async function getStat(): Promise<(key: string) => number> {
  const stats = await getStats();
  return (key) => {
    const v = stats[key];
    if (typeof v !== "number") throw new Error(`meta has no number for ${key}`);
    return v;
  };
}

export async function queryLaw(pageid: number): Promise<Law | null> {
  const linked = { pageid: law.pageid, displayTitle: law.displayTitle, refs: citation.refs };
  const [row, provisions, faults, cites, citedBy, publications] = await Promise.all([
    queryLawRow(pageid),
    db.select().from(provision).where(eq(provision.pageid, pageid)).orderBy(asc(provision.ordinal)),
    db.select().from(fault).where(eq(fault.pageid, pageid)).orderBy(sql`rowid`),
    db.select(linked).from(citation).innerJoin(law, eq(law.pageid, citation.toPageid))
      .where(eq(citation.fromPageid, pageid)).orderBy(desc(citation.refs), asc(law.displayTitle)),
    db.select(linked).from(citation).innerJoin(law, eq(law.pageid, citation.fromPageid))
      .where(eq(citation.toPageid, pageid)).orderBy(desc(citation.refs), asc(law.displayTitle)),
    db.select().from(publication).where(eq(publication.pageid, pageid)).orderBy(asc(publication.ordinal)),
  ]);
  if (!row) return null;
  // the export writes only the four kinds lib/faults.ts names
  return { law: row, provisions, faults: faults as Fault[], cites, citedBy, publications };
}

export async function queryLawRow(pageid: number): Promise<LawRow | null> {
  const [row] = await db.select().from(law).where(eq(law.pageid, pageid));
  return row ?? null;
}

export async function getTopCited(): Promise<LawRow[]> {
  const rows = await db.select({ law }).from(topCited).innerJoin(law, eq(law.pageid, topCited.pageid))
    .orderBy(asc(topCited.rank));
  return rows.map((r) => r.law);
}

export async function getTitles(): Promise<[number, string, number | null][]> {
  const rows = await db.select({ pageid: law.pageid, title: law.displayTitle, year: law.year }).from(law)
    .orderBy(asc(law.pageid));
  return rows.map((r) => [r.pageid, r.title, r.year]);
}

export async function getLaws(pageids: number[]): Promise<LawRow[]> {
  return db.select().from(law).where(inArray(law.pageid, pageids));
}

export async function getMostCiting(): Promise<LawRow> {
  const [row] = await db.select().from(law).orderBy(desc(law.cites), asc(law.pageid)).limit(1);
  return row!;
}

export async function getMostPublished(): Promise<{ law: LawRow; publications: number }> {
  const n = count().as("n");
  const top = db.select({ pageid: publication.pageid, n }).from(publication).groupBy(publication.pageid)
    .orderBy(desc(n), asc(publication.pageid)).limit(1).as("top");
  const [row] = await db.select({ law, publications: top.n }).from(top).innerJoin(law, eq(law.pageid, top.pageid));
  return row!;
}
