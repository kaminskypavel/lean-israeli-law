import type { ReactNode } from "react";

import type { Fault, Provision as Row } from "@/db/queries";
import { FaultNote } from "./fault-note";

/** The text with the first and only occurrence of `shown` marked, when there is exactly one. */
function marked(text: string, shown: string[]): ReactNode {
  for (const s of shown) {
    const at = s ? text.indexOf(s) : -1;
    if (at >= 0 && text.indexOf(s, at + 1) < 0) {
      return (
        <>
          {text.slice(0, at)}
          <mark>{s}</mark>
          {text.slice(at + s.length)}
        </>
      );
    }
  }
  return text;
}

export function Provision({ row, faults }: { row: Row; faults: { fault: Fault; id: string }[] }) {
  const flagged = faults.length > 0;
  const head = [row.number, row.heading].filter(Boolean).join(". ");
  const text = flagged ? marked(row.text, faults.map((f) => f.fault.shown)) : row.text;
  return (
    <li className={`provision ${row.kind}${flagged ? " flagged" : ""}`} id={`p-${row.ordinal}`}>
      {row.kind === "division" ? <h2>{head}</h2> : head && <h3>{head}</h3>}
      {faults.map((f) => (
        <FaultNote key={f.id} {...f} />
      ))}
      {row.text && <p className="text">{text}</p>}
      {row.amendment && <p className="amendment">{row.amendment}</p>}
    </li>
  );
}
