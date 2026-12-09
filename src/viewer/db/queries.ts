import { asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { cache } from "react";

import { db } from "./client";
import { citation, fault, law, meta, provision, publication, topCited } from "./schema";

export type LawRow = typeof law.$inferSelect;
export type Provision = typeof provision.$inferSelect;
export type Fault = typeof fault.$inferSelect;
export type Publication = typeof publication.$inferSelect;
export type LinkedLaw = { pageid: number; displayTitle: string; year: number | null; refs: number };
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

/** One law with everything its page shows, or null when no law has this page id. */
export async function queryLaw(pageid: number): Promise<Law | null> {
  const [row] = await db.select().from(law).where(eq(law.pageid, pageid));
  if (!row) return null;
  const linked = { pageid: law.pageid, displayTitle: law.displayTitle, year: law.year, refs: citation.refs };
  const [provisions, faults, cites, citedBy, publications] = await Promise.all([
    db.select().from(provision).where(eq(provision.pageid, pageid)).orderBy(asc(provision.ordinal)),
    db.select().from(fault).where(eq(fault.pageid, pageid)).orderBy(sql`rowid`),
    db.select(linked).from(citation).innerJoin(law, eq(law.pageid, citation.toPageid))
      .where(eq(citation.fromPageid, pageid)).orderBy(desc(citation.refs), asc(law.displayTitle)),
    db.select(linked).from(citation).innerJoin(law, eq(law.pageid, citation.fromPageid))
      .where(eq(citation.toPageid, pageid)).orderBy(desc(citation.refs), asc(law.displayTitle)),
    db.select().from(publication).where(eq(publication.pageid, pageid)).orderBy(asc(publication.ordinal)),
  ]);
  return { law: row, provisions, faults, cites, citedBy, publications };
}

/** The law row alone, for cards and metadata. */
export async function queryLawRow(pageid: number): Promise<LawRow | null> {
  const [row] = await db.select().from(law).where(eq(law.pageid, pageid));
  return row ?? null;
}

/** The most-cited laws, most cited first. */
export async function getTopCited(): Promise<LawRow[]> {
  const rows = await db.select({ law }).from(topCited).innerJoin(law, eq(law.pageid, topCited.pageid))
    .orderBy(asc(topCited.rank));
  return rows.map((r) => r.law);
}

/** Every law's page id, title and year, for the search index and the known-id list. */
export async function getTitles(): Promise<[number, string, number | null][]> {
  const rows = await db.select({ pageid: law.pageid, title: law.displayTitle, year: law.year }).from(law)
    .orderBy(asc(law.pageid));
  return rows.map((r) => [r.pageid, r.title, r.year]);
}

/** Laws by page id, for the owner-picked fact cards. */
export async function getLaws(pageids: number[]): Promise<LawRow[]> {
  return db.select().from(law).where(inArray(law.pageid, pageids));
}


/** The law citing the most other laws (read once, at build). */
export async function getMostCiting(): Promise<LawRow> {
  const [row] = await db.select().from(law).orderBy(desc(law.cites), asc(law.pageid)).limit(1);
  return row!;
}

/** The law with the most publication records (read once, at build). */
export async function getMostPublished(): Promise<{ law: LawRow; publications: number }> {
  const n = count().as("n");
  const top = db.select({ pageid: publication.pageid, n }).from(publication).groupBy(publication.pageid)
    .orderBy(desc(n), asc(publication.pageid)).limit(1).as("top");
  const [row] = await db.select({ law, publications: top.n }).from(top).innerJoin(law, eq(law.pageid, top.pageid));
  return row!;
}
