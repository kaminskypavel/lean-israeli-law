import type { ReactNode } from "react";

import type { Fault, Provision as Row } from "@/db/queries";
import { markSpans } from "@/lib/faults";
import { outline, tidy } from "@/lib/law-text";
import { FaultNotes, type Placed } from "./fault-note";

function marked(text: string, from: number, to: number, spans: ReturnType<typeof markSpans>): ReactNode {
  const out: ReactNode[] = [];
  let pos = from;
  for (const s of spans) {
    const at = Math.max(s.at, from);
    const end = Math.min(s.end, to);
    if (at >= end) continue;
    out.push(
      text.slice(pos, at),
      <mark key={at} data-kind={s.kind}>
        {text.slice(at, end)}
      </mark>,
    );
    pos = end;
  }
  if (out.length === 0) return text.slice(from, to);
  return [...out, text.slice(pos, to)];
}

/** The text as it is, or one paragraph per line, set in by its subsection marker. */
function Text({ text, faults }: { text: string; faults: Fault[] }) {
  const spans = markSpans(text, faults);
  const lines = outline(text);
  if (!lines.some((l) => l.marked)) return <p className="text">{marked(text, 0, text.length, spans)}</p>;
  return (
    <div className="text">
      {lines.map((l) => (
        <p key={l.at} className={l.marked ? `d${l.depth}` : undefined}>
          {marked(text, l.at, l.end, spans)}
        </p>
      ))}
    </div>
  );
}

export function Provision({ row, faults }: { row: Row; faults: Placed[] }) {
  const flagged = faults.length > 0;
  const history = row.kind === "preamble" || row.kind === "division";
  const text = history ? tidy(row.text) : row.text;
  if (row.kind === "preamble" && !text && !flagged) return null;
  const body = text && <Text text={text} faults={faults.map((f) => f.fault)} />;
  if (row.kind === "division") {
    return (
      <li className="provision division" id={`p-${row.ordinal}`}>
        <h2>{[row.number, row.heading].filter(Boolean).join(" ")}</h2>
        <FaultNotes faults={faults} />
        {body}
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
        {body}
        {row.amendment && <p className="amendment">{row.amendment}</p>}
      </div>
    </li>
  );
}
