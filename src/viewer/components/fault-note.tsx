import Link from "next/link";

import type { Fault } from "@/db/queries";
import { faultNote, KINDS } from "@/lib/faults";

const LABEL = Object.fromEntries(KINDS.map((k) => [k.kind, k.name]));

/** One proved fault, worded as a fault in the Wikisource text. */
export function FaultNote({ fault, id }: { fault: Fault; id: string }) {
  return (
    <p className="fault" id={id} data-kind={fault.kind}>
      <span className="fault-kind">{LABEL[fault.kind]}</span> {faultNote(fault)}
      {fault.targetPageid !== null && (
        <>
          {" "}
          <Link href={`/law/${fault.targetPageid}`} prefetch={false}>
            לדף של {fault.targetLaw}
          </Link>
        </>
      )}
    </p>
  );
}
