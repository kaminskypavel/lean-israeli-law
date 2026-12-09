import Link from "next/link";

import type { LinkedLaw } from "@/db/queries";
import { num } from "@/lib/format";

export function LawLinks({ id, title, laws, empty }: { id: string; title: string; laws: LinkedLaw[]; empty: string }) {
  return (
    <section id={id} className="law-links">
      <h2>
        {title} <span className="count">{num(laws.length)}</span>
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
              <span className="refs">{l.refs === 1 ? "הפניה אחת" : `${num(l.refs)} הפניות`}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
