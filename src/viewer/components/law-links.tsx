import Link from "next/link";

import type { LinkedLaw } from "@/db/queries";

/** A list of linked laws with their reference counts, or a sentence when there are none. */
export function LawLinks({ id, title, laws, empty }: { id: string; title: string; laws: LinkedLaw[]; empty: string }) {
  return (
    <section id={id} className="law-links">
      <h2>
        {title} <span className="count">{laws.length.toLocaleString("he-IL")}</span>
      </h2>
      {laws.length === 0 ? (
        <p className="empty">{empty}</p>
      ) : (
        <ul>
          {laws.map((l) => (
            <li key={l.pageid}>
              <Link href={`/law/${l.pageid}`} prefetch={false}>
                {l.displayTitle}
              </Link>{" "}
              <span className="refs">{l.refs === 1 ? "הפניה אחת" : `${l.refs.toLocaleString("he-IL")} הפניות`}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
