import type { Provision } from "@/db/queries";

const isContents = (p: Provision) => p.kind === "division" && /^תוכן/.test(p.heading);

/** The law's parts, linked. It takes the place of the list of parts Wikisource prints in the text. */
export function Contents({ parts }: { parts: Provision[] }) {
  return (
    <nav className="contents" aria-label="תוכן החוק">
      <details>
        <summary>תוכן החוק</summary>
        <ol>
          {parts.map((p) => (
            <li key={p.ordinal} className={/^סימן/.test(p.number || p.heading) ? "sub" : undefined}>
              <a href={`#p-${p.ordinal}`}>{[p.number, p.heading].filter(Boolean).join(" ")}</a>
            </li>
          ))}
        </ol>
      </details>
    </nav>
  );
}

/** The parts worth listing, and the provisions to show: with a linked list, the printed one goes. */
export function contentsOf(provisions: Provision[], flagged: (ordinal: number) => boolean) {
  // a schedule's "(section 5)" line is a division of its own in the data, but not a part
  const parts = provisions.filter((p) => p.kind === "division" && !isContents(p) && /^[^[(]/.test(p.number || p.heading));
  if (parts.length < 2) return { parts: [], shown: provisions };
  return { parts, shown: provisions.filter((p) => !isContents(p) || flagged(p.ordinal)) };
}
