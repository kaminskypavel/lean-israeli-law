import { cache } from "react";

import { queryLaw, queryLawRow } from "@/db/queries";
import { loadKnown } from "@/lib/ids";
import { KNOWN_IDS } from "@/lib/known-ids";

export const getLaw = cache((segment: string) => loadKnown(segment, KNOWN_IDS, queryLaw));
export const getLawRow = cache((segment: string) => loadKnown(segment, KNOWN_IDS, queryLawRow));
