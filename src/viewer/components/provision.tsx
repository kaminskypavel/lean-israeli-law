import type { ReactNode } from "react";

import type { Fault, Provision as Row } from "@/db/queries";
import { markSpans } from "@/lib/faults";
import { FaultNotes } from "./fault-note";

/** The text with every fault phrase that occurs once marked. */
function marked(text: string, faults: Fault[]): ReactNode {
  const spans = markSpans(text, faults);
  if (spans.length === 0) return text;
  const out: ReactNode[] = [];
  let pos = 0;
  for (const s of spans) {
    out.push(
      text.slice(pos, s.at),
      <mark key={s.at} data-kind={s.kind}>
        {text.slice(s.at, s.end)}
      </mark>,
    );
    pos = s.end;
  }
  out.push(text.slice(pos));
  return out;
}

export function Provision({ row, faults }: { row: Row; faults: { fault: Fault; id: string }[] }) {
  const flagged = faults.length > 0;
  const text = flagged ? marked(row.text, faults.map((f) => f.fault)) : row.text;
  if (row.kind === "division") {
    return (
      <li className="provision division" id={`p-${row.ordinal}`}>
        <h2>{[row.number, row.heading].filter(Boolean).join(" ")}</h2>
        <FaultNotes faults={faults} />
        {row.text && <p className="text">{text}</p>}
      </li>
    );
  }
  return (
    <li className={`provision ${row.kind}${flagged ? " flagged" : ""}`} id={`p-${row.ordinal}`}>
      <h3 className="margin">
        {row.number && <span className="num">{row.number}</span>}
        {row.heading && <span className="head">{row.heading}</span>}
      </h3>
      <div className="body">
        <FaultNotes faults={faults} />
        {row.text && <p className="text">{text}</p>}
        {row.amendment && <p className="amendment">{row.amendment}</p>}
      </div>
    </li>
  );
}
