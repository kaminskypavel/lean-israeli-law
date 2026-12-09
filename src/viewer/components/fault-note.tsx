import Link from "next/link";

import type { Fault } from "@/db/queries";
import { faultItem, faultLead, faultNote, KINDS } from "@/lib/faults";

const LABEL = Object.fromEntries(KINDS.map((k) => [k.kind, k.name]));

type Placed = { fault: Fault; id: string };

const target = (f: Fault) =>
  f.targetPageid !== null && (
    <>
      {" "}
      <Link href={`/law/${f.targetPageid}`} prefetch={false}>
        לדף של {f.targetLaw}
      </Link>
    </>
  );

/** One proved fault, worded as a fault in the Wikisource text. */
export function FaultNote({ fault, id }: Placed) {
  return (
    <p className="fault" id={id} data-kind={fault.kind}>
      <span className="fault-kind">{LABEL[fault.kind]}</span> {faultNote(fault)}
      {target(fault)}
    </p>
  );
}

/** The faults at one place, one note per kind, so a provision with many faults still shows its text. */
export function FaultNotes({ faults }: { faults: Placed[] }) {
  return KINDS.map(({ kind }) => {
    const group = faults.filter((f) => f.fault.kind === kind);
    if (group.length === 0) return null;
    if (group.length === 1) return <FaultNote key={kind} {...group[0]!} />;
    return (
      <div className="fault" key={kind} data-kind={kind}>
        <span className="fault-kind">{LABEL[kind]}</span> {faultLead(kind)}
        <ul>
          {group.map(({ fault, id }) => (
            <li key={id} id={id}>
              {faultItem(fault)}
              {target(fault)}
            </li>
          ))}
        </ul>
      </div>
    );
  });
}
